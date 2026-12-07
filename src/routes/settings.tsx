import { createFileRoute } from "@tanstack/react-router";
import Settings from "@/pages/Settings";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [
    { title: "Configurações | Espetinho do Japa" },
    { name: "description", content: "Gerencie as preferências da sua conta na barraquinha." },
    { property: "og:title", content: "Configurações | Espetinho do Japa" },
    { property: "og:description", content: "Gerencie as preferências da sua conta na barraquinha." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Settings,
});
