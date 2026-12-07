import { createFileRoute } from "@tanstack/react-router";
import Catalog from "@/pages/Catalog";

export const Route = createFileRoute("/catalog")({
  head: () => ({ meta: [
    { title: "Meu cardápio | Espetinho do Japa" },
    { name: "description", content: "Cadastre espetinhos, preços, fotos e quantidades disponíveis." },
    { property: "og:title", content: "Meu cardápio | Espetinho do Japa" },
    { property: "og:description", content: "Cadastre espetinhos, preços, fotos e quantidades disponíveis." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Catalog,
});
