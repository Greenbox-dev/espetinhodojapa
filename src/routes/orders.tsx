import { createFileRoute } from "@tanstack/react-router";
import Orders from "@/pages/Orders";

export const Route = createFileRoute("/orders")({
  head: () => ({ meta: [
    { title: "Fila de pedidos | Espetinho do Japa" },
    { name: "description", content: "Acompanhe a posição na fila, o preparo e a retirada dos espetinhos." },
    { property: "og:title", content: "Fila de pedidos | Espetinho do Japa" },
    { property: "og:description", content: "Acompanhe a posição na fila, o preparo e a retirada dos espetinhos." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Orders,
});
