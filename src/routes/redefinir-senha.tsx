import { useState, useSyncExternalStore, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import RecoverPasswordDialog from "@/components/RecoverPasswordDialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { getRecoveryUserId, subscribeToRecovery } from "@/lib/password-recovery";

export const Route = createFileRoute("/redefinir-senha")({
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const recoveryUserId = useSyncExternalStore(subscribeToRecovery, getRecoveryUserId);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const updatePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!recoveryUserId || saving) return;
    if (password !== confirmation) {
      setError("As senhas precisam ser iguais.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user.id !== recoveryUserId) {
        setError("Este link não está mais ativo. Solicite outro e-mail.");
        return;
      }
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setError(error.code === "same_password"
          ? "Escolha uma senha diferente da anterior."
          : "Não foi possível trocar a senha. Confira o link ou tente uma nova senha.");
        return;
      }
      const { error: signOutError } = await supabase.auth.signOut();
      toast.success("Senha atualizada");
      await navigate({ to: signOutError ? "/" : "/auth", replace: true });
    } catch {
      setError("Não foi possível terminar a troca agora. Tente novamente.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="mx-auto grid min-h-screen max-w-md items-center px-4 py-8">
      <Card className="p-5 sm:p-8">
        <h1 className="mb-4 text-3xl font-semibold">Redefinir senha</h1>
        {recoveryUserId ? (
          <form onSubmit={updatePassword} className="space-y-4">
            <div><Label htmlFor="new-password">Nova senha</Label><Input id="new-password" type="password" autoComplete="new-password" minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} /></div>
            <div><Label htmlFor="confirm-password">Confirme a nova senha</Label><Input id="confirm-password" type="password" autoComplete="new-password" minLength={6} required value={confirmation} onChange={(event) => setConfirmation(event.target.value)} /></div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={saving}>{saving ? "Salvando…" : "Salvar nova senha"}</Button>
          </form>
        ) : (
          <>
            <p className="mb-3 text-sm text-muted-foreground">Abra o link do e-mail de recuperação. Se ele expirou ou já foi usado, peça um novo.</p>
            <RecoverPasswordDialog className="w-full text-primary" />
            <Button asChild variant="outline" className="mt-2 w-full"><Link to="/auth">Voltar para entrar</Link></Button>
          </>
        )}
      </Card>
    </main>
  );
}
