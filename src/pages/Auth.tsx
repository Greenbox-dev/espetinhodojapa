import RecoverPasswordDialog from "@/components/RecoverPasswordDialog";
import { useState } from "react";
import { useNavigate } from "@/lib/rr-compat";
import { supabase } from "@/integrations/supabase/client";
import { siteUrl } from "@/lib/site-url";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function Auth() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAuth = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: siteUrl(),
            data: { name: name || email.split("@")[0] },
          },
        });
        if (error) throw error;
        if (!data.session) {
          toast.success("Confira seu e-mail para confirmar o cadastro.");
          setMode("login");
          return;
        }
        toast.success("Conta criada!");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Bem-vindo de volta!");
      }
      navigate("/", { replace: true });
    } catch (error: any) {
      toast.error(error.message || "Não foi possível entrar. Confira seus dados.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: siteUrl() },
    });
    if (error) toast.error("Não foi possível entrar com o Google.");
  };

  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md rounded-2xl border bg-card">
        <div className="p-5 sm:p-8">
          <div className="mb-6 text-center text-foreground">
            <img src={`${import.meta.env.BASE_URL}app-icon-192.png`} alt="" width={104} height={104} className="mx-auto size-26 object-contain" />
            <h1 className="font-display text-4xl font-semibold mt-3">Espetinho do Japa</h1>
            <p className="text-sm opacity-75 mt-2">Pedidos para retirada</p>
          </div>

          <Button type="button" variant="outline" className="h-12 w-full border-primary/30 text-primary hover:text-primary" onClick={handleGoogle}>Continuar com Google</Button>
          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex-1 border-t" />
            ou use seu e-mail
            <span className="flex-1 border-t" />
          </div>

          <div>
            <div className="flex gap-2 mb-6 p-1 bg-muted rounded-xl">
              <button onClick={() => setMode("login")} className={`flex-1 py-2.5 rounded-lg text-sm font-semibold border border-transparent transition-colors ${mode === "login" ? "bg-card border-border text-primary" : "text-muted-foreground"}`}>Entrar</button>
              <button onClick={() => setMode("signup")} className={`flex-1 py-2.5 rounded-lg text-sm font-semibold border border-transparent transition-colors ${mode === "signup" ? "bg-card border-border text-primary" : "text-muted-foreground"}`}>Criar conta</button>
            </div>

            <form onSubmit={handleAuth} className="space-y-4">
              {mode === "signup" && (
                <div><Label htmlFor="name">Seu nome</Label><Input id="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Como podemos te chamar?" required /></div>
              )}
              <div><Label htmlFor="email">E-mail</Label><Input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="voce@email.com" /></div>
              <div><Label htmlFor="password">Senha</Label><Input id="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Mínimo de 6 caracteres" /></div>
              <Button type="submit" className="w-full h-12 text-base font-semibold" disabled={loading}>{loading ? "Aguarde..." : mode === "login" ? "Entrar" : "Criar minha conta"}</Button>
            </form>
            {mode === "login" && <RecoverPasswordDialog initialEmail={email} className="mt-2 w-full text-primary" />}
          </div>
          <p className="mt-6 text-center text-xs text-muted-foreground">© 2026 Espetinho do Japa · v3.17.2</p>
        </div>
      </div>
    </main>
  );
}
