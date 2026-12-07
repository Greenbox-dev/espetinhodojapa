import { useEffect, useMemo, useState } from "react";
import { Package } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

interface Product {
  id: string;
  name: string;
  icon: string;
  price: number;
  wholesale_price: number | null;
  wholesale_min_qty: number | null;
  unit: string;
  stock: number;
  category: string;
  image_url: string | null;
  producer_id: string;
}

const CATEGORIES = ["Frutas", "Legumes", "Verduras e Hortaliças", "Laticínios", "Origem Animal", "Grãos e Cereais", "Mel e Derivados", "Artesanais", "Bebidas Naturais"];

export default function B2BMarket() {
  const { t } = useI18n();
  const [products, setProducts] = useState<Product[]>([]);
  const [farms, setFarms] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState("__all__");
  const [loading, setLoading] = useState(true);
  const addQty = useCart((s) => s.addQty);
  const cartItems = useCart((s) => s.items);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("products")
        .select("*")
        .not("wholesale_price", "is", null)
        .gt("stock", 0)
        .order("created_at", { ascending: false });
      const prods = (data ?? []) as unknown as Product[];
      setProducts(prods);
      const ids = Array.from(new Set(prods.map((p) => p.producer_id)));
      if (ids.length) {
        const { data: farmRows } = await supabase.rpc("public_producer_profiles", { _ids: ids });
        const map: Record<string, string> = {};
        (farmRows ?? []).forEach((f: any) => { map[f.producer_id] = f.farm_name; });
        setFarms(map);
      }
      setLoading(false);
    })();
  }, []);

  const filtered = useMemo(
    () => (filter === "__all__" ? products : products.filter((p) => p.category === filter)),
    [filter, products]
  );

  return (
    <AppLayout title={t.b2b.marketTitle}>
      <p className="text-xs text-muted-foreground mb-3">{t.b2b.marketDesc}</p>

      <div className="flex gap-2 overflow-x-auto pb-3 -mx-4 px-4 scrollbar-none">
        <button
          onClick={() => setFilter("__all__")}
          className={`shrink-0 px-4 py-2 rounded-full text-sm font-semibold transition ${
            filter === "__all__" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"
          }`}
        >
          {t.marketplace.all}
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setFilter(c)}
            className={`shrink-0 px-4 py-2 rounded-full text-sm font-semibold transition ${
              filter === c ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-center text-muted-foreground py-10">{t.common.loading}</p>
      ) : filtered.length === 0 ? (
        <Card className="p-8 text-center text-muted-foreground border-0 shadow-soft">{t.b2b.empty}</Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((p) => {
            const wp = Number(p.wholesale_price ?? p.price);
            const min = Math.max(1, p.wholesale_min_qty ?? 1);
            const inCart = cartItems[p.id]?.qty ?? 0;
            const canAdd = inCart + min <= p.stock;
            return (
              <Card key={p.id} className="p-4 border-0 shadow-soft flex items-center gap-3">
                {p.image_url ? (
                  <img src={p.image_url} alt={p.name} className="w-16 h-16 rounded-md object-cover" />
                ) : (
                  <span className="w-16 h-16 flex items-center justify-center"><Package className="w-8 h-8 text-primary" /></span>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm truncate">{p.name}</h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary shrink-0">
                      {t.b2b.wholesale}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {farms[p.producer_id] ?? t.marketplace.producer}
                  </p>
                  <p className="text-sm font-extrabold text-primary mt-1">
                    {t.common.currency} {wp.toFixed(2)} / {p.unit}{" "}
                    <span className="text-[11px] font-medium text-muted-foreground line-through">
                      {t.common.currency} {Number(p.price).toFixed(2)}
                    </span>
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {t.b2b.minQty}: {min} {p.unit} · {t.marketplace.stock}: {p.stock}
                    {inCart > 0 && ` · ${t.marketplace.inCart}: ${inCart}`}
                  </p>
                </div>
                <Button
                  size="sm"
                  disabled={!canAdd}
                  onClick={() => {
                    const ok = addQty(
                      { id: p.id, name: p.name, icon: p.icon, image_url: p.image_url, price: wp, unit: p.unit, stock: p.stock },
                      min
                    );
                    if (!ok) toast.error(`${t.marketplace.insufficient} (${p.stock})`);
                    else toast.success(`${p.name} ${t.marketplace.added}`);
                  }}
                >
                  {canAdd ? `+${min}` : t.marketplace.soldOut}
                </Button>
              </Card>
            );
          })}
        </div>
      )}
    </AppLayout>
  );
}
