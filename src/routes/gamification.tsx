import { createFileRoute } from "@tanstack/react-router";
import Gamification from "@/pages/Gamification";

export const Route = createFileRoute("/gamification")({
  head: () => ({ meta: [
    { title: "Conquistas | Espetinho do Japa" },
    { name: "description", content: "Acompanhe Pontos G, XP e conquistas." },
    { property: "og:title", content: "Conquistas | Espetinho do Japa" },
    { property: "og:description", content: "Acompanhe Pontos G, XP e conquistas." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Gamification,
});
