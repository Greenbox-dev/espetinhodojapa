import { createRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { supabaseConfigured } from "@/integrations/supabase/client";
import { getRouter } from "./router";
import "./lib/password-recovery";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  supabaseConfigured ? (
    <RouterProvider router={getRouter()} />
  ) : (
    <main className="mx-auto max-w-md p-6">
      <h1 className="text-2xl font-bold">Espetinho do Japa</h1>
      <p>O Supabase ainda precisa ser configurado para abrir o cardápio e receber pedidos.</p>
    </main>
  ),
);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch((error) => {
    console.warn("Não foi possível registrar o aplicativo.", error);
  });
}
