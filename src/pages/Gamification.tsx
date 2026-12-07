import { useEffect, useState } from "react";
import AppLayout from "@/components/AppLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { LEVELS, levelFromPoints, periodKey, divisionForRank, checkAchievements } from "@/lib/gamification";
import { motion, AnimatePresence } from "framer-motion";
import * as Lucide from "lucide-react";
import { toast } from "sonner";

function Icon({ name, className }: { name: string; className?: string }) {
  const C = (Lucide as any)[name] ?? Lucide.Sparkles;
  return <C className={className} />;
}

export default function Gamification() {
  const { profile, refreshProfile } = useAuth();
  const [txs, setTxs] = useState<any[]>([]);
  const [achievements, setAchievements] = useState<any[]>([]);
  const [unlocked, setUnlocked] = useState<Set<string>>(new Set());
  const [missions, setMissions] = useState<any[]>([]);
  const [userMissions, setUserMissions] = useState<Record<string, any>>({});
  const [impact, setImpact] = useState<any>(null);
  const [ranking, setRanking] = useState<any[]>([]);
  const [showLevelUp, setShowLevelUp] = useState<string | null>(null);
  const [prevLevel, setPrevLevel] = useState<string | null>(null);

  const load = async () => {
    if (!profile) return;
    const [txsR, achR, uaR, mR, umR, impR, rkR] = await Promise.all([
      supabase.from("xp_transactions").select("*").eq("user_id", profile.id).order("created_at", { ascending: false }).limit(30),
      supabase.from("achievements").select("*"),
      supabase.from("user_achievements").select("achievement_id, unlocked_at").eq("user_id", profile.id),
      supabase.from("missions").select("*").eq("active", true),
      supabase.from("user_missions").select("*").eq("user_id", profile.id),
      supabase.from("user_impact").select("*").eq("user_id", profile.id).maybeSingle(),
      supabase.rpc("get_monthly_ranking", { _limit: 20 }),
    ]);
    setTxs(txsR.data ?? []);
    setAchievements(achR.data ?? []);
    setUnlocked(new Set((uaR.data ?? []).map((u) => u.achievement_id)));
    setMissions(mR.data ?? []);
    const umMap: Record<string, any> = {};
    (umR.data ?? []).forEach((u) => { umMap[`${u.mission_id}:${u.period_key}`] = u; });
    setUserMissions(umMap);
    setImpact(impR.data);
    setRanking(rkR.data ?? []);
  };

  useEffect(() => { load(); }, [profile?.id]);

  // Detect level up (based on XP)
  useEffect(() => {
    if (!profile) return;
    const cur = levelFromPoints(profile.xp ?? 0).current.key;
    if (prevLevel && prevLevel !== cur) {
      const def = LEVELS.find((l) => l.key === cur)!;
      setShowLevelUp(def.name);
      setTimeout(() => setShowLevelUp(null), 3000);
    }
    setPrevLevel(cur);
  }, [profile?.xp]);

  // Run achievement check on load
  useEffect(() => {
    if (!profile) return;
    checkAchievements(profile.id).then((newly) => {
      if (newly.length) {
        toast.success(`${newly.length} nova(s) conquista(s) desbloqueada(s)!`);
        refreshProfile();
        load();
      }
    });
  }, [profile?.id]);

  if (!profile) return null;

  const { current, next, progress } = levelFromPoints(profile.xp ?? 0);
  const myRank = ranking.findIndex((r) => r.user_id === profile.id);
  const myDiv = myRank >= 0 ? divisionForRank(myRank + 1) : { name: null, color: "" };

  const claim = async (m: any) => {
    const pk = periodKey(m.period);
    const key = `${m.id}:${pk}`;
    const um = userMissions[key];
    if (!um || um.claimed || um.progress < m.target) return;
    await supabase.from("user_missions").update({ claimed: true }).eq("id", um.id);
    const { awardXP } = await import("@/lib/gamification");
    await awardXP(profile.id, m.reward_points, `Missão: ${m.name}`);
    toast.success(`+${m.reward_points} XP`);
    await refreshProfile();
    load();
  };

  return (
    <AppLayout title="Gamificação">
      <AnimatePresence>
        {showLevelUp && (
          <motion.div
            initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 pointer-events-none"
          >
            <Card className="p-8 border-0 shadow-elevated text-center gradient-card-eco text-primary-foreground">
              <Icon name="Sparkles" className="w-12 h-12 mx-auto mb-2" />
              <p className="text-sm opacity-80">Novo nível</p>
              <p className="text-3xl font-extrabold">{showLevelUp}</p>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Level card */}
      <Card className="gradient-card-eco border-0 p-6 text-primary-foreground mb-4">
        <div className="flex items-center gap-3 mb-3">
          <div className={`w-12 h-12 rounded-full ${current.color} flex items-center justify-center`}>
            <Icon name={current.icon} className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-xs opacity-80">Nível atual</p>
            <p className="text-2xl font-extrabold">{current.name}</p>
          </div>
          <div className="text-right">
            <p className="text-xs opacity-80">XP</p>
            <p className="text-xl font-extrabold">{profile.xp ?? 0}</p>
          </div>
        </div>
        <Progress value={progress} className="h-2 bg-white/20" />
        <p className="text-xs mt-2 opacity-90">
          {next ? `${next.min - (profile.xp ?? 0)} XP para ${next.name}` : "Nível máximo atingido"}
        </p>
      </Card>

      {/* Balances */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <Card className="p-4 border-0 shadow-soft">
          <div className="flex items-center gap-2 mb-1">
            <Icon name="Leaf" className="w-4 h-4 text-primary" />
            <p className="text-xs text-muted-foreground">Pontos G (moeda)</p>
          </div>
          <p className="text-2xl font-extrabold">{profile.eco_points}</p>
          <p className="text-[10px] text-muted-foreground mt-1">Troque por cupons e brindes</p>
        </Card>
        <Card className="p-4 border-0 shadow-soft">
          <div className="flex items-center gap-2 mb-1">
            <Icon name="Star" className="w-4 h-4 text-amber-500" />
            <p className="text-xs text-muted-foreground">XP (experiência)</p>
          </div>
          <p className="text-2xl font-extrabold">{profile.xp ?? 0}</p>
          <p className="text-[10px] text-muted-foreground mt-1">Evolua de nível e ranking</p>
        </Card>
      </div>

      <Tabs defaultValue="missions" className="w-full">
        <TabsList className="grid grid-cols-5 w-full">
          <TabsTrigger value="missions" aria-label="Missões"><Icon name="Target" className="w-4 h-4" /></TabsTrigger>
          <TabsTrigger value="achievements" aria-label="Conquistas"><Icon name="Trophy" className="w-4 h-4" /></TabsTrigger>
          <TabsTrigger value="impact" aria-label="Impacto ambiental"><Icon name="Globe2" className="w-4 h-4" /></TabsTrigger>
          <TabsTrigger value="ranking" aria-label="Ranking"><Icon name="Trophy" className="w-4 h-4" /></TabsTrigger>
          <TabsTrigger value="history" aria-label="Histórico"><Icon name="History" className="w-4 h-4" /></TabsTrigger>
        </TabsList>

        <TabsContent value="missions" className="space-y-3 mt-3">
          {missions.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">Nenhuma missão ativa.</p>}
          {missions.map((m) => {
            const pk = periodKey(m.period);
            const um = userMissions[`${m.id}:${pk}`];
            const prog = um?.progress ?? 0;
            const done = prog >= m.target;
            const claimed = um?.claimed;
            return (
              <Card key={m.id} className="p-4 border-0 shadow-soft">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <Icon name={m.icon} className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-bold text-sm">{m.name}</p>
                        <p className="text-xs text-muted-foreground">{m.description}</p>
                      </div>
                      <span className="text-xs font-semibold text-primary shrink-0 ml-2">+{m.reward_points} XP</span>
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <Progress value={(prog / m.target) * 100} className="h-1.5 flex-1" />
                      <span className="text-xs font-medium tabular-nums">{prog}/{m.target}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1 capitalize">
                      {m.period === "weekly" ? "Semanal" : "Mensal"}
                    </p>
                    {done && !claimed && (
                      <Button size="sm" className="w-full mt-2" onClick={() => claim(m)}>Resgatar recompensa</Button>
                    )}
                    {claimed && <p className="text-xs text-primary font-semibold mt-2">Recompensa recebida</p>}
                  </div>
                </div>
              </Card>
            );
          })}
        </TabsContent>

        <TabsContent value="achievements" className="mt-3">
          <div className="grid grid-cols-2 gap-3">
            {achievements.map((a) => {
              const ok = unlocked.has(a.id);
              return (
                <motion.div key={a.id} whileHover={{ scale: 1.02 }}>
                  <Card className={`p-4 border-0 shadow-soft text-center transition ${ok ? "" : "opacity-50 grayscale"}`}>
                    <div className={`w-12 h-12 mx-auto rounded-full flex items-center justify-center mb-2 ${ok ? "bg-primary/15" : "bg-muted"}`}>
                      <Icon name={a.icon} className={`w-6 h-6 ${ok ? "text-primary" : "text-muted-foreground"}`} />
                    </div>
                    <p className="font-bold text-xs">{a.name}</p>
                    <p className="text-[10px] text-muted-foreground mt-1">{a.description}</p>
                    {a.points > 0 && <p className="text-[10px] text-primary font-semibold mt-1">+{a.points} XP</p>}
                    {!ok && <p className="text-[10px] text-muted-foreground mt-1">Bloqueada</p>}
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="impact" className="mt-3 grid grid-cols-2 gap-3">
          <Card className="p-4 border-0 shadow-soft">
            <Icon name="Wind" className="w-6 h-6 text-primary mb-2" />
            <p className="text-xs text-muted-foreground">CO₂ economizado</p>
            <p className="text-xl font-extrabold">{((impact?.co2_saved_g ?? 0) / 1000).toFixed(2)} kg</p>
          </Card>
          <Card className="p-4 border-0 shadow-soft">
            <Icon name="Users" className="w-6 h-6 text-primary mb-2" />
            <p className="text-xs text-muted-foreground">Produtores apoiados</p>
            <p className="text-xl font-extrabold">{impact?.producers_supported ?? 0}</p>
          </Card>
          <Card className="p-4 border-0 shadow-soft">
            <Icon name="Leaf" className="w-6 h-6 text-primary mb-2" />
            <p className="text-xs text-muted-foreground">Itens orgânicos</p>
            <p className="text-xl font-extrabold">{impact?.organic_items ?? 0}</p>
          </Card>
          <Card className="p-4 border-0 shadow-soft">
            <Icon name="Package" className="w-6 h-6 text-primary mb-2" />
            <p className="text-xs text-muted-foreground">Compras realizadas</p>
            <p className="text-xl font-extrabold">{impact?.total_orders ?? 0}</p>
          </Card>
        </TabsContent>

        <TabsContent value="ranking" className="mt-3 space-y-2">
          <Card className="p-4 border-0 shadow-soft bg-primary/5">
            <p className="text-xs text-muted-foreground">Sua posição neste mês</p>
            <div className="flex items-center justify-between mt-1">
              <p className="text-2xl font-extrabold">{myRank >= 0 ? `#${myRank + 1}` : "—"}</p>
              {myDiv.name && (
                <div className="flex items-center gap-1">
                  <Icon name="Medal" className={`w-6 h-6 ${myDiv.color}`} />
                  <span className={`font-bold ${myDiv.color}`}>{myDiv.name}</span>
                </div>
              )}
            </div>
          </Card>
          {ranking.map((r, i) => {
            const d = divisionForRank(i + 1);
            const mine = r.user_id === profile.id;
            return (
              <Card key={r.user_id} className={`p-3 border-0 shadow-soft flex items-center gap-3 ${mine ? "ring-2 ring-primary" : ""}`}>
                <div className="w-8 text-center font-bold text-sm">
                  {d.name ? <Icon name="Medal" className={`w-5 h-5 mx-auto ${d.color}`} /> : `#${i + 1}`}
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-sm">{r.name ?? "Cliente"}</p>
                  {d.name && <p className={`text-[10px] font-semibold ${d.color}`}>{d.name}</p>}
                </div>
                <p className="font-bold text-primary text-sm">{r.total_points} XP</p>
              </Card>
            );
          })}
          {ranking.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">Ranking vazio neste mês.</p>}
        </TabsContent>

        <TabsContent value="history" className="mt-3 space-y-2">
          {txs.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">Sem movimentações.</p>}
          {txs.map((t) => (
            <Card key={t.id} className="p-3 border-0 shadow-soft flex justify-between items-center">
              <div>
                <p className="text-sm font-semibold">{t.reason}</p>
                <p className="text-[10px] text-muted-foreground">{new Date(t.created_at).toLocaleString()}</p>
              </div>
              <span className={`font-bold text-sm ${t.amount > 0 ? "text-primary" : "text-destructive"}`}>
                {t.amount > 0 ? "+" : ""}{t.amount}
              </span>
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </AppLayout>
  );
}
