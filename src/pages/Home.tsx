import { useEffect, useState } from "react";
import { Link, useNavigate } from "@/lib/rr-compat";
import { ArrowRight, ChefHat, ClipboardList, Flame, ListOrdered, PackageCheck, Plus, ShoppingBasket, ShoppingCart, User } from "lucide-react";
import CounterOrderCard from "@/components/CounterOrderCard";
import InstallAppCard from "@/components/InstallAppCard";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { getQueueStage } from "@/lib/order-queue";

export default function Home() {
  const { user, profile, loading } = useAuth();
  const navigate = useNavigate();
  const [activeOrders, setActiveOrders] = useState(0);
  const [waitingOrders, setWaitingOrders] = useState(0);
  const [menuItems, setMenuItems] = useState(0);

  useEffect(() => {
    if (!loading && !user) navigate("/auth");
  }, [loading, user, navigate]);

  useEffect(() => {
    if (!profile) return;
    void (async () => {
      const query = supabase.from("orders").select("id, status, queue_started_at").neq("status", "entregue");
      if (profile.user_type === "cliente") query.eq("client_id", profile.id);
      const { data: orders } = await query;
      setActiveOrders(orders?.length ?? 0);
      setWaitingOrders((orders ?? []).filter((order) => getQueueStage(order) === "na_fila").length);
      if (profile.user_type === "produtor") {
        const { count } = await supabase.from("products").select("id", { count: "exact", head: true }).eq("producer_id", profile.id);
        setMenuItems(count ?? 0);
      }
    })();
  }, [profile]);

  if (loading && !profile) {
    return <div className="min-h-screen grid place-items-center"><Flame className="w-10 h-10 text-primary" /></div>;
  }
  if (!profile) return null;

  const isOwner = profile.user_type === "produtor";

  const shortcuts = isOwner
    ? [
        { to: "/orders", icon: ChefHat, label: "Fila de pedidos" },
        { to: "/catalog", icon: Plus, label: "Cardápio" },
        { to: "/account", icon: User, label: "Minha conta" },
      ]
    : [
        { to: "/marketplace", icon: ShoppingBasket, label: "Cardápio" },
        { to: "/orders", icon: ClipboardList, label: "Meus pedidos" },
        { to: "/cart", icon: ShoppingCart, label: "Carrinho" },
        { to: "/account", icon: User, label: "Minha conta" },
      ];

  return (
    <AppLayout>
      <div className="space-y-6">
        <section aria-label="Acesso rápido" className={`grid gap-2 sm:gap-4 ${isOwner ? "grid-cols-3" : "grid-cols-4"}`}>
          {shortcuts.map(({ to, icon: Icon, label }) => (
            <Link key={to} to={to} className="flex min-w-0 flex-col items-center gap-2 rounded-xl border bg-card px-1 py-3 text-center transition-colors hover:border-primary/40 hover:bg-accent/40 sm:py-4">
              <span className="grid size-10 place-items-center rounded-lg bg-accent text-primary">
                <Icon size={20} strokeWidth={1.7} aria-hidden="true" />
              </span>
              <span className="text-xs font-semibold sm:text-sm">{label}</span>
            </Link>
          ))}
        </section>

        <section className="rounded-2xl bg-primary px-5 py-5 text-primary-foreground sm:flex sm:items-center sm:justify-between sm:gap-6 sm:px-7">
          <div>
            <h1 className="text-3xl font-semibold leading-tight sm:text-4xl">{isOwner ? "Fila da barraquinha" : "Espetinhos para retirada"}</h1>
            <p className="mt-1 text-sm text-primary-foreground/90">
              {isOwner ? "Acompanhe os pedidos em ordem de chegada" : "Peça pelo site e retire na barraquinha"}
            </p>
          </div>
          <Button asChild className="mt-4 h-10 rounded-full bg-primary-foreground px-4 font-semibold text-primary hover:bg-primary-foreground/90 sm:mt-0">
            <Link to={isOwner ? "/orders" : "/marketplace"}>
              {isOwner ? "Abrir fila de pedidos" : "Ver cardápio"}<ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </section>

        {isOwner && <CounterOrderCard producerId={profile.id} />}
        <InstallAppCard />

        <section aria-labelledby="activity-heading">
          <h2 id="activity-heading" className="mb-3 text-xl font-semibold">{isOwner ? "Movimento da barraquinha" : "Seus pedidos"}</h2>
          <Card className="divide-y">
            <div className="flex items-center gap-3 px-4 py-3">
              <ListOrdered size={19} className="shrink-0 text-primary" aria-hidden="true" />
              <p className="flex-1 text-sm">{isOwner ? "Aguardando na fila" : "Em andamento"}</p>
              <p className="text-lg font-semibold">{isOwner ? waitingOrders : activeOrders}</p>
            </div>
            <div className="flex items-center gap-3 px-4 py-3">
              {isOwner ? <ShoppingBasket size={19} className="shrink-0 text-primary" aria-hidden="true" /> : <PackageCheck size={19} className="shrink-0 text-primary" aria-hidden="true" />}
              <p className="flex-1 text-sm">{isOwner ? "Itens no cardápio" : activeOrders > 0 ? "Acompanhe o preparo em Meus pedidos" : "Nenhum pedido em preparo agora"}</p>
              {isOwner && <p className="text-lg font-semibold">{menuItems}</p>}
            </div>
          </Card>
        </section>
      </div>
    </AppLayout>
  );
}
