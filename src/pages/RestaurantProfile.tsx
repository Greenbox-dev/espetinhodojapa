import { useEffect, useState } from "react";
import AppLayout from "@/components/AppLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

const EMPTY = { trade_name: "", cnpj: "", phone: "", address: "", city: "", state: "" };

export default function RestaurantProfile() {
  const { profile } = useAuth();
  const { t } = useI18n();
  const [form, setForm] = useState(EMPTY);
  const [existing, setExisting] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const { data } = await supabase
        .from("restaurant_profiles")
        .select("*")
        .eq("restaurant_id", profile.id)
        .maybeSingle();
      if (data) {
        setExisting(data.id);
        setForm({
          trade_name: data.trade_name ?? "",
          cnpj: data.cnpj ?? "",
          phone: data.phone ?? "",
          address: data.address ?? "",
          city: data.city ?? "",
          state: data.state ?? "",
        });
      }
      setLoading(false);
    })();
  }, [profile]);

  const save = async () => {
    if (!profile) return;
    if (!form.trade_name || !form.cnpj || !form.phone || !form.address || !form.city || !form.state) {
      return toast.error(t.catalog.fillRequired);
    }
    setSaving(true);
    const payload = { ...form, restaurant_id: profile.id };
    const { error } = existing
      ? await supabase.from("restaurant_profiles").update(payload).eq("id", existing)
      : await supabase.from("restaurant_profiles").insert(payload);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(t.b2b.saved);
  };

  return (
    <AppLayout title={t.b2b.profile}>
      {loading ? (
        <p className="text-center text-muted-foreground py-10">{t.common.loading}</p>
      ) : (
        <Card className="p-5 border-0 shadow-soft space-y-3">
          <p className="text-xs text-muted-foreground">{t.b2b.profileDesc}</p>
          <div>
            <Label className="text-xs">{t.b2b.tradeName}</Label>
            <Input value={form.trade_name} onChange={(e) => setForm({ ...form, trade_name: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">{t.b2b.cnpj}</Label>
              <Input value={form.cnpj} onChange={(e) => setForm({ ...form, cnpj: e.target.value })} />
            </div>
            <div>
              <Label className="text-xs">{t.b2b.phone}</Label>
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
          </div>
          <div>
            <Label className="text-xs">{t.b2b.address}</Label>
            <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">{t.b2b.city}</Label>
              <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
            <div>
              <Label className="text-xs">{t.b2b.state}</Label>
              <Input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
            </div>
          </div>
          <Button className="w-full" onClick={save} disabled={saving}>
            {saving ? t.catalog.sending : t.common.save}
          </Button>
        </Card>
      )}
    </AppLayout>
  );
}
