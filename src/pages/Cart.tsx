import { Flame, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useCart } from "@/lib/cart";
import { Link, useNavigate } from "@/lib/rr-compat";

export default function Cart() {
  const { items, add, decrease, total, count } = useCart();
  const navigate = useNavigate();
  const products = Object.values(items);

  return (
    <AppLayout title="Seu pedido">
      <div className="mb-5"><h1 className="text-3xl font-black">Seu pedido</h1><p className="text-sm text-muted-foreground mt-1">Confira os itens antes de enviar para a fila.</p></div>
      {products.length === 0 ? (
        <Card className="p-8 text-center border-0 shadow-soft"><ShoppingCart className="w-10 h-10 mx-auto text-muted-foreground mb-3" /><h2 className="text-xl font-bold">Seu carrinho está vazio</h2><p className="text-sm text-muted-foreground mt-2 mb-5">Escolha seus espetinhos favoritos no cardápio.</p><Link to="/marketplace"><Button>Ver cardápio</Button></Link></Card>
      ) : (
        <>
          <Card className="p-4 border-0 shadow-soft divide-y">
            {products.map((item) => (
              <div key={item.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex items-center gap-3">
                  {item.image_url ? <img src={item.image_url} alt={item.name} className="w-16 h-16 rounded-xl object-cover" /> : <span className="w-16 h-16 rounded-xl bg-secondary grid place-items-center"><Flame className="w-7 h-7 text-primary" /></span>}
                  <div className="flex-1"><h2 className="font-bold text-base">{item.name}</h2><p className="text-xs text-muted-foreground">R$ {item.price.toFixed(2).replace(".", ",")} cada</p><p className="text-sm font-black mt-1">R$ {(item.price * item.qty).toFixed(2).replace(".", ",")}</p></div>
                  <div className="flex items-center gap-2 bg-secondary rounded-full p-1">
                    <Button size="icon" variant="ghost" className="h-8 w-8 rounded-full" aria-label={`Remover um ${item.name}`} onClick={() => decrease(item.id)}>{item.qty === 1 ? <Trash2 /> : <Minus />}</Button>
                    <span className="font-black text-sm">{item.qty}</span>
                    <Button size="icon" variant="ghost" className="h-8 w-8 rounded-full" aria-label={`Adicionar um ${item.name}`} disabled={item.qty >= item.stock} onClick={() => add(item)}><Plus /></Button>
                  </div>
                </div>
              </div>
            ))}
          </Card>
          <Card className="p-5 border-0 shadow-soft mt-4">
            <div className="flex justify-between text-sm text-muted-foreground"><span>{count()} {count() === 1 ? "item" : "itens"}</span><span>R$ {total().toFixed(2).replace(".", ",")}</span></div>
            <div className="flex justify-between font-black text-2xl mt-3 pt-3 border-t"><span>Total</span><span>R$ {total().toFixed(2).replace(".", ",")}</span></div>
            <Button className="w-full h-13 mt-5 text-base font-bold" onClick={() => navigate("/checkout")}>Continuar pedido</Button>
          </Card>
        </>
      )}
    </AppLayout>
  );
}
