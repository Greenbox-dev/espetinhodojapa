import { useState, type FormEvent } from "react";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { siteUrl } from "@/lib/site-url";

export default function RecoverPasswordDialog({ initialEmail = "", className }: { initialEmail?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const requestReset = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending || !email.trim()) return;
    setSending(true);
    setError("");
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: siteUrl("redefinir-senha/"),
      });
      if (error?.status === 429) {
        setError("Aguarde alguns minutos antes de pedir outro e-mail.");
      } else if (error) {
        setError("Não foi possível enviar o link agora. Tente novamente.");
      } else {
        setSent(true);
      }
    } catch {
      setError("Não foi possível enviar o link agora. Tente novamente.");
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <Button type="button" variant="ghost" className={className} onClick={() => {
        setEmail(initialEmail);
        setError("");
        setSent(false);
        setOpen(true);
      }}>
        <KeyRound aria-hidden="true" /> Recuperar senha
      </Button>
      <Dialog open={open} onOpenChange={(next) => { if (!sending) setOpen(next); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Recuperar senha</DialogTitle>
            <DialogDescription>Informe o e-mail cadastrado para pedir um link de redefinição.</DialogDescription>
          </DialogHeader>
          {sent ? (
            <p role="status" className="text-sm text-muted-foreground">Se houver uma conta com esse e-mail, você receberá um link. Confira também a pasta de spam.</p>
          ) : (
            <form onSubmit={requestReset} className="space-y-3">
              <Label htmlFor="recovery-email">Seu e-mail</Label>
              <Input id="recovery-email" type="email" autoComplete="email" required value={email} disabled={sending} onChange={(event) => setEmail(event.target.value)} />
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full" disabled={sending}>{sending ? "Enviando…" : "Enviar link de recuperação"}</Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
