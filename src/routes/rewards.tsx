import { createFileRoute } from "@tanstack/react-router";
import Rewards from "@/pages/Rewards";

export const Route = createFileRoute("/rewards")({
  head: () => ({ meta: [
    { title: "Loja G | Espetinho do Japa" },
    { name: "description", content: "Troque Pontos G por recompensas." },
    { property: "og:title", content: "Loja G | Espetinho do Japa" },
    { property: "og:description", content: "Troque Pontos G por recompensas." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Rewards,
});
