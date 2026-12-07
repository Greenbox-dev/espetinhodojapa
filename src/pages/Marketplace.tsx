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
      <div className="mb-4">
        <h1 className="text-3xl font-semibold">Cardápio</h1>
        <p className="text-sm text-muted-foreground mt-1">Escolha os itens do seu pedido para retirada</p>
      </div>

      <div className="mb-4 flex gap-2 overflow-x-auto pb-2 scrollbar-none" aria-label="Categorias do cardápio">
        {categories.map((category) => <button key={category} onClick={() => setFilter(category)} aria-pressed={filter === category} className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${filter === category ? "border-primary bg-accent text-primary" : "bg-card hover:bg-secondary"}`}>{category}</button>)}
      </div>

      {loading ? <p className="text-center text-muted-foreground py-16">Carregando cardápio</p> : visible.length === 0 ? (
        <Card className="p-8 text-center border-0"><UtensilsCrossed className="w-10 h-10 mx-auto text-muted-foreground mb-3" /><h2 className="text-xl font-semibold">Nenhum item nesta categoria</h2><p className="text-sm text-muted-foreground mt-2">Volte daqui a pouco para conferir o cardápio.</p></Card>
      ) : (
        <div className="grid gap-2 sm:gap-4 md:grid-cols-2">
          {visible.map((product) => {
            const quantity = items[product.id]?.qty ?? 0;
            const out = product.stock <= 0;
            return (
              <Card key={product.id} className={`flex gap-3 p-3 sm:gap-4 ${out ? "opacity-60" : ""}`}>
                {product.image_url ? <img src={product.image_url} alt={product.name} className="order-last size-24 rounded-lg sm:order-none sm:size-28 object-cover shrink-0" /> : <div className="order-last size-24 rounded-lg sm:order-none sm:size-28 bg-secondary grid place-items-center shrink-0"><Flame className="w-5 h-5 text-muted-foreground" /></div>}
                <div className="flex-1 min-w-0 py-1 flex flex-col">
                  <p className="text-xs font-medium text-muted-foreground">{product.category}</p>
                  <h2 className="mt-0.5 break-words text-lg font-semibold leading-tight">{product.name}</h2>
                  <p className="text-sm font-semibold mt-1">R$ {Number(product.price).toFixed(2).replace(".", ",")} <span className="text-xs font-normal text-muted-foreground">/ {product.unit}</span></p>
                  <div className="mt-auto flex pt-2">
                    {out ? <span className="text-xs font-semibold text-destructive">Esgotado</span> : quantity > 0 ? (
                      <div className="flex items-center gap-3 bg-secondary rounded-full px-1 py-1">
                        <Button size="icon" variant="ghost" className="h-7 w-7 rounded-full" aria-label={`Remover um ${product.name}`} onClick={() => decrease(product.id)}><Minus /></Button>
                        <span className="text-sm font-semibold min-w-3 text-center">{quantity}</span>
                        <Button size="icon" variant="ghost" className="h-7 w-7 rounded-full" aria-label={`Adicionar um ${product.name}`} disabled={quantity >= product.stock} onClick={() => { if (!add(product)) toast.error(`Só temos ${product.stock} disponíveis.`); }}><Plus /></Button>
                      </div>
                    ) : <Button size="sm" variant="outline" className="rounded-full border-primary/35 px-3 text-primary hover:border-primary hover:text-primary" onClick={() => { add(product); toast.success(`${product.name} adicionado!`); }}><Plus /> Adicionar</Button>}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {cartCount > 0 && <Button asChild className="sticky bottom-20 mt-5 flex h-12 w-full justify-between rounded-xl px-4 md:ml-auto md:max-w-sm"><Link to="/cart"><span className="flex items-center gap-2"><ShoppingCart /> {cartCount} {cartCount === 1 ? "item" : "itens"}</span><span>Ver carrinho · R$ {total().toFixed(2).replace(".", ",")}</span></Link></Button>}
    </AppLayout>
  );
}
