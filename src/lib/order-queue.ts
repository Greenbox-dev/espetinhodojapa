export type QueueOrder = {
  id: string;
  created_at: string;
  order_number?: number;
  status: string;
  queue_started_at?: string | null;
};

export type QueueStage = "na_fila" | "em_preparo" | "pronto" | "concluido" | "em_entrega";

export function getQueueStage(order: Pick<QueueOrder, "status" | "queue_started_at">): QueueStage {
  if (order.status === "entregue") return "concluido";
  if (order.status === "pronto") return "pronto";
  if (order.status === "a_caminho" || order.status === "chegou") return "em_entrega";
  return order.queue_started_at ? "em_preparo" : "na_fila";
}

export function sortByArrival<T extends Pick<QueueOrder, "created_at" | "order_number">>(orders: T[]): T[] {
  return [...orders].sort((a, b) => {
    if (a.order_number !== undefined && b.order_number !== undefined) {
      return a.order_number - b.order_number;
    }
    const difference = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    return difference || a.created_at.localeCompare(b.created_at);
  });
}

export function getQueuePosition<T extends QueueOrder>(orders: T[], orderId: string): number | null {
  const target = orders.find((order) => order.id === orderId);
  if (!target || getQueueStage(target) !== "na_fila") return null;

  const waiting = sortByArrival(orders).filter((order) => getQueueStage(order) === "na_fila");
  const index = waiting.findIndex((order) => order.id === orderId);
  return index >= 0 ? index + 1 : null;
}

export const QUEUE_STAGE_LABELS: Record<QueueStage, string> = {
  na_fila: "Na fila",
  em_preparo: "Na churrasqueira",
  pronto: "Pronto para retirar",
  concluido: "Pedido concluído",
  em_entrega: "Em entrega",
};
