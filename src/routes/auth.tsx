import { createFileRoute } from "@tanstack/react-router";
import Auth from "@/pages/Auth";

export const Route = createFileRoute("/auth")({
  component: Auth,
  head: () => ({ meta: [
    { title: "Entrar | Espetinho do Japa" },
    { name: "description", content: "Entre para pedir espetinhos ou gerenciar a fila da sua barraquinha." },
    { property: "og:title", content: "Entrar | Espetinho do Japa" },
    { property: "og:description", content: "Entre para pedir espetinhos ou gerenciar a fila da sua barraquinha." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});
