import { siteUrl } from "@/lib/site-url";
import { useState } from "react";
import RecoverPasswordDialog from "@/components/RecoverPasswordDialog";
import CounterOrderCard from "@/components/CounterOrderCard";
import InstallAppCard from "@/components/InstallAppCard";
import AppLayout from "@/components/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useNavigate } from "@/lib/rr-compat";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ChevronRight, LogOut, QrCode, Leaf, Star, Pencil, User } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useI18n, type LangCode } from "@/lib/i18n";

const LANGUAGES: { code: LangCode; label: string }[] = [
  { code: "pt-br", label: "Português (BR)" },
  { code: "en-us", label: "English (US)" },
  { code: "es-es", label: "Español (ES)" },
];

function encodeCreds(email: string, password: string) {
  return btoa(unescape(encodeURIComponent(JSON.stringify({ e: email, p: password }))));
}

export default function Account() {
  const { profile, signOut, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const { t, lang, setLang } = useI18n();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile?.name ?? "");

  const [qrOpen, setQrOpen] = useState(false);
  const [qrEmail, setQrEmail] = useState("");
  const [qrPassword, setQrPassword] = useState("");
  const [qrToken, setQrToken] = useState<string | null>(null);

  if (!profile) return null;

  const changeLang = (code: LangCode) => {
    setLang(code);
    const l = LANGUAGES.find((x) => x.code === code)!;
    toast.success(l.label);
  };

  const save = async () => {
    if (!name.trim()) return toast.error(t.account.nameRequired);
    await supabase.from("profiles").update({ name }).eq("id", profile.id);
    await refreshProfile();
    setEditing(false);
    toast.success(t.account.profileUpdated);
  };

  const generateQr = () => {
    if (!qrEmail || !qrPassword) {
      toast.error(t.account.fillEmailPwd);
      return;
    }
    setQrToken(encodeCreds(qrEmail, qrPassword));
  };

  const qrUrl = qrToken ? siteUrl(`auth?qr=${encodeURIComponent(qrToken)}`) : "";

  return (
    <AppLayout title={t.account.title}>
      <div className="mb-5 flex items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-primary"><User size={22} aria-hidden="true" /></span>
        <div className="min-w-0">
          <h1 className="break-words text-2xl font-semibold">{profile.name}</h1>
          <p className="break-all text-sm text-muted-foreground">{profile.email}</p>
        </div>
      </div>
      {profile.user_type === "produtor" && <CounterOrderCard producerId={profile.id} />}
      <Card className="divide-y overflow-hidden">
        <div className="px-4 py-3">
          <Label className="text-xs text-muted-foreground">{t.account.name}</Label>
          {editing ? (
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          ) : (
            <p className="font-semibold text-lg">{profile.name}</p>
          )}
        </div>
        <div className="px-4 py-3">
          <Label className="text-xs text-muted-foreground">{t.account.email}</Label>
          <p className="font-medium">{profile.email}</p>
        </div>
        <div className="px-4 py-3">
          <Label className="text-xs text-muted-foreground">{t.account.accountType}</Label>
          <p className="font-medium capitalize">{profile.user_type}</p>
        </div>
        {profile.user_type === "cliente" && (
          <div className="grid grid-cols-2 gap-2 px-4 py-3">
            <div>
              <Label className="text-xs text-muted-foreground">{t.account.ecoPoints}</Label>
              <p className="font-semibold text-primary flex items-center gap-1"><Leaf className="w-4 h-4" /> {profile.eco_points}</p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">XP</Label>
              <p className="font-semibold text-amber-500 flex items-center gap-1"><Star className="w-4 h-4" /> {profile.xp ?? 0}</p>
            </div>
          </div>
        )}
        {editing ? (
          <div className="flex gap-2 px-4 py-3">
            <Button onClick={save} className="flex-1">{t.account.save}</Button>
            <Button variant="outline" onClick={() => { setEditing(false); setName(profile.name); }}>{t.account.cancel}</Button>
          </div>
        ) : (
          <Button variant="ghost" className="h-auto min-h-12 w-full justify-start rounded-none px-4" onClick={() => setEditing(true)}><Pencil className="w-4 h-4 text-primary" aria-hidden="true" />{t.account.edit}<ChevronRight className="ml-auto text-muted-foreground" aria-hidden="true" /></Button>
        )}

        <Button
          type="button"
          variant="ghost"
          className="h-auto min-h-12 w-full justify-start rounded-none px-4"
          onClick={() => {
            setQrToken(null);
            setQrEmail(profile.email);
            setQrPassword("");
            setQrOpen(true);
          }}
        >
          <QrCode className="w-4 h-4 text-primary" aria-hidden="true" />
          {t.account.qrButton}
          <ChevronRight className="ml-auto text-muted-foreground" aria-hidden="true" />
        </Button>

        <RecoverPasswordDialog initialEmail={profile.email} className="h-12 w-full justify-start rounded-none px-4" />

        <div className="px-4 py-3">
          <Label className="text-xs text-muted-foreground">{t.account.language}</Label>
          <div className="grid grid-cols-3 gap-2 mt-1">
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => changeLang(l.code)}
                className={`flex flex-col items-center gap-1 rounded-lg border p-2 transition ${
                  lang === l.code
                    ? "border-primary bg-primary/10"
                    : "border-border hover:bg-muted"
                }`}
                aria-pressed={lang === l.code}
              >

                <span className="text-xs font-medium">{l.code}</span>
              </button>
            ))}
          </div>
        </div>
      </Card>

      {profile.user_type === "cliente" && <InstallAppCard />}

      <Button variant="destructive" className="w-full mt-4 h-12" onClick={async () => { await signOut(); navigate("/auth"); }}>
        <LogOut className="w-4 h-4 mr-2" /> {t.account.signOut}
      </Button>

      <Dialog open={qrOpen} onOpenChange={setQrOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t.account.qrTitle}</DialogTitle>
            <DialogDescription>{t.account.qrDesc}</DialogDescription>
          </DialogHeader>

          {!qrToken ? (
            <div className="space-y-3">
              <div>
                <Label htmlFor="qr-email">{t.account.email}</Label>
                <Input id="qr-email" type="email" value={qrEmail} onChange={(e) => setQrEmail(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="qr-password">{t.account.password}</Label>
                <Input id="qr-password" type="password" value={qrPassword} onChange={(e) => setQrPassword(e.target.value)} />
              </div>
              <Button onClick={generateQr} className="w-full">{t.account.generateQr}</Button>
              <p className="text-xs text-muted-foreground">{t.account.qrWarn}</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <div className="bg-white p-4 rounded-xl">
                <QRCodeSVG value={qrUrl} size={220} level="M" />
              </div>
              <p className="text-xs text-muted-foreground text-center break-all">{qrEmail}</p>
              <Button variant="outline" className="w-full" onClick={() => setQrToken(null)}>
                {t.account.generateAnother}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
