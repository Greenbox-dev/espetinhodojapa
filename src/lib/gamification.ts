import { supabase } from "@/integrations/supabase/client";

export type LevelKey = "semente" | "broto" | "arvore" | "floresta" | "guardiao";

export interface LevelDef {
  key: LevelKey;
  name: string;
  min: number;
  next: number | null;
  icon: string; // lucide icon name
  color: string; // tailwind class
}

export const LEVELS: LevelDef[] = [
  { key: "semente",  name: "Semente",        min: 0,    next: 100,  icon: "Sprout",       color: "bg-emerald-500" },
  { key: "broto",    name: "Broto",          min: 100,  next: 400,  icon: "Leaf",         color: "bg-lime-500" },
  { key: "arvore",   name: "Árvore",         min: 400,  next: 1200, icon: "TreeDeciduous", color: "bg-green-600" },
  { key: "floresta", name: "Floresta",       min: 1200, next: 3000, icon: "TreePine",     color: "bg-emerald-700" },
  { key: "guardiao", name: "Guardião Verde", min: 3000, next: null, icon: "Shield",       color: "bg-teal-700" },
];

export function levelFromPoints(points: number): { current: LevelDef; next: LevelDef | null; progress: number } {
  const total = Math.max(0, points);
  const idx = LEVELS.findIndex((l, i) => total >= l.min && (LEVELS[i + 1]?.min ?? Infinity) > total);
  const current = LEVELS[idx] ?? LEVELS[0];
  const next = LEVELS[idx + 1] ?? null;
  const progress = next ? Math.min(100, ((total - current.min) / (next.min - current.min)) * 100) : 100;
  return { current, next, progress };
}

export function periodKey(period: "weekly" | "monthly", date = new Date()): string {
  if (period === "monthly") return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
  // ISO week
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

// CO2 saving heuristic: local/organic buys ~ 400g CO2 per BRL, non-organic ~150g
export function estimateCO2(itemsTotal: number, organic = false): number {
  return Math.round(itemsTotal * (organic ? 400 : 150));
}

export async function awardPoints(userId: string, amount: number, reason: string, meta: Record<string, unknown> = {}) {
  if (!userId || !amount) return;
  await supabase.from("point_transactions").insert({ user_id: userId, amount, reason, meta: meta as any });
  const { data: prof } = await supabase.from("profiles").select("eco_points").eq("id", userId).maybeSingle();
  const current = (prof?.eco_points ?? 0) as number;
  await supabase.from("profiles").update({ eco_points: Math.max(0, current + amount) }).eq("id", userId);

}

export async function awardXP(userId: string, amount: number, reason: string, meta: Record<string, unknown> = {}) {
  if (!userId || !amount) return;
  await supabase.from("xp_transactions").insert({ user_id: userId, amount, reason, meta: meta as any });
  const { data: prof } = await supabase.from("profiles").select("xp").eq("id", userId).maybeSingle();
  const current = (prof?.xp ?? 0) as number;
  await supabase.from("profiles").update({ xp: Math.max(0, current + amount) }).eq("id", userId);

}

export async function bumpImpact(userId: string, delta: { co2_saved_g?: number; organic_items?: number; producers_supported?: number; total_orders?: number }) {
  const { data } = await supabase.from("user_impact").select("*").eq("user_id", userId).maybeSingle();
  if (!data) {
    await supabase.from("user_impact").insert({
      user_id: userId,
      co2_saved_g: delta.co2_saved_g ?? 0,
      organic_items: delta.organic_items ?? 0,
      producers_supported: delta.producers_supported ?? 0,
      total_orders: delta.total_orders ?? 0,
    });
    return;
  }
  await supabase.from("user_impact").update({
    co2_saved_g: (data.co2_saved_g ?? 0) + (delta.co2_saved_g ?? 0),
    organic_items: (data.organic_items ?? 0) + (delta.organic_items ?? 0),
    producers_supported: (data.producers_supported ?? 0) + (delta.producers_supported ?? 0),
    total_orders: (data.total_orders ?? 0) + (delta.total_orders ?? 0),
    updated_at: new Date().toISOString(),
  }).eq("user_id", userId);
}

export async function progressMissions(userId: string, criteriaType: string, delta = 1) {
  const { data: missions } = await supabase.from("missions").select("*").eq("active", true);
  if (!missions) return;
  for (const m of missions) {
    if ((m.criteria as any)?.type !== criteriaType) continue;
    const pk = periodKey(m.period as "weekly" | "monthly");
    const { data: um } = await supabase
      .from("user_missions")
      .select("*")
      .eq("user_id", userId)
      .eq("mission_id", m.id)
      .eq("period_key", pk)
      .maybeSingle();

    if (!um) {
      await supabase.from("user_missions").insert({
        user_id: userId, mission_id: m.id, period_key: pk, progress: Math.min(delta, m.target),
      });
    } else if (!um.claimed && um.progress < m.target) {
      await supabase.from("user_missions").update({
        progress: Math.min(m.target, um.progress + delta),
        updated_at: new Date().toISOString(),
      }).eq("id", um.id);
    }
  }
}

export async function checkAchievements(userId: string) {
  const [{ data: prof }, { data: impact }, { data: orders }, { data: unlocked }] = await Promise.all([
    supabase.from("profiles").select("xp").eq("id", userId).maybeSingle(),
    supabase.from("user_impact").select("*").eq("user_id", userId).maybeSingle(),
    supabase.from("orders").select("id").eq("client_id", userId),
    supabase.from("user_achievements").select("achievement_id").eq("user_id", userId),
  ]);
  const { data: all } = await supabase.from("achievements").select("*");
  if (!all) return [];
  const have = new Set((unlocked ?? []).map((u) => u.achievement_id));
  const level = levelFromPoints((prof as any)?.xp ?? 0).current.key;
  const stats = {
    orders_count: (orders ?? []).length,
    organic_items: impact?.organic_items ?? 0,
    producers: impact?.producers_supported ?? 0,
    co2_g: impact?.co2_saved_g ?? 0,
    level,
  };
  const newly: any[] = [];
  for (const a of all) {
    if (have.has(a.id)) continue;
    const c: any = a.criteria;
    let ok = false;
    if (c.type === "level") ok = stats.level === c.value;
    else if (c.type === "orders_count") ok = stats.orders_count >= c.value;
    else if (c.type === "organic_items") ok = stats.organic_items >= c.value;
    else if (c.type === "producers") ok = stats.producers >= c.value;
    else if (c.type === "co2_g") ok = stats.co2_g >= c.value;
    if (ok) {
      await supabase.from("user_achievements").insert({ user_id: userId, achievement_id: a.id });
      if (a.points > 0) await awardXP(userId, a.points, `Conquista: ${a.name}`);
      newly.push(a);
    }
  }
  return newly;
}


export function divisionForRank(rank: number): { name: "Ouro" | "Prata" | "Bronze" | null; color: string } {
  if (rank === 1) return { name: "Ouro", color: "text-amber-500" };
  if (rank === 2) return { name: "Prata", color: "text-slate-400" };
  if (rank === 3) return { name: "Bronze", color: "text-orange-600" };
  return { name: null, color: "" };
}
