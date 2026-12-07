import { useEffect, useMemo, useState } from "react";
import { Flame, Minus, Plus, ShoppingCart, UtensilsCrossed } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useCart } from "@/lib/cart";
import { Link } from "@/lib/rr-compat";
import { toast } from "sonner";

interface Product {
  id: string;
  name: string;
  icon: string;
  price: number;
  unit: string;
  stock: number;
  category: string;
  image_url: string | null;
  producer_id: string;
}

export default function Marketplace() {
  const [products, setProducts] = useState<Product[]>([]);
  const [filter, setFilter] = useState("Todos");
  const [loading, setLoading] = useState(true);
  const { items, add, decrease, total, count } = useCart();

  useEffect(() => {
    void (async () => {
      const { data, error } = await supabase.from("products").select("id, name, icon, price, unit, stock, category, image_url, producer_id").order("category").order("name");
      if (error) toast.error("Não foi possível carregar o cardápio.");
      setProducts((data ?? []) as Product[]);
      setLoading(false);
    })();
  }, []);

  const categories = useMemo(() => ["Todos", ...Array.from(new Set(products.map((product) => product.category))).sort()], [products]);
  const visible = filter === "Todos" ? products : products.filter((product) => product.category === filter);
  const cartCount = count();

  return (
    <AppLayout title="Cardápio">
      <div className="mb-5">
        <h1 className="text-3xl font-black">O que vai sair na brasa?</h1>
        <p className="text-sm text-muted-foreground mt-1">Monte seu pedido e envie para a nossa fila.</p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-4 -mx-4 px-4 scrollbar-none">
        {categories.map((category) => <button key={category} onClick={() => setFilter(category)} className={`shrink-0 px-4 py-2 rounded-full text-sm font-semibold transition ${filter === category ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}>{category}</button>)}
      </div>

      {loading ? <p className="text-center text-muted-foreground py-16">Preparando o cardápio...</p> : visible.length === 0 ? (
        <Card className="p-8 text-center border-0 shadow-soft"><UtensilsCrossed className="w-10 h-10 mx-auto text-muted-foreground mb-3" /><h2 className="text-xl font-bold">Ainda não temos itens aqui</h2><p className="text-sm text-muted-foreground mt-2">Volte daqui a pouco para conferir o cardápio.</p></Card>
      ) : (
        <div className="space-y-3">
          {visible.map((product) => {
            const quantity = items[product.id]?.qty ?? 0;
            const out = product.stock <= 0;
            return (
              <Card key={product.id} className={`p-3 border-0 shadow-soft flex gap-3 ${out ? "opacity-60" : ""}`}>
                {product.image_url ? <img src={product.image_url} alt={product.name} className="w-24 h-24 rounded-2xl object-cover shrink-0" /> : <div className="w-24 h-24 rounded-2xl bg-secondary grid place-items-center shrink-0"><Flame className="w-9 h-9 text-primary" /></div>}
                <div className="flex-1 min-w-0 py-1 flex flex-col">
                  <p className="text-[10px] uppercase tracking-wider font-bold text-primary">{product.category}</p>
                  <h2 className="font-bold text-lg leading-tight mt-0.5">{product.name}</h2>
                  <p className="text-sm font-black mt-1">R$ {Number(product.price).toFixed(2).replace(".", ",")} <span className="text-xs font-normal text-muted-foreground">/ {product.unit}</span></p>
                  <div className="mt-auto pt-2 flex justify-end">
                    {out ? <span className="text-xs font-bold text-destructive">Esgotado</span> : quantity > 0 ? (
                      <div className="flex items-center gap-3 bg-secondary rounded-full px-1 py-1">
                        <Button size="icon" variant="ghost" className="h-7 w-7 rounded-full" aria-label={`Remover um ${product.name}`} onClick={() => decrease(product.id)}><Minus /></Button>
                        <span className="text-sm font-black min-w-3 text-center">{quantity}</span>
                        <Button size="icon" variant="ghost" className="h-7 w-7 rounded-full" aria-label={`Adicionar um ${product.name}`} disabled={quantity >= product.stock} onClick={() => { if (!add(product)) toast.error(`Só temos ${product.stock} disponíveis.`); }}><Plus /></Button>
                      </div>
                    ) : <Button size="sm" className="rounded-full px-4" onClick={() => { add(product); toast.success(`${product.name} adicionado!`); }}><Plus /> Adicionar</Button>}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {cartCount > 0 && <Link to="/cart" className="block sticky bottom-24 mt-5"><Button className="w-full h-14 rounded-2xl shadow-elevated justify-between px-5"><span className="flex items-center gap-2"><ShoppingCart /> {cartCount} {cartCount === 1 ? "item" : "itens"}</span><span>Ver carrinho · R$ {total().toFixed(2).replace(".", ",")}</span></Button></Link>}
    </AppLayout>
  );
}
