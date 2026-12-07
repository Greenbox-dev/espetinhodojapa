import { createFileRoute } from "@tanstack/react-router";
import Marketplace from "@/pages/Marketplace";

export const Route = createFileRoute("/marketplace")({
  head: () => ({ meta: [
    { title: "Cardápio | Espetinho do Japa" },
    { name: "description", content: "Escolha espetinhos, acompanhamentos e bebidas para o seu pedido." },
    { property: "og:title", content: "Cardápio | Espetinho do Japa" },
    { property: "og:description", content: "Escolha espetinhos, acompanhamentos e bebidas para o seu pedido." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Marketplace,
});
