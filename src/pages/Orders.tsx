import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, ChefHat, ClipboardList, Clock3, Flame, ListOrdered, MessageSquareText, PackageCheck } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import OrderTimeline from "@/components/OrderTimeline";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { getQueueStage, QUEUE_STAGE_LABELS, sortByArrival, type QueueStage } from "@/lib/order-queue";
import { QUEUE_STAGE_ICONS } from "@/lib/ui-icons";
import { Link } from "@/lib/rr-compat";
import { toast } from "sonner";

const STAGE_STYLES: Record<QueueStage, string> = {
  na_fila: "bg-accent/25 text-accent-foreground border-accent/40",
  em_preparo: "bg-primary/10 text-primary border-primary/20",
  pronto: "bg-success/10 text-success border-success/20",
  concluido: "bg-muted text-muted-foreground border-border",
  em_entrega: "bg-warning/10 text-warning border-warning/20",
};

export default function Orders() {
  const { profile } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [positions, setPositions] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [view, setView] = useState<"ativa" | "historico">("ativa");
  const isOwner = profile?.user_type === "produtor";

  const load = async () => {
    if (!profile) return;
    let query = supabase.from("orders").select("*").order("created_at", { ascending: false });
    if (!isOwner) query = query.eq("client_id", profile.id);
    const { data, error } = await query;
    if (error) toast.error("Não foi possível carregar os pedidos.");
    const rows = data ?? [];
    setOrders(rows);

    if (!isOwner) {
      const entries = await Promise.all(rows.filter((order) => getQueueStage(order) === "na_fila").map(async (order) => {
        const { data: position } = await supabase.rpc("get_order_queue_position", { _order_id: order.id });
        return [order.id, position] as const;
      }));
      setPositions(Object.fromEntries(entries.filter((entry) => typeof entry[1] === "number")) as Record<string, number>);
    }
    setLoading(false);
  };

  useEffect(() => {
    void load();
    if (!profile) return;
    const channel = supabase.channel("skewer-orders-" + profile.id).on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => void load()).subscribe();
    return () => { void supabase.removeChannel(channel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id, profile?.user_type]);

  const active = useMemo(() => sortByArrival(orders.filter((order) => order.status !== "entregue")), [orders]);
  const history = orders.filter((order) => order.status === "entregue");
  const shown = view === "ativa" ? active : history;
  const waiting = active.filter((order) => getQueueStage(order) === "na_fila");

  const updateOrder = async (order: any) => {
    const stage = getQueueStage(order);
    setUpdating(order.id);
    const now = new Date().toISOString();
    const changes = stage === "na_fila" ? { queue_started_at: now } : stage === "em_preparo" ? { status: "pronto" as const, ready_at: now } : { status: "entregue" as const, delivered_at: now };
    const { error } = await supabase.from("orders").update(changes).eq("id", order.id);
    setUpdating(null);
    if (error) return toast.error(error.message);
    toast.success(stage === "na_fila" ? "Preparo iniciado!" : stage === "em_preparo" ? "Pedido pronto para retirada!" : "Retirada concluída!");
    await load();
  };

  return (
    <AppLayout title={isOwner ? "Fila de pedidos" : "Meus pedidos"}>
      <div className="mb-5 flex items-end justify-between gap-3">
        <div><h1 className="text-3xl font-black">{isOwner ? "Fila da barraquinha" : "Meus pedidos"}</h1><p className="text-sm text-muted-foreground mt-1">{isOwner ? "Do primeiro ao último, sem perder a ordem." : "Acompanhe cada etapa até a retirada."}</p></div>
        {isOwner && waiting.length > 0 && <Badge className="bg-primary text-primary-foreground shrink-0">{waiting.length} na fila</Badge>}
      </div>

      <div className="grid grid-cols-2 gap-2 p-1 bg-muted rounded-xl mb-4">
        <button onClick={() => setView("ativa")} className={`py-2.5 rounded-lg text-sm font-semibold ${view === "ativa" ? "bg-card shadow-soft" : "text-muted-foreground"}`}>{isOwner ? "Fila atual" : "Em andamento"} ({active.length})</button>
        <button onClick={() => setView("historico")} className={`py-2.5 rounded-lg text-sm font-semibold ${view === "historico" ? "bg-card shadow-soft" : "text-muted-foreground"}`}>Concluídos ({history.length})</button>
      </div>

      {loading ? <p className="text-center text-muted-foreground py-16">Carregando pedidos...</p> : shown.length === 0 ? (
        <Card className="p-8 text-center border-0 shadow-soft"><ClipboardList className="w-10 h-10 mx-auto text-muted-foreground mb-3" /><h2 className="text-xl font-bold">{view === "ativa" ? "Nenhum pedido por aqui" : "Nenhum pedido concluído"}</h2><p className="text-sm text-muted-foreground mt-2">{isOwner ? "Os próximos pedidos aparecerão nesta fila." : "Quando você fizer um pedido, ele aparecerá aqui."}</p>{!isOwner && view === "ativa" && <Link to="/marketplace"><Button className="mt-5">Fazer um pedido</Button></Link>}</Card>
      ) : (
        <div className="space-y-4">
          {shown.map((order) => {
            const stage = getQueueStage(order) as QueueStage;
            const StatusIcon = QUEUE_STAGE_ICONS[stage];
            const position = isOwner ? waiting.findIndex((item) => item.id === order.id) + 1 : positions[order.id];
            return (
              <Card key={order.id} className="p-4 border-0 shadow-soft">
                <div className="flex justify-between items-start gap-3">
                  <div><p className="text-xs uppercase tracking-wider text-muted-foreground">Pedido</p><h2 className="font-display text-3xl font-black">#{String(order.order_number ?? order.id.slice(0, 4)).padStart(3, "0")}</h2></div>
                  <Badge variant="outline" className={STAGE_STYLES[stage]}><StatusIcon className="w-3.5 h-3.5 mr-1" />{QUEUE_STAGE_LABELS[stage]}</Badge>
                </div>

                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-muted-foreground"><span className="flex items-center gap-1"><Clock3 className="w-3.5 h-3.5" />{new Date(order.created_at).toLocaleString("pt-BR", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })}</span>{stage === "na_fila" && position > 0 && <span className="flex items-center gap-1 font-bold text-primary"><ListOrdered className="w-3.5 h-3.5" />{position}º na fila</span>}</div>
                {isOwner && <p className="font-bold text-sm mt-3 flex items-center gap-2"><ChefHat className="w-4 h-4 text-primary" />{order.customer_name || "Cliente"}</p>}

                <div className="mt-3 rounded-2xl bg-secondary/65 p-3 space-y-2">
                  {(order.items as any[]).map((item, index) => <div key={`${item.id}-${index}`} className="flex justify-between gap-3 text-sm"><span><strong>{item.qty}×</strong> {item.name}</span><span>R$ {(item.qty * item.price).toFixed(2).replace(".", ",")}</span></div>)}
                </div>
                {order.customer_note && <div className="mt-3 p-3 rounded-xl border border-accent/40 bg-accent/10 text-sm flex gap-2"><MessageSquareText className="w-4 h-4 shrink-0 mt-0.5 text-primary" /><span><strong>Observação:</strong> {order.customer_note}</span></div>}
                <div className="flex justify-between items-end mt-4"><div><p className="text-xs text-muted-foreground">Pagamento na retirada</p><p className="text-sm font-semibold">{order.method}</p></div><p className="text-xl font-black">R$ {Number(order.total).toFixed(2).replace(".", ",")}</p></div>

                {isOwner && view === "ativa" && <Button className="w-full mt-4 h-11 font-bold" disabled={updating === order.id} onClick={() => void updateOrder(order)}>{stage === "na_fila" ? <><Flame /> Iniciar preparo</> : stage === "em_preparo" ? <><PackageCheck /> Marcar como pronto</> : stage === "pronto" ? <><CheckCircle2 /> Concluir retirada</> : null}</Button>}
                {!isOwner && view === "ativa" && <OrderTimeline order={order} />}
              </Card>
            );
          })}
        </div>
      )}
    </AppLayout>
  );
}
