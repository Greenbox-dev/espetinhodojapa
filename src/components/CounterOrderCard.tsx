import { useRef, useState, type FormEvent } from "react";
import { ClipboardPen, Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "@/lib/rr-compat";

type MenuItem = { id: string; name: string; price: number; stock: number };
const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export default function CounterOrderCard({ producerId }: { producerId: string }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [menuError, setMenuError] = useState(false);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [method, setMethod] = useState("Pix");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);
  const requestId = useRef<string | null>(null);
  const submitting = useRef(false);
  const selected = menu.filter(({ id }) => quantities[id] > 0);
  const total = selected.reduce((sum, item) => sum + item.price * quantities[item.id], 0);

  const changeQuantity = (item: MenuItem, change: number) => {
    setQuantities((current) => ({
      ...current,
      [item.id]: Math.max(0, Math.min(item.stock, 1000, (current[item.id] ?? 0) + change)),
    }));
  };

  const loadMenu = async () => {
    setLoading(true);
    setMenuError(false);
    try {
      const { data, error } = await supabase.from("products")
        .select("id, name, price, stock")
        .eq("producer_id", producerId)
        .gt("stock", 0)
        .order("name");
      if (error) throw error;
      setMenu(data);
    } catch {
      setMenuError(true);
    } finally {
      setLoading(false);
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting.current || !name.trim() || !selected.length || loading || menuError) return;

    submitting.current = true;
    setSaving(true);
    try {
      requestId.current ??= crypto.randomUUID();
      const { data, error } = await supabase.rpc("place_counter_order", {
        _customer_name: name.trim(),
        _items: selected.map(({ id }) => ({ product_id: id, qty: quantities[id] })),
        _method: method,
        _request_id: requestId.current,
        _note: note.trim() || undefined,
      }).single();
      if (error) {
        toast.error(error.code === "PGRST202"
          ? "O pedido de balcão ainda precisa ser ativado no Supabase."
          : error.message);
        return;
      }
      toast.success(`Pedido #${String(data.order_number).padStart(3, "0")} inserido na fila`);
      requestId.current = null;
      setQuantities({});
      setName("");
      setNote("");
      setMethod("Pix");
      setOpen(false);
      navigate("/orders");
    } catch {
      toast.error("Não foi possível confirmar o pedido. Tente novamente para conferir.");
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  };

  return (
    <Card className="mb-4 flex flex-wrap items-center gap-3 p-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-primary">
        <ClipboardPen size={20} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="font-semibold">Cliente raiz</h2>
        <p className="text-sm text-muted-foreground">Anote o pedido de quem prefere pedir no balcão.</p>
      </div>
      <Button type="button" onClick={() => { setOpen(true); void loadMenu(); }}>Anotar pedido</Button>

      <Dialog open={open} onOpenChange={(next) => { if (!submitting.current) setOpen(next); }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Pedido de balcão</DialogTitle>
            <DialogDescription>O pedido entra na mesma fila dos pedidos do site.</DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={submit}>
            <fieldset disabled={saving} className="space-y-4">
              <div className="space-y-1">
                <Label htmlFor="counter-name">Nome do cliente</Label>
                <Input id="counter-name" required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} />
              </div>
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Itens do pedido</legend>
                {loading ? <p role="status" className="text-sm text-muted-foreground">Carregando cardápio</p>
                  : menuError ? <Button variant="outline" type="button" onClick={() => void loadMenu()}>Tentar carregar de novo</Button>
                    : menu.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum item em estoque no cardápio.</p>
                      : <div className="max-h-48 divide-y overflow-y-auto rounded-lg border">
                        {menu.map((item) => {
                          const qty = quantities[item.id] ?? 0;
                          return (
                            <div key={item.id} className="flex items-center gap-3 px-3 py-2">
                              <div className="min-w-0 flex-1 text-sm">
                                {item.name}
                                <span className="block text-xs text-muted-foreground">{currency.format(item.price)} · {item.stock} disponíveis</span>
                              </div>
                              {qty === 0 ? (
                                <Button type="button" size="sm" variant="outline" aria-label={`Adicionar um ${item.name}`} onClick={() => changeQuantity(item, 1)}>
                                  <Plus aria-hidden="true" /> Adicionar
                                </Button>
                              ) : (
                                <div className="flex shrink-0 items-center gap-1 rounded-full bg-secondary p-1">
                                  <Button type="button" size="icon" variant="ghost" className="size-8 rounded-full" aria-label={`Remover um ${item.name}`} onClick={() => changeQuantity(item, -1)}>
                                    <Minus aria-hidden="true" />
                                  </Button>
                                  <span className="min-w-5 text-center text-sm font-semibold" aria-label={`Quantidade de ${item.name}`}>{qty}</span>
                                  <Button type="button" size="icon" variant="ghost" className="size-8 rounded-full" aria-label={`Adicionar um ${item.name}`} disabled={qty >= Math.min(item.stock, 1000)} onClick={() => changeQuantity(item, 1)}>
                                    <Plus aria-hidden="true" />
                                  </Button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>}
              </fieldset>
              <div className="space-y-1">
                <Label htmlFor="counter-method">Pagamento na retirada</Label>
                <select id="counter-method" className="h-9 w-full rounded-md border border-input bg-card px-2 text-sm" value={method} onChange={(event) => setMethod(event.target.value)}>
                  <option>Pix</option><option>Cartão</option><option>Dinheiro</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="counter-note">Observação (opcional)</Label>
                <Textarea id="counter-note" maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} />
              </div>
            </fieldset>
            <div className="flex justify-between border-t pt-3 font-semibold"><span>Total</span><span>{currency.format(total)}</span></div>
            <Button type="submit" className="w-full" disabled={saving || loading || menuError || !name.trim() || !selected.length}>
              {saving ? "Inserindo pedido…" : "Inserir na fila"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
