import { useState } from "react";
import { Flame } from "lucide-react";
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
    <main className="min-h-screen gradient-hero flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center text-primary-foreground">
          <span className="mx-auto w-20 h-20 rounded-3xl bg-primary-foreground/10 border border-primary-foreground/20 grid place-items-center rotate-3 shadow-elevated"><Flame className="w-11 h-11" /></span>
          <h1 className="font-display text-5xl font-black mt-5 tracking-tight">Espetinho do Japa</h1>
          <p className="text-sm uppercase tracking-[0.25em] opacity-75 mt-2">Na brasa, do seu jeito</p>
        </div>

        <div className="bg-card rounded-3xl p-6 shadow-elevated">
          <div className="flex gap-2 mb-6 p-1 bg-muted rounded-xl">
            <button onClick={() => setMode("login")} className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition ${mode === "login" ? "bg-card text-foreground shadow-soft" : "text-muted-foreground"}`}>Entrar</button>
            <button onClick={() => setMode("signup")} className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition ${mode === "signup" ? "bg-card text-foreground shadow-soft" : "text-muted-foreground"}`}>Criar conta</button>
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            {mode === "signup" && (
              <>
                <div><Label htmlFor="name">Seu nome</Label><Input id="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Como podemos te chamar?" required /></div>

              </>
            )}
            <div><Label htmlFor="email">E-mail</Label><Input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="voce@email.com" /></div>
            <div><Label htmlFor="password">Senha</Label><Input id="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Mínimo de 6 caracteres" /></div>
            <Button type="submit" className="w-full h-12 text-base font-bold" disabled={loading}>{loading ? "Aguarde..." : mode === "login" ? "Entrar" : "Criar minha conta"}</Button>
          </form>

          <div className="relative my-5"><div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div><div className="relative flex justify-center text-xs uppercase"><span className="bg-card px-2 text-muted-foreground">ou</span></div></div>
          <Button type="button" variant="outline" className="w-full h-12" onClick={handleGoogle}>Continuar com Google</Button>
        </div>
        <p className="text-center text-xs text-primary-foreground/70 mt-6">© 2026 Espetinho do Japa · v3.17.2</p>
      </div>
    </main>
  );
}
