import { createFileRoute } from "@tanstack/react-router";
import Checkout from "@/pages/Checkout";

export const Route = createFileRoute("/checkout")({
  head: () => ({ meta: [
    { title: "Finalizar pedido | Espetinho do Japa" },
    { name: "description", content: "Adicione observações, escolha o pagamento na retirada e envie para a fila." },
    { property: "og:title", content: "Finalizar pedido | Espetinho do Japa" },
    { property: "og:description", content: "Adicione observações, escolha o pagamento na retirada e envie para a fila." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Checkout,
});
