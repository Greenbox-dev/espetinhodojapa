import { createFileRoute } from "@tanstack/react-router";
import RestaurantProfile from "@/pages/RestaurantProfile";

export const Route = createFileRoute("/restaurant-profile")({
  head: () => ({ meta: [
    { title: "Perfil do restaurante | Espetinho do Japa" },
    { name: "description", content: "Gerencie o cadastro do seu restaurante." },
    { property: "og:title", content: "Perfil do restaurante | Espetinho do Japa" },
    { property: "og:description", content: "Gerencie o cadastro do seu restaurante." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: RestaurantProfile,
});
