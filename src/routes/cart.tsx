import { createFileRoute } from "@tanstack/react-router";
import Cart from "@/pages/Cart";

export const Route = createFileRoute("/cart")({
  head: () => ({ meta: [
    { title: "Seu pedido | Espetinho do Japa" },
    { name: "description", content: "Revise os espetinhos e as quantidades antes de enviar seu pedido." },
    { property: "og:title", content: "Seu pedido | Espetinho do Japa" },
    { property: "og:description", content: "Revise os espetinhos e as quantidades antes de enviar seu pedido." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Cart,
});
