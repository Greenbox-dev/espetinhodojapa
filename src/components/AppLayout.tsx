import { ReactNode, useEffect, useState } from "react";
import { Bell, Flame } from "lucide-react";
import { Link } from "@/lib/rr-compat";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/lib/i18n";

interface Notification {
  id: string;
  title: string;
  msg: string;
  read: boolean;
  created_at: string;
}

export default function AppLayout({ children, title }: { children: ReactNode; title?: string }) {
  const { profile } = useAuth();
  const { t } = useI18n();
  const [notifs, setNotifs] = useState<Notification[]>([]);
  const [open, setOpen] = useState(false);

  const loadNotifs = async () => {
    if (!profile) return;
    const { data } = await supabase.from("notifications").select("id, title, msg, read, created_at").eq("user_id", profile.id).order("created_at", { ascending: false }).limit(20);
    setNotifs((data ?? []) as Notification[]);
  };

  useEffect(() => {
    void loadNotifs();
    if (!profile) return;
    const channel = supabase.channel("notifs-" + profile.id).on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${profile.id}` }, () => void loadNotifs()).subscribe();
    return () => { void supabase.removeChannel(channel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  const unread = notifs.filter((notification) => !notification.read).length;
  const markAllRead = async () => {
    if (!profile || unread === 0) return;
    await supabase.from("notifications").update({ read: true }).eq("user_id", profile.id).eq("read", false);
    await loadNotifs();
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="sticky top-0 z-30 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-md mx-auto px-4 h-20 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 min-w-0">
            <span className="w-11 h-11 rounded-2xl gradient-hero text-primary-foreground grid place-items-center shadow-soft shrink-0"><Flame className="w-6 h-6" /></span>
            <span className="min-w-0"><strong className="block font-display text-lg leading-none truncate">{title ?? "Espetinho do Japa"}</strong>{!title && <span className="block text-[10px] uppercase tracking-[0.2em] text-muted-foreground mt-1.5">Na brasa, do seu jeito</span>}</span>
          </Link>
          <Popover open={open} onOpenChange={(value) => { setOpen(value); if (value) void markAllRead(); }}>
            <PopoverTrigger asChild>
              <button aria-label="Notificações" className="relative w-10 h-10 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground">
                <Bell className="w-4 h-4" />
                {unread > 0 && <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full min-w-[18px] h-[18px] grid place-items-center px-1">{unread}</span>}
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80 p-0">
              <div className="p-3 border-b font-bold text-sm">{t.notifs.title}</div>
              <div className="max-h-96 overflow-y-auto">
                {notifs.length === 0 ? <p className="p-6 text-center text-sm text-muted-foreground">{t.notifs.empty}</p> : notifs.map((notification) => (
                  <div key={notification.id} className="flex gap-3 p-3 border-b last:border-0">
                    <Bell className="w-5 h-5 shrink-0 text-primary mt-0.5" />
                    <div><p className="font-semibold text-sm">{notification.title}</p><p className="text-xs text-muted-foreground">{notification.msg}</p><p className="text-[10px] text-muted-foreground mt-1">{new Date(notification.created_at).toLocaleString("pt-BR")}</p></div>
                  </div>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </header>
      <main className="max-w-md mx-auto px-4 py-5">{children}</main>
      <footer className="max-w-md mx-auto px-4 py-6 text-center text-xs text-muted-foreground">© 2026 Espetinho do Japa · v3.17.2</footer>
    </div>
  );
}
