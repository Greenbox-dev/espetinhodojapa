import { Suspense } from "react";
import AppLayout from "@/components/AppLayout";
import NotificationPreferencesForm from "@/components/NotificationPreferencesForm";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useNavigate, Link } from "@/lib/rr-compat";
import { LogOut, Languages } from "lucide-react";
import { useI18n, type LangCode } from "@/lib/i18n";
import { notificationCopy } from "@/lib/notification-copy";

const LANGUAGES: { code: LangCode; label: string; flag: string }[] = [
  { code: "pt-br", label: "Português (BR)", flag: "🇧🇷" },
  { code: "en-us", label: "English (US)", flag: "🇺🇸" },
  { code: "es-es", label: "Español (ES)", flag: "🇪🇸" },
];

export default function Settings() {
  const { profile, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const { t, lang, setLang } = useI18n();
  return <AppLayout title={t.account.settings.title}>
    {loading ? <p role="status" className="py-10 text-center text-muted-foreground">{t.common.loading}</p> : !profile ? <Button asChild className="w-full"><Link to="/auth">{notificationCopy[lang].signin}</Link></Button> : <>
      <Suspense fallback={<p role="status" className="py-10 text-center text-muted-foreground">{t.common.loading}</p>}><NotificationPreferencesForm key={profile.id} userId={profile.id} /></Suspense>
      <section className="pt-6 pb-5 border-b border-border space-y-3">
        <Label className="flex items-center gap-2"><Languages className="size-4 text-primary" aria-hidden="true" />{t.account.language}</Label>
        <div className="grid grid-cols-3 gap-2">{LANGUAGES.map((l) => <Button key={l.code} type="button" variant="outline" onClick={() => setLang(l.code)} aria-label={l.label} aria-pressed={lang === l.code} className={`h-auto flex-col gap-2 py-3 ${lang === l.code ? "border-primary bg-primary/10" : ""}`}><span aria-hidden="true">{l.flag}</span><span className="text-xs uppercase">{l.code}</span></Button>)}</div>
      </section>
      <Button variant="destructive" className="w-full mt-5 h-12" onClick={async () => { await signOut(); navigate("/auth"); }}><LogOut className="size-4" aria-hidden="true" />{t.account.signOut}</Button>
    </>}
  </AppLayout>;
}
