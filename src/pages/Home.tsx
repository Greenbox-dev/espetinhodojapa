import { useEffect, useState } from "react";
import { Link, useNavigate } from "@/lib/rr-compat";
import { ArrowRight, ChefHat, ClipboardList, Flame, ListOrdered, PackageCheck, Plus, ShoppingBasket, User } from "lucide-react";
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
    return <div className="min-h-screen grid place-items-center"><Flame className="w-10 h-10 text-primary animate-pulse" /></div>;
  }
  if (!profile) return null;

  const isOwner = profile.user_type === "produtor";

  return (
    <AppLayout>
      <div className="space-y-5">
        <section className="gradient-hero rounded-3xl p-6 text-primary-foreground shadow-elevated overflow-hidden relative">
          <Flame className="absolute -right-8 -bottom-10 w-44 h-44 opacity-10" aria-hidden="true" />
          <div className="relative">
            <p className="text-sm font-medium opacity-80">Olá, {profile.name.split(" ")[0]}!</p>
            <h1 className="text-3xl font-black mt-2 leading-tight">{isOwner ? "A brasa está acesa." : "Bateu aquela vontade?"}</h1>
            <p className="mt-2 text-sm opacity-80 max-w-64">
              {isOwner ? "Acompanhe os pedidos e mantenha a fila andando." : "Escolha seus espetinhos e acompanhe tudo pela fila."}
            </p>
            <Link to={isOwner ? "/orders" : "/marketplace"}>
              <Button variant="secondary" className="mt-5 h-11 px-5 font-bold">
                {isOwner ? "Abrir fila de pedidos" : "Fazer meu pedido"}<ArrowRight aria-hidden="true" />
              </Button>
            </Link>
          </div>
        </section>

        <div className="grid grid-cols-2 gap-3">
          <Card className="p-4 border-0 shadow-soft">
            <ListOrdered className="w-6 h-6 text-primary mb-3" aria-hidden="true" />
            <p className="text-3xl font-black">{isOwner ? waitingOrders : activeOrders}</p>
            <p className="text-xs text-muted-foreground mt-1">{isOwner ? "aguardando na fila" : "pedidos em andamento"}</p>
          </Card>
          <Card className="p-4 border-0 shadow-soft">
            {isOwner ? <ShoppingBasket className="w-6 h-6 text-primary mb-3" /> : <PackageCheck className="w-6 h-6 text-primary mb-3" />}
            <p className="text-3xl font-black">{isOwner ? menuItems : activeOrders > 0 ? "✓" : "—"}</p>
            <p className="text-xs text-muted-foreground mt-1">{isOwner ? "itens no cardápio" : activeOrders > 0 ? "acompanhe por aqui" : "nenhum pedido agora"}</p>
          </Card>
        </div>

        <section className="space-y-3">
          <h2 className="text-lg font-black">O que você quer fazer?</h2>
          {isOwner ? (
            <>
              <HomeLink to="/orders" icon={ChefHat} title="Fila de pedidos" description="Iniciar preparo e avisar quando estiver pronto" />
              <HomeLink to="/catalog" icon={Plus} title="Gerenciar cardápio" description="Adicionar espetinhos, preços e estoque" />
            </>
          ) : (
            <>
              <HomeLink to="/marketplace" icon={ShoppingBasket} title="Ver cardápio" description="Espetinhos, acompanhamentos e bebidas" />
              <HomeLink to="/orders" icon={ClipboardList} title="Acompanhar meu pedido" description="Veja sua posição na fila e o preparo" />
            </>
          )}
        </section>

        <Link to="/account" className="flex items-center justify-center gap-2 py-2 text-sm font-semibold text-muted-foreground">
          <User className="w-4 h-4" /> Minha conta
        </Link>
      </div>
    </AppLayout>
  );
}

function HomeLink({ to, icon: Icon, title, description }: { to: string; icon: typeof ChefHat; title: string; description: string }) {
  return (
    <Link to={to}>
      <Card className="p-4 border-0 shadow-soft flex items-center gap-4 hover:shadow-elevated transition-shadow">
        <span className="w-12 h-12 rounded-2xl bg-secondary text-secondary-foreground grid place-items-center shrink-0"><Icon className="w-6 h-6" /></span>
        <span className="flex-1"><strong className="block text-sm">{title}</strong><span className="block text-xs text-muted-foreground mt-1">{description}</span></span>
        <ArrowRight className="w-4 h-4 text-muted-foreground" />
      </Card>
    </Link>
  );
}
