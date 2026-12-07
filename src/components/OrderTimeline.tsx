import { getQueueStage, QUEUE_STAGE_LABELS, type QueueStage } from "@/lib/order-queue";
import { QUEUE_STAGE_ICONS } from "@/lib/ui-icons";

const STEPS: QueueStage[] = ["na_fila", "em_preparo", "pronto", "concluido"];

export default function OrderTimeline({ order }: { order: any }) {
  const stage = getQueueStage(order);
  const normalized = stage === "em_entrega" ? "pronto" : stage;
  const currentIndex = Math.max(0, STEPS.indexOf(normalized));
  const times: Record<QueueStage, string | null> = {
    na_fila: order.created_at ?? null,
    em_preparo: order.queue_started_at ?? null,
    pronto: order.ready_at ?? null,
    concluido: order.delivered_at ?? null,
    em_entrega: order.on_way_at ?? null,
  };

  return (
    <div className="mt-4 pt-4 border-t">
      <p className="text-xs font-semibold text-muted-foreground mb-3">Acompanhamento</p>
      <ol>
        {STEPS.map((step, index) => {
          const Icon = QUEUE_STAGE_ICONS[step];
          const done = index <= currentIndex;
          const active = index === currentIndex;
          const time = times[step];
          return (
            <li key={step} className="flex gap-3 pb-4 last:pb-0 relative">
              {index < STEPS.length - 1 && <span aria-hidden className={`absolute left-[13px] top-7 bottom-0 w-0.5 ${index < currentIndex ? "bg-primary" : "bg-border"}`} />}
              <span className={`relative z-10 shrink-0 w-7 h-7 rounded-full grid place-items-center border-2 ${done ? "bg-primary border-primary text-primary-foreground" : "bg-card border-border text-muted-foreground"} ${active && stage !== "concluido" ? "ring-4 ring-primary/15" : ""}`}><Icon className="w-3.5 h-3.5" /></span>
              <div><p className={`text-sm font-semibold ${done ? "text-foreground" : "text-muted-foreground"}`}>{QUEUE_STAGE_LABELS[step]}</p><p className="text-xs text-muted-foreground mt-0.5">{time ? new Date(time).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "Aguardando"}</p></div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
