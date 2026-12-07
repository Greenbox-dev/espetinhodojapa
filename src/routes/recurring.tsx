import { createFileRoute } from "@tanstack/react-router";
import Recurring from "@/pages/Recurring";

export const Route = createFileRoute("/recurring")({
  head: () => ({ meta: [
    { title: "Pedidos recorrentes | Espetinho do Japa" },
    { name: "description", content: "Gerencie compras recorrentes do restaurante." },
    { property: "og:title", content: "Pedidos recorrentes | Espetinho do Japa" },
    { property: "og:description", content: "Gerencie compras recorrentes do restaurante." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Recurring,
});
