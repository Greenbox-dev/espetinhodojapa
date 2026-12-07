import { useEffect, useRef, useState } from "react";
import AppLayout from "@/components/AppLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "@/lib/rr-compat";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { Upload, X } from "lucide-react";
import LocationPicker from "@/components/LocationPicker";
import { shippingCopy, type LocationPoint } from "@/lib/shipping";

export default function ProducerProfile() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const { t, lang } = useI18n();
  const [location, setLocation] = useState<LocationPoint | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [existing, setExisting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    farm_name: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    description: "",
    photo_url: "",
  });

  useEffect(() => {
    if (!profile) return;
    if (profile.user_type !== "produtor") {
      navigate("/");
      return;
    }
    (async () => {
      const { data } = await supabase
        .from("producer_profiles")
        .select("*")
        .eq("producer_id", profile.id)
        .maybeSingle();
      if (data) {
        if (data.latitude !== null && data.longitude !== null) setLocation({ latitude: data.latitude, longitude: data.longitude });
        setExisting(true);
        setForm({
          farm_name: data.farm_name ?? "",
          phone: data.phone ?? "",
          address: data.address ?? "",
          city: data.city ?? "",
          state: data.state ?? "",
          description: data.description ?? "",
          photo_url: data.photo_url ?? "",
        });
      }
      setLoading(false);
    })();
  }, [profile, navigate]);

  const onPickLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f || !profile) return;
    if (!f.type.startsWith("image/")) return toast.error(t.catalog.mustBeImg);
    if (f.size > 5 * 1024 * 1024) return toast.error(t.catalog.imgTooBig);
    setUploading(true);
    try {
      const ext = f.name.split(".").pop();
      const path = `${profile.id}/farm-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("product-images").upload(path, f);
      if (error) return toast.error(t.catalog.uploadErr + error.message);
      const { data } = supabase.storage.from("product-images").getPublicUrl(path);
      setForm((prev) => ({ ...prev, photo_url: data.publicUrl }));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const save = async () => {
    if (!profile) return;
    if (!form.farm_name || !form.phone || !form.address || !form.city || !form.state) {
      return toast.error(t.producer.fillAll);
    }
    setSaving(true);
    const payload = { ...form, producer_id: profile.id, latitude: location?.latitude ?? null, longitude: location?.longitude ?? null };
    const { error } = existing
      ? await supabase.from("producer_profiles").update(payload).eq("producer_id", profile.id)
      : await supabase.from("producer_profiles").insert(payload);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(t.producer.saved);
    setExisting(true);
    navigate("/");
  };

  if (loading) return <AppLayout title={t.producer.title}><p className="text-muted-foreground">{t.common.loading}</p></AppLayout>;

  return (
    <AppLayout title={t.producer.title}>
      <Card className="p-5 border-0 shadow-soft space-y-3">
        {!existing && (
          <div className="bg-primary/10 text-primary text-sm rounded-md p-3">
            {t.producer.hint}
          </div>
        )}
        <div>
          <Label className="text-xs">{t.producer.farmName}</Label>
          <Input value={form.farm_name} onChange={(e) => setForm({ ...form, farm_name: e.target.value })} placeholder={t.producer.farmNamePh} />
        </div>
        <div>
          <Label className="text-xs">{t.producer.phone}</Label>
          <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder={t.producer.phonePh} />
        </div>
        <div>
          <Label className="text-xs">{t.producer.address}</Label>
          <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder={t.producer.addressPh} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label className="text-xs">{t.producer.city}</Label>
            <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </div>
          <div>
            <Label className="text-xs">{t.producer.state}</Label>
            <Input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="SP" maxLength={2} />
          </div>
        </div>
        <LocationPicker value={location} onChange={setLocation} label={shippingCopy[lang].farm} />
        <div>
          <Label className="text-xs">{t.producer.photoUrl}</Label>
          {form.photo_url ? (
            <div className="relative mt-1">
              <img src={form.photo_url} alt={form.farm_name || "logo"} className="w-full h-40 object-cover rounded-md" />
              <Button size="icon" variant="destructive" className="absolute top-2 right-2 h-7 w-7" onClick={() => setForm({ ...form, photo_url: "" })}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="mt-1 w-full h-32 border-2 border-dashed border-border rounded-md flex flex-col items-center justify-center text-muted-foreground hover:bg-accent transition"
            >
              <Upload className="w-6 h-6 mb-1" />
              <span className="text-xs">{uploading ? t.catalog.sending : t.producer.tapToUploadLogo}</span>
            </button>
          )}
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPickLogo} />
        </div>
        <div>
          <Label className="text-xs">{t.producer.about}</Label>
          <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder={t.producer.aboutPh} rows={4} />
        </div>
        <Button className="w-full" onClick={save} disabled={saving}>
          {saving ? t.producer.saving : existing ? t.producer.saveChanges : t.producer.create}
        </Button>
      </Card>
    </AppLayout>
  );
}
