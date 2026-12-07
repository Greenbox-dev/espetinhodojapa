import { useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { ORDER_STATUS_ICONS } from "@/lib/ui-icons";

type Status = "preparando" | "pronto" | "a_caminho" | "chegou" | "entregue";

export default function Delivery() {
  const { profile } = useAuth();
  const { t } = useI18n();
  const [tab, setTab] = useState<"pendente" | "entregue">("pendente");
  const [orders, setOrders] = useState<any[]>([]);

  const load = async () => {
    const { data } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
    setOrders(data ?? []);
  };

  useEffect(() => {
    load();
    const ch = supabase
      .channel("delivery-orders")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => load())
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, []);

  const update = async (o: any, status: Status) => {
    if (!profile) return;
    const updates: any = { status };
    const now = new Date().toISOString();
    if (status === "a_caminho") {
      updates.delivery_id = profile.id;
      updates.on_way_at = now;
    }
    if (status === "chegou") updates.arrived_at = now;
    if (status === "entregue") updates.delivered_at = now;
    await supabase.from("orders").update(updates).eq("id", o.id);

    toast.success(t.delivery.statusUpdated);
    load();
  };

  const scope = profile?.delivery_scope === "atacado" ? "atacado" : "varejo";

  const visible = orders.filter((o) => {
    const isWholesale = o.buyer_type === "restaurante";
    if (scope === "atacado" ? !isWholesale : isWholesale) return false;
    if (o.status === "preparando") return false;
    if (o.status === "pronto") return true;
    return o.delivery_id === profile?.id;
  });

  const list = visible.filter((o) => (tab === "entregue" ? o.status === "entregue" : o.status !== "entregue"));

  return (
    <AppLayout title={t.delivery.title}>
      <p className="mb-3 text-xs font-semibold text-muted-foreground">
        {scope === "atacado" ? t.delivery.scopeBadgeWholesale : t.delivery.scopeBadgeRetail}
      </p>
      <div className="flex gap-2 mb-4">
        <Button variant={tab === "pendente" ? "default" : "outline"} className="flex-1" onClick={() => setTab("pendente")}>
          {t.delivery.inProgress}
        </Button>
        <Button variant={tab === "entregue" ? "default" : "outline"} className="flex-1" onClick={() => setTab("entregue")}>
          {t.delivery.delivered}
        </Button>
      </div>

      {list.length === 0 ? (
        <Card className="p-8 text-center text-muted-foreground border-0 shadow-soft">{t.delivery.empty}</Card>
      ) : (
        <div className="space-y-3">
          {list.map((o) => {
            const StatusIcon = ORDER_STATUS_ICONS[o.status as Status] ?? MapPin;
            return (
            <Card key={o.id} className="p-4 border-0 shadow-soft">
              <div className="flex justify-between items-start">
                <p className="text-xs text-muted-foreground">#{o.id.slice(0, 8)}</p>
                <span className="text-xs font-semibold inline-flex items-center gap-1"><StatusIcon className="w-3.5 h-3.5" aria-hidden="true" />{t.delivery.statuses[o.status as Status]}</span>
              </div>
              <p className="font-bold mt-1">{t.common.currency} {Number(o.total).toFixed(2)} · {o.method}</p>
              <p className="text-sm mt-2 flex items-center gap-1"><MapPin className="w-4 h-4 text-primary shrink-0" /> {o.address}</p>
              <div className="mt-3 flex flex-wrap gap-1">
                {(o.items as any[]).map((it, i) => (
                  <span key={i} className="text-xs bg-secondary px-2 py-1 rounded-md">
                    {it.name} ×{it.qty}
                  </span>
                ))}
              </div>
              {o.status === "pronto" && (
                <Button size="sm" className="w-full mt-3" onClick={() => update(o, "a_caminho")}>
                  {t.delivery.accept}
                </Button>
              )}
              {o.status === "a_caminho" && (
                <Button size="sm" className="w-full mt-3" onClick={() => update(o, "chegou")}>
                  {t.delivery.arrived}
                </Button>
              )}
              {o.status === "chegou" && (
                <p className="text-xs text-warning font-semibold mt-3 text-center">
                  {t.delivery.waitingClient}
                </p>
              )}
              {o.status === "entregue" && (
                <p className="text-xs text-success font-semibold mt-3">{t.delivery.deliveredLabel}</p>
              )}
            </Card>
          ); })}
        </div>
      )}
    </AppLayout>
  );
}
