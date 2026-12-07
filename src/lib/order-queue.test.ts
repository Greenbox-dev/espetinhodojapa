import { describe, expect, it } from "vitest";
import { getQueuePosition, getQueueStage, sortByArrival, type QueueOrder } from "./order-queue";

const order = (id: string, created_at: string, queue_started_at: string | null = null): QueueOrder => ({
  id,
  created_at,
  queue_started_at,
  status: "preparando",
});

describe("fila da barraquinha", () => {
  it("coloca o pedido novo no fim, pela ordem de chegada", () => {
    const orders = [
      order("novo", "2026-12-05T13:02:00Z"),
      order("primeiro", "2026-12-05T13:00:00Z"),
      order("segundo", "2026-12-05T13:01:00Z"),
    ];

    expect(sortByArrival(orders).map((item) => item.id)).toEqual(["primeiro", "segundo", "novo"]);
    expect(getQueuePosition(orders, "novo")).toBe(3);
  });

  it("não conta pedidos que já estão na churrasqueira", () => {
    const orders = [
      order("preparo", "2026-12-05T13:00:00Z", "2026-12-05T13:03:00Z"),
      order("espera", "2026-12-05T13:01:00Z"),
    ];

    expect(getQueueStage(orders[0]!)).toBe("em_preparo");
    expect(getQueuePosition(orders, "espera")).toBe(1);
  });

  it("informa quando o pedido está pronto para retirar", () => {
    expect(getQueueStage({ ...order("pronto", "2026-12-05T13:00:00Z"), status: "pronto" })).toBe("pronto");
  });
});
