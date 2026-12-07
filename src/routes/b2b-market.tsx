import { createFileRoute } from "@tanstack/react-router";
import B2BMarket from "@/pages/B2BMarket";

export const Route = createFileRoute("/b2b-market")({
  head: () => ({ meta: [
    { title: "Atacado | Espetinho do Japa" },
    { name: "description", content: "Compre produtos de fazendas para seu restaurante." },
    { property: "og:title", content: "Atacado | Espetinho do Japa" },
    { property: "og:description", content: "Compre produtos de fazendas para seu restaurante." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: B2BMarket,
});
