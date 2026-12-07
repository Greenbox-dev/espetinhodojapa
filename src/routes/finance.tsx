import { createFileRoute } from "@tanstack/react-router";
import Finance from "@/pages/Finance";

export const Route = createFileRoute("/finance")({
  head: () => ({ meta: [
    { title: "Financeiro | Espetinho do Japa" },
    { name: "description", content: "Acompanhe as vendas e a receita da barraquinha." },
    { property: "og:title", content: "Financeiro | Espetinho do Japa" },
    { property: "og:description", content: "Acompanhe as vendas e a receita da barraquinha." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Finance,
});
