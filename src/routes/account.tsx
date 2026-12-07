import { createFileRoute } from "@tanstack/react-router";
import Account from "@/pages/Account";

export const Route = createFileRoute("/account")({
  head: () => ({ meta: [
    { title: "Minha conta | Espetinho do Japa" },
    { name: "description", content: "Gerencie seu perfil Espetinho do Japa." },
    { property: "og:title", content: "Minha conta | Espetinho do Japa" },
    { property: "og:description", content: "Gerencie seu perfil Espetinho do Japa." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Account,
});
