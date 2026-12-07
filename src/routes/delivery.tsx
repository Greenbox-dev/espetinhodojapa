import { createFileRoute } from "@tanstack/react-router";
import Delivery from "@/pages/Delivery";

export const Route = createFileRoute("/delivery")({
  head: () => ({ meta: [
    { title: "Entregas | Espetinho do Japa" },
    { name: "description", content: "Acompanhe suas entregas Espetinho do Japa." },
    { property: "og:title", content: "Entregas | Espetinho do Japa" },
    { property: "og:description", content: "Acompanhe suas entregas Espetinho do Japa." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Delivery,
});
