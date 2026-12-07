import { useState } from "react";
import { Banknote, CheckCircle2, CreditCard, Flame, ListOrdered, QrCode } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useCart } from "@/lib/cart";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "@/lib/rr-compat";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const METHODS = [
  { value: "Pix", label: "Pix", icon: QrCode },
  { value: "Cartão", label: "Cartão", icon: CreditCard },
  { value: "Dinheiro", label: "Dinheiro", icon: Banknote },
];

type CreatedOrder = { id: string; order_number: number };

export default function Checkout() {
  const { items, total, clear } = useCart();
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [method, setMethod] = useState("Pix");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<CreatedOrder | null>(null);
  const products = Object.values(items);

  const submit = async () => {
    if (!profile) return;
    if (products.length === 0) return toast.error("Seu carrinho está vazio.");
    setLoading(true);
    try {
      const { data: order, error } = await supabase.rpc("place_pickup_order", {
        _items: products.map((item) => ({ product_id: item.id, qty: item.qty })),
        _method: method,
        _note: note.trim() || undefined,
      }).single();
      if (error) throw error;

      clear();
      setCreatedOrder(order);
      toast.success("Pedido enviado para a fila!");
    } catch (error: any) {
      toast.error(error.message || "Não foi possível enviar o pedido.");
    } finally {
      setLoading(false);
    }
  };

  if (createdOrder) {
    return (
      <AppLayout title="Pedido enviado">
        <Card className="p-7 border-0 shadow-soft text-center mt-6">
          <span className="w-20 h-20 rounded-full bg-success/10 text-success grid place-items-center mx-auto"><CheckCircle2 className="w-11 h-11" /></span>
          <h1 className="text-3xl font-black mt-5">Seu pedido está na fila!</h1>
          <p className="text-sm text-muted-foreground mt-2">A barraquinha já recebeu tudo. Agora é só acompanhar o preparo.</p>
          <div className="my-6 py-5 border-y"><p className="text-xs uppercase tracking-widest text-muted-foreground">Número do pedido</p><p className="font-display text-6xl font-black text-primary mt-1">#{String(createdOrder.order_number).padStart(3, "0")}</p><p className="text-sm font-semibold mt-2 flex items-center justify-center gap-2"><ListOrdered className="w-4 h-4" /> Aguardando na fila</p></div>
          <Button className="w-full h-12 font-bold" onClick={() => navigate("/orders")}>Acompanhar meu pedido</Button>
          <Button variant="ghost" className="w-full mt-2" onClick={() => navigate("/marketplace")}>Voltar ao cardápio</Button>
        </Card>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Finalizar pedido">
      <div className="mb-5"><h1 className="text-3xl font-black">Quase na brasa!</h1><p className="text-sm text-muted-foreground mt-1">Revise as últimas informações para retirar na barraquinha.</p></div>
      <div className="space-y-4">
        <Card className="p-5 border-0 shadow-soft">
          <h2 className="font-bold text-lg flex items-center gap-2"><Flame className="w-5 h-5 text-primary" /> Resumo do pedido</h2>
          <div className="mt-3 space-y-2">{products.map((item) => <div key={item.id} className="flex justify-between gap-3 text-sm"><span>{item.qty}× {item.name}</span><strong>R$ {(item.qty * item.price).toFixed(2).replace(".", ",")}</strong></div>)}</div>
          <div className="flex justify-between text-xl font-black mt-4 pt-4 border-t"><span>Total</span><span>R$ {total().toFixed(2).replace(".", ",")}</span></div>
        </Card>

        <Card className="p-5 border-0 shadow-soft">
          <Label htmlFor="note">Alguma observação?</Label>
          <textarea id="note" value={note} onChange={(event) => setNote(event.target.value)} maxLength={300} placeholder="Ex.: tirar a cebola, ponto da carne..." className="mt-2 flex min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-1 focus-visible:ring-ring" />
          <p className="text-[11px] text-muted-foreground mt-1">Opcional · até 300 caracteres</p>
        </Card>

        <Card className="p-5 border-0 shadow-soft">
          <Label>Como você vai pagar na retirada?</Label>
          <div className="grid grid-cols-3 gap-2 mt-2">{METHODS.map((item) => <button key={item.value} type="button" onClick={() => setMethod(item.value)} className={`p-3 rounded-xl border-2 text-xs font-semibold flex flex-col items-center gap-2 ${method === item.value ? "border-primary bg-secondary text-secondary-foreground" : "border-border bg-card"}`}><item.icon className="w-5 h-5" />{item.label}</button>)}</div>
          <p className="text-xs text-muted-foreground mt-3">O pagamento é feito na barraquinha. Este envio não cobra nada agora.</p>
        </Card>

        <Button className="w-full h-14 text-base font-bold rounded-2xl" onClick={submit} disabled={loading || products.length === 0}>{loading ? "Enviando para a fila..." : "Enviar pedido para a fila"}</Button>
      </div>
    </AppLayout>
  );
}
