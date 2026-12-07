import { useState, type ReactNode } from "react";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Package, Trophy, Gift, Clock, Save, LoaderCircle, ShieldCheck, Mail, Smartphone } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { notificationPreferencesSchema, type NotificationPreferences } from "@/lib/notification-preferences";
import { notificationCopy } from "@/lib/notification-copy";
import { useI18n } from "@/lib/i18n";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

function Section({ icon: Icon, title, subtitle, children }: { icon: typeof Bell; title: string; subtitle: string; children: ReactNode }) {
  return <section className="border-b border-border pb-6 pt-5 space-y-4"><div className="flex items-center gap-3"><Icon className="size-5 shrink-0 text-primary" aria-hidden="true" /><div className="min-w-0"><h2 className="font-semibold text-base">{title}</h2><p className="text-xs text-muted-foreground">{subtitle}</p></div></div>{children}</section>;
}
function Toggle({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return <div className="flex items-center justify-between gap-4"><Label htmlFor={id} className="text-sm leading-relaxed">{label}</Label><Switch id={id} checked={checked} onCheckedChange={onChange} className="shrink-0" /></div>;
}
function Choice({ id, label, value, options, onChange }: { id: string; label: string; value: string; options: [string, string][]; onChange: (value: string) => void }) {
  return <div className="space-y-2"><Label htmlFor={id}>{label}</Label><Select value={value} onValueChange={onChange}><SelectTrigger id={id}><SelectValue /></SelectTrigger><SelectContent>{options.map(([key, text]) => <SelectItem key={key} value={key}>{text}</SelectItem>)}</SelectContent></Select></div>;
}

export default function NotificationPreferencesForm({ userId }: { userId: string }) {
  const { lang } = useI18n();
  const c = notificationCopy[lang];
  const queryClient = useQueryClient();
  const queryKey = ["notification-preferences", userId];
  const { data: stored } = useSuspenseQuery({ queryKey, queryFn: async () => {
    const { data, error } = await supabase.from("notification_preferences").select("*").eq("user_id", userId).maybeSingle();
    if (error) throw new Error(c.loadError);
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return notificationPreferencesSchema.parse(data ?? { timezone, language: lang });
  }, staleTime: 0 });
  const [prefs, setPrefs] = useState<NotificationPreferences>(stored);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const dirty = JSON.stringify(prefs) !== JSON.stringify(stored);
  function change<K extends keyof NotificationPreferences>(key: K, value: NotificationPreferences[K]) { setPrefs((p) => ({ ...p, [key]: value })); setError(""); }
  function toggle(key: keyof NotificationPreferences, label: string) {
    return <Toggle id={key} label={label} checked={prefs[key] === true} onChange={(value) => change(key, value as NotificationPreferences[typeof key])} />;
  }
  function choice(key: keyof NotificationPreferences, label: string, options: [string, string][]) {
    return <Choice id={key} label={label} value={String(prefs[key])} options={options} onChange={(value) => change(key, value as NotificationPreferences[typeof key])} />;
  }
  function times(start: "receive_start" | "silent_start", end: "receive_end" | "silent_end") {
    return <div className="grid grid-cols-2 gap-3"><div className="min-w-0 space-y-2"><Label htmlFor={start}>{c.start}</Label><Input id={start} type="time" value={prefs[start]} onChange={(e) => change(start, e.target.value)} className="w-full min-w-0" required /></div><div className="min-w-0 space-y-2"><Label htmlFor={end}>{c.end}</Label><Input id={end} type="time" value={prefs[end]} onChange={(e) => change(end, e.target.value)} className="w-full min-w-0" required /></div></div>;
  }
  const save = async () => {
    const parsed = notificationPreferencesSchema.safeParse({ ...prefs, language: lang });
    if (!parsed.success) { setError(c.invalid); return; }
    setSaving(true); setError("");
    try {
      const { data, error: saveError } = await supabase.from("notification_preferences").upsert({ user_id: userId, ...parsed.data }).select("*").single();
      if (saveError) throw saveError;
      const saved = notificationPreferencesSchema.parse(data);
      setPrefs(saved); queryClient.setQueryData(queryKey, saved); toast.success(c.saved);
    } catch { setError(c.error); } finally { setSaving(false); }
  };
  const zones = Array.from(new Set([prefs.timezone, Intl.DateTimeFormat().resolvedOptions().timeZone, "America/Sao_Paulo", "America/Manaus", "America/Rio_Branco", "Europe/Lisbon", "Europe/Madrid", "UTC"]));
  return <form onSubmit={(event) => { event.preventDefault(); void save(); }}>
    <fieldset disabled={saving} className="min-w-0">
      <Section icon={Package} title={c.orders} subtitle={c.ordersSub}>
        {choice("orders_frequency", c.frequency, [["all", c.allUpdates], ["important", c.important], ["daily", c.daily]])}
        {toggle("order_confirmed", c.confirmed)}{toggle("order_preparation", c.preparation)}{toggle("order_sent", c.sent)}{toggle("order_delivered", c.delivered)}
        <div className="flex items-start gap-2 text-xs text-muted-foreground"><ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden="true" /><div><p className="font-medium text-foreground">{c.critical}</p><p>{c.always}</p></div></div>
      </Section>
      <Section icon={Trophy} title={c.achievements} subtitle={c.achievementsSub}>
        {choice("achievements_scope", c.scope, [["all", c.allAchievements], ["special", c.special]])}
        {prefs.achievements_scope === "special" && <p className="text-xs text-muted-foreground">{c.specialHint}</p>}
        {toggle("level_up", c.level)}{toggle("mission_completed", c.mission)}
        {choice("achievements_frequency", c.frequency, [["immediate", c.immediate], ["daily", c.daily]])}
      </Section>
      <Section icon={Gift} title={c.shop} subtitle={c.shopSub}>
        {toggle("shop_gifts", c.gift)}{toggle("shop_rewards", c.reward)}{toggle("shop_specials", c.offer)}{toggle("shop_news", c.news)}
        {choice("shop_frequency", c.frequency, [["immediate", c.immediate], ["weekly", c.weekly]])}
      </Section>
      <Section icon={Clock} title={c.general} subtitle={c.generalSub}>
        {toggle("enabled", c.enabled)}
        {choice("activity_digest", c.digest, [["off", c.off], ["daily", c.daily], ["weekly", c.weekly]])}
        {toggle("receive_window", c.receive)}{prefs.receive_window && times("receive_start", "receive_end")}
        {toggle("silent", c.silent)}{prefs.silent && times("silent_start", "silent_end")}
        {choice("timezone", c.timezone, zones.map((zone) => [zone, zone]))}
        <div className="space-y-3"><p className="font-medium text-sm">{c.channel}</p>{toggle("app_channel", c.app)}
          {[{ icon: Mail, label: c.email }, { icon: Smartphone, label: c.push }].map(({ icon: Icon, label }) => <div key={label} className="flex items-center justify-between gap-3 text-muted-foreground"><span className="flex items-center gap-2 text-sm"><Icon className="size-4" aria-hidden="true" />{label}</span><span className="text-xs">{c.unavailable}</span></div>)}
        </div>
      </Section>
      <div className="pt-5 space-y-3"><p role="status" className="text-xs text-muted-foreground">{dirty ? c.unsaved : ""}</p>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<Button type="submit" className="w-full"><span aria-hidden="true">{saving ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" /> : <Save className="size-4" />}</span>{saving ? c.saving : c.save}</Button></div>
    </fieldset>
  </form>;
}
