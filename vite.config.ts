import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import tsconfigPaths from "vite-tsconfig-paths";

function isPublicSupabaseKey(key: string) {
  if (key.startsWith("sb_publishable_")) return true;
  try {
    const payload = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString());
    return payload.role === "anon";
  } catch {
    return false;
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_SUPABASE_");
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (key && !isPublicSupabaseKey(key)) {
    throw new Error("VITE_SUPABASE_PUBLISHABLE_KEY deve ser uma chave pública publishable ou anon.");
  }

  return {
    base: process.env.PAGES_BASE_PATH || "/",
    plugins: [
      tanstackRouter({ target: "react", autoCodeSplitting: true }),
      react(),
      tailwindcss(),
      tsconfigPaths(),
    ],
  };
});
