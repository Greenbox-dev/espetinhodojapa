import { createFileRoute } from "@tanstack/react-router";
import ProducerProfile from "@/pages/ProducerProfile";

export const Route = createFileRoute("/producer-profile")({
  head: () => ({ meta: [
    { title: "Dados da barraquinha | Espetinho do Japa" },
    { name: "description", content: "Gerencie os dados e a localização da barraquinha." },
    { property: "og:title", content: "Dados da barraquinha | Espetinho do Japa" },
    { property: "og:description", content: "Gerencie os dados e a localização da barraquinha." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ProducerProfile,
});
