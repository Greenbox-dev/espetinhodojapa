import { useEffect, useState } from "react";
import AppLayout from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/lib/cart";
import { useNavigate } from "@/lib/rr-compat";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { Repeat, Trash2 } from "lucide-react";

interface ListRow {
  id: string;
  name: string;
  frequency: string;
  items: { product_id: string; qty: number }[];
}

export default function Recurring() {
  const { profile } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const cartItems = useCart((s) => s.items);
  const addQty = useCart((s) => s.addQty);
  const [lists, setLists] = useState<ListRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [frequency, setFrequency] = useState("semanal");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    if (!profile) return;
    const { data } = await supabase
      .from("recurring_orders")
      .select("id, name, frequency, recurring_order_items(product_id, qty)")
      .eq("restaurant_id", profile.id)
      .order("created_at", { ascending: false });
    setLists(
      (data ?? []).map((r: any) => ({
        id: r.id,
        name: r.name,
        frequency: r.frequency,
        items: r.recurring_order_items ?? [],
      }))
    );
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  const saveCart = async () => {
    if (!profile) return;
    const arr = Object.values(cartItems);
    if (arr.length === 0) return toast.error(t.b2b.emptyCart);
    if (!name.trim()) return toast.error(t.b2b.listName);
    setSaving(true);
    try {
      const { data: row, error } = await supabase
        .from("recurring_orders")
        .insert({ restaurant_id: profile.id, name: name.trim(), frequency })
        .select("id")
        .single();
      if (error) throw error;
      const { error: itemsErr } = await supabase.from("recurring_order_items").insert(
        arr.map((i) => ({ recurring_order_id: row.id, product_id: i.id, qty: i.qty }))
      );
      if (itemsErr) throw itemsErr;
      setName("");
      toast.success(t.b2b.saved);
      load();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const repeat = async (list: ListRow) => {
    const ids = list.items.map((i) => i.product_id);
    if (!ids.length) return toast.error(t.b2b.emptyCart);
    const { data } = await supabase.from("products").select("*").in("id", ids);
    const map = new Map((data ?? []).map((p: any) => [p.id, p]));
    let changed = false;
    let added = 0;
    for (const it of list.items) {
      const p: any = map.get(it.product_id);
      if (!p || p.stock <= 0) {
        changed = true;
        continue;
      }
      const price = Number(p.wholesale_price ?? p.price);
      const qty = Math.min(it.qty, p.stock);
      if (qty !== it.qty) changed = true;
      const ok = addQty(
        { id: p.id, name: p.name, icon: p.icon, image_url: p.image_url, price, unit: p.unit, stock: p.stock },
        qty
      );
      if (ok) added += 1;
      else changed = true;
    }
    if (!added) return toast.error(t.b2b.itemsChanged);
    toast.success(t.b2b.repeated);
    if (changed) toast.warning(t.b2b.itemsChanged);
    navigate("/cart");
  };

  const removeList = async (id: string) => {
    await supabase.from("recurring_orders").delete().eq("id", id);
    load();
  };

  const FREQS = [
    { v: "semanal", label: t.b2b.weekly },
    { v: "quinzenal", label: t.b2b.biweekly },
    { v: "mensal", label: t.b2b.monthly },
  ];

  return (
    <AppLayout title={t.b2b.recurringTitle}>
      <p className="text-xs text-muted-foreground mb-3">{t.b2b.recurringDesc}</p>

      <Card className="p-5 border-0 shadow-soft space-y-3 mb-4">
        <h3 className="font-bold text-sm">{t.b2b.newList}</h3>
        <div>
          <Label className="text-xs">{t.b2b.listName}</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t.b2b.listNamePh} />
        </div>
        <div>
          <Label className="text-xs">{t.b2b.frequency}</Label>
          <Select value={frequency} onValueChange={setFrequency}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {FREQS.map((f) => <SelectItem key={f.v} value={f.v}>{f.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Button className="w-full" onClick={saveCart} disabled={saving}>
          {t.b2b.saveCartAsList}
        </Button>
      </Card>

      {loading ? (
        <p className="text-center text-muted-foreground py-6">{t.common.loading}</p>
      ) : lists.length === 0 ? (
        <Card className="p-8 text-center text-muted-foreground border-0 shadow-soft">{t.b2b.noLists}</Card>
      ) : (
        <div className="space-y-3">
          {lists.map((l) => (
            <Card key={l.id} className="p-4 border-0 shadow-soft flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm truncate">{l.name}</p>
                <p className="text-xs text-muted-foreground capitalize">
                  {l.frequency} · {l.items.length} {t.b2b.items}
                </p>
              </div>
              <Button size="sm" onClick={() => repeat(l)}>
                <Repeat className="w-3 h-3 mr-1" /> {t.b2b.repeat}
              </Button>
              <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => removeList(l.id)}>
                <Trash2 className="w-3 h-3" />
              </Button>
            </Card>
          ))}
        </div>
      )}
    </AppLayout>
  );
}
