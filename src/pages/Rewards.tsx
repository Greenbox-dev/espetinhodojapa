import AppLayout from "@/components/AppLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { getCurrentSeason, SEASON_LABEL, LOJA_G_EMAILS } from "@/lib/seasonal";
import { useI18n } from "@/lib/i18n";
import { useEffect, useMemo, useState } from "react";
import { Leaf, Gift, Ticket, ShoppingBag, Sprout, Heart, LayoutGrid, Lock, Flame, Star, HelpCircle, Apple, Infinity } from "lucide-react";


type RewardItem = {
  cost: number;
  name: string;
  icon: string;
  type: "product" | "discount";
  photo_url: string | null;
  tag: string;
  seasonal?: boolean;
  isBrinde?: boolean;
  ecoCategory?: string | null;
  expiresAt?: string | null;
  value?: number;
  desc?: string;
};

const CATEGORIES = [
  { id: "todos", label: "Todos", icon: LayoutGrid },
  { id: "cupons", label: "Cupons", icon: Ticket },
  { id: "produtos", label: "Produtos", icon: ShoppingBag },
  { id: "brindes", label: "Brindes", icon: Gift },
  { id: "jardinagem", label: "Jardinagem", icon: Sprout },
  { id: "doacoes", label: "Doações", icon: Heart },
];

function rarityFor(cost: number) {
  if (cost >= 500) return { label: "Épico", cls: "bg-emerald-600 text-white" };
  if (cost >= 200) return { label: "Raro", cls: "bg-violet-500 text-white" };
  if (cost >= 100) return { label: "Incomum", cls: "bg-amber-500 text-white" };
  return { label: "Comum", cls: "bg-emerald-500/90 text-white" };
}

export default function Rewards() {
  const { profile } = useAuth();
  const { t } = useI18n();
  const [ecoProducts, setEcoProducts] = useState<any[]>([]);
  const [redeemedNames, setRedeemedNames] = useState<Set<string>>(new Set());
  const [activeCat, setActiveCat] = useState<string>("todos");
  const [savings, setSavings] = useState<number>(0);

  useEffect(() => {
    (async () => {
      const { data: ecoOwner } = await supabase.rpc("eco_store_owner_id");
      const ecoIds = ecoOwner ? [ecoOwner as string] : [];
      if (!ecoIds.length) return;
      const { data } = await supabase.from("products").select("*").in("producer_id", ecoIds).order("created_at", { ascending: false });
      const now = Date.now();
      const visible = (data ?? []).filter((p: any) => {
        if (p.category === "Sazonal" && p.expires_at && new Date(p.expires_at).getTime() < now) return false;
        return true;
      });
      setEcoProducts(visible);
    })();
  }, []);

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const { data } = await supabase.from("orders").select("items,total").eq("client_id", profile.id).eq("is_reward", true);
      const names = new Set<string>();
      let saved = 0;
      (data ?? []).forEach((o: any) => {
        (o.items ?? []).forEach((it: any) => {
          if (it?.name) names.add(it.name);
          if (typeof it?.price === "number") saved += Number(it.price) || 0;
        });
      });
      setRedeemedNames(names);
      setSavings(saved);
    })();
  }, [profile?.id]);

  const rewards: RewardItem[] = useMemo(() => {
    return ecoProducts
      .filter((p) => !(p.category === "Exclusivo" && redeemedNames.has(p.name)))
      .map((p) => ({
        cost: Math.max(1, Math.round(Number(p.price) || 0)),
        name: p.name,
        icon: "",
        type: "product" as const,
        photo_url: p.image_url as string | null,
        isBrinde: true,
        ecoCategory: p.category as string | null,
        expiresAt: p.expires_at as string | null,
        tag: (p.eco_tag as string | null) ?? (p.category === "Exclusivo" ? "brindes" : "produtos"),
        desc: p.description ?? undefined,
      }));
  }, [ecoProducts, redeemedNames]);


  if (!profile) return null;

  const season = getCurrentSeason();
  const balance = profile.eco_points;

  const filtered = activeCat === "todos" ? rewards : rewards.filter((r) => r.tag === activeCat);
  const affordable = [...rewards].filter((r) => r.cost <= balance).sort((a, b) => b.cost - a.cost);
  const featured = (affordable.length ? affordable : [...rewards].sort((a, b) => a.cost - b.cost)).slice(0, 6);
  const popular = [...rewards].sort((a, b) => a.cost - b.cost).slice(0, 6);

  const nextReward = [...rewards].filter((r) => r.cost > balance).sort((a, b) => a.cost - b.cost)[0];
  const nextTarget = nextReward?.cost ?? balance;
  const prevAnchor = nextReward ? Math.max(0, Math.floor(nextTarget * 0.5)) : 0;
  const pct = nextReward ? Math.min(100, Math.max(4, ((balance - prevAnchor) / (nextTarget - prevAnchor)) * 100)) : 100;
  const missing = nextReward ? nextTarget - balance : 0;

  const redeem = () => {
    toast.error("O resgate de recompensas ainda não está disponível.");
  };

  const RewardCard = ({ r, compact = false }: { r: RewardItem; compact?: boolean }) => {
    const rarity = rarityFor(r.cost);
    const locked = balance < r.cost;
    return (
      <Card className="relative p-3 border border-emerald-100 bg-card rounded-2xl shadow-sm hover:shadow-md transition text-center overflow-hidden">
        <div className="absolute top-2 left-2 z-10">
          {r.isBrinde && r.ecoCategory === "Exclusivo" ? (
             <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-400 text-amber-950 inline-flex items-center gap-1"><Star className="w-2.5 h-2.5" aria-hidden="true" />Exclusivo</span>
          ) : locked ? (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-muted text-muted-foreground inline-flex items-center gap-1"><Lock className="w-2.5 h-2.5" />Bloqueado</span>
          ) : (
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${rarity.cls}`}>{rarity.label}</span>
          )}
        </div>
        <div className={`${compact ? "h-20" : "h-28"} flex items-center justify-center rounded-xl bg-emerald-50/60 mb-2 mt-4`}>
          {r.photo_url ? (
            <img src={r.photo_url} alt={r.name} className="max-h-full max-w-full object-contain" />
          ) : (
            <Gift className={compact ? "w-10 h-10 text-primary" : "w-12 h-12 text-primary"} />
          )}
        </div>
        <h3 className="font-bold text-sm text-foreground line-clamp-1">{r.name}</h3>
        {r.ecoCategory === "Vitalício" && <p className="text-[10px] text-muted-foreground inline-flex items-center gap-1"><Infinity className="w-3 h-3" aria-hidden="true" />Vitalício</p>}
        {r.desc && <p className="text-[11px] text-muted-foreground line-clamp-1">{r.desc}</p>}
        {r.expiresAt && <p className="text-[10px] text-muted-foreground mt-0.5">até {new Date(r.expiresAt).toLocaleDateString()}</p>}
        <div className="mt-2 rounded-full bg-emerald-50 py-1.5 flex items-center justify-center gap-1.5">
          <span className="w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center">
            <Leaf className="w-2.5 h-2.5 text-white" />
          </span>
          <span className="font-extrabold text-emerald-800 text-sm">{r.cost}</span>
        </div>
        {!compact && (
          locked ? (
            <p className="text-[11px] text-rose-500 font-semibold mt-2">Faltam {r.cost - balance} pts</p>
          ) : (
            <Button size="sm" className="w-full mt-2 h-8 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg" onClick={() => redeem()}>
              {t.rewards.redeem}
            </Button>
          )
        )}
      </Card>
    );
  };

  return (
    <AppLayout title="Loja G">
      {/* Hero */}
      <Card className="relative overflow-hidden border-0 rounded-3xl mb-4 p-6 text-white shadow-lg"
        style={{ background: "linear-gradient(135deg, #14532d 0%, #166534 50%, #15803d 100%)" }}>
        <div className="relative z-10 max-w-[65%]">
          <h1 className="text-2xl font-extrabold leading-tight">
            Troque seus Pontos G por <span className="text-lime-300">recompensas incríveis!</span>
          </h1>
          <p className="text-sm text-emerald-50/90 mt-2">Descontos, produtos sustentáveis, brindes exclusivos e muito mais.</p>
          <button className="mt-4 inline-flex items-center gap-2 bg-emerald-950/60 hover:bg-emerald-950/80 text-white text-xs font-bold px-3 py-2 rounded-full">
            Como ganhar Pontos G? <HelpCircle className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="absolute right-2 bottom-0 top-0 flex items-center justify-center opacity-90">
          <div className="relative w-32 h-32">
            <div className="absolute inset-0 rounded-full bg-lime-400/20 blur-2xl" />
            <div className="relative w-full h-full rounded-3xl bg-lime-500/90 flex items-center justify-center shadow-xl">
              <ShoppingBag className="w-16 h-16 text-white" strokeWidth={1.5} />
            </div>
            <div className="absolute -bottom-2 -left-2 w-10 h-10 rounded-full bg-amber-400 flex items-center justify-center shadow-lg">
              <Leaf className="w-5 h-5 text-emerald-800" />
            </div>
          </div>
        </div>
      </Card>

      {/* Balance + progress */}
      <Card className="border border-emerald-100 rounded-2xl p-4 mb-4 shadow-sm">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[1fr_1.4fr_auto] items-center gap-4">
          <div className="min-w-0">
            <p className="text-xs font-bold text-emerald-700">Seus Pontos G</p>
            <div className="flex items-center gap-2 mt-1">
              <span className="w-9 h-9 rounded-full bg-emerald-500 flex items-center justify-center shadow">
                <Leaf className="w-5 h-5 text-white" />
              </span>
              <span className="text-3xl font-extrabold text-emerald-900 truncate">{balance.toLocaleString("pt-BR")}</span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">Saldo de recompensas</p>
          </div>
          <div className="hidden sm:block min-w-0 border-l border-emerald-100 pl-4">
            {nextReward ? (
              <>
                <p className="text-sm font-bold text-foreground">Próxima recompensa</p>
                <p className="text-xs text-muted-foreground">Faltam <span className="text-emerald-700 font-bold">{missing}</span> pontos</p>
                <div className="mt-2 h-3 rounded-full bg-emerald-100 overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600" style={{ width: `${pct}%` }} />
                </div>
                <p className="text-[10px] text-muted-foreground mt-1 text-right">{balance} / {nextTarget}</p>
              </>
            ) : (
              <p className="text-sm text-emerald-700 font-bold">Você pode resgatar todas as recompensas!</p>
            )}
          </div>
          <div className="w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center shrink-0">
            <Gift className="w-6 h-6 text-emerald-600" />
          </div>
        </div>
        {/* mobile progress */}
        {nextReward && (
          <div className="sm:hidden mt-3">
            <p className="text-xs text-muted-foreground">Próxima: faltam <span className="text-emerald-700 font-bold">{missing}</span> pts</p>
            <div className="mt-1 h-2 rounded-full bg-emerald-100 overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600" style={{ width: `${pct}%` }} />
            </div>
          </div>
        )}
      </Card>

      {/* Category chips */}
      <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1 mb-3 no-scrollbar">
        {CATEGORIES.map((c) => {
          const Icon = c.icon;
          const active = activeCat === c.id;
          return (
            <button
              key={c.id}
              onClick={() => setActiveCat(c.id)}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold border transition ${
                active ? "bg-emerald-800 text-white border-emerald-800 shadow" : "bg-card text-foreground border-emerald-100 hover:bg-emerald-50"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {c.label}
            </button>
          );
        })}
      </div>

      {profile.active_coupon && (
        <div className="mb-3 text-xs bg-amber-50 border border-amber-200 text-amber-800 rounded-lg px-3 py-2 font-semibold">
          {t.rewards.activeCoupon}: {Math.round(profile.active_coupon * 100)}% OFF
        </div>
      )}

      {rewards.length === 0 ? (
        <Card className="p-6 text-center text-sm text-muted-foreground border-emerald-100 rounded-2xl mb-4">
          Nenhuma recompensa disponível no momento.
        </Card>
      ) : activeCat === "todos" ? (
        <>
          {/* Featured */}
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-extrabold text-sm text-foreground flex items-center gap-1.5">
              <Star className="w-4 h-4 text-amber-500 fill-amber-500" /> Destaques para você
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-3 mb-5">
            {featured.map((r, i) => <RewardCard key={`f-${i}-${r.name}`} r={r} />)}
          </div>

          {/* Popular */}
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-extrabold text-sm text-foreground flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-orange-500" /> Mais resgatados
            </h2>
            <span className="text-[11px] text-muted-foreground inline-flex items-center gap-1"><Apple className="w-3.5 h-3.5" aria-hidden="true" />{t.rewards.seasonal} · {SEASON_LABEL[season]}</span>
          </div>
          <div className="grid grid-cols-2 gap-3 mb-4">
            {popular.map((r, i) => <RewardCard key={`p-${i}-${r.name}`} r={r} compact />)}
          </div>
        </>
      ) : (
        <div className="grid grid-cols-2 gap-3 mb-4">
          {filtered.map((r, i) => <RewardCard key={`c-${i}-${r.name}`} r={r} />)}
          {filtered.length === 0 && (
            <Card className="col-span-2 p-6 text-center text-sm text-muted-foreground border-emerald-100">
              Nenhuma recompensa nesta categoria.
            </Card>
          )}
        </div>
      )}

      {/* Savings footer */}
      <Card className="border border-emerald-100 bg-emerald-50/70 rounded-2xl p-4 flex items-center gap-3">
        <span className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center shrink-0">
          <Leaf className="w-5 h-5 text-white" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-extrabold text-emerald-900">Você já economizou {savings.toLocaleString("pt-BR")} pts</p>
          <p className="text-[11px] text-emerald-800/80">usando seus Pontos G. Continue assim!</p>
        </div>
      </Card>
    </AppLayout>
  );
}
