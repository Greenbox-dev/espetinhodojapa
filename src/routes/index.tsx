import { createFileRoute } from "@tanstack/react-router";
import Home from "@/pages/Home";

export const Route = createFileRoute("/")({
  component: Home,
  head: () => ({ meta: [
    { title: "Início | Espetinho do Japa" },
    { name: "description", content: "Peça seus espetinhos favoritos e acompanhe a fila da barraquinha." },
    { property: "og:title", content: "Início | Espetinho do Japa" },
    { property: "og:description", content: "Peça seus espetinhos favoritos e acompanhe a fila da barraquinha." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});
