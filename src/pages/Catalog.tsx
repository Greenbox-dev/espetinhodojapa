import { useEffect, useRef, useState } from "react";
import { Flame, Pencil, Plus, Trash2, Upload, X } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

const CATEGORIES = ["Espetinhos", "Acompanhamentos", "Bebidas", "Sobremesas"];
const EMPTY_FORM = { name: "", price: "", stock: "", unit: "un", category: "Espetinhos" };

type ProductForm = typeof EMPTY_FORM & { image_url?: string };

export default function Catalog() {
  const { profile } = useAuth();
  const [products, setProducts] = useState<any[]>([]);
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [editing, setEditing] = useState<any | null>(null);
  const [editForm, setEditForm] = useState<ProductForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    if (!profile) return;
    const { data } = await supabase.from("products").select("*").eq("producer_id", profile.id).order("category").order("name");
    setProducts(data ?? []);
  };

  useEffect(() => { void load(); }, [profile]);

  const chooseImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Escolha um arquivo de imagem.");
    if (file.size > 5 * 1024 * 1024) return toast.error("A imagem deve ter menos de 5 MB.");
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const uploadImage = async () => {
    if (!imageFile || !profile) return null;
    const extension = imageFile.name.split(".").pop();
    const path = `${profile.id}/${Date.now()}.${extension}`;
    const { error } = await supabase.storage.from("product-images").upload(path, imageFile);
    if (error) throw error;
    return supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl;
  };

  const add = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!profile) return;
    if (!form.name.trim() || !form.price || !form.category) return toast.error("Preencha nome, preço e categoria.");
    setSaving(true);
    try {
      const imageUrl = await uploadImage();
      const { error } = await supabase.from("products").insert({ producer_id: profile.id, name: form.name.trim(), icon: "", price: Number(form.price), stock: Number(form.stock) || 0, unit: form.unit || "un", category: form.category, image_url: imageUrl, is_organic: false });
      if (error) throw error;
      toast.success("Item adicionado ao cardápio!");
      setForm(EMPTY_FORM);
      setImageFile(null);
      setImagePreview(null);
      if (fileRef.current) fileRef.current.value = "";
      await load();
    } catch (error: any) {
      toast.error(error.message || "Não foi possível adicionar o item.");
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (product: any) => {
    setEditing(product);
    setEditForm({ name: product.name, price: String(product.price), stock: String(product.stock), unit: product.unit, category: product.category, image_url: product.image_url ?? "" });
  };

  const saveEdit = async () => {
    if (!editing || !editForm.name.trim() || !editForm.price) return;
    setSaving(true);
    const { error } = await supabase.from("products").update({ name: editForm.name.trim(), price: Number(editForm.price), stock: Number(editForm.stock) || 0, unit: editForm.unit || "un", category: editForm.category, image_url: editForm.image_url || null }).eq("id", editing.id);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Item atualizado!");
    setEditing(null);
    await load();
  };

  const remove = async (product: any) => {
    if (!window.confirm(`Remover ${product.name} do cardápio?`)) return;
    const { error } = await supabase.from("products").delete().eq("id", product.id);
    if (error) return toast.error(error.message);
    toast.success("Item removido.");
    await load();
  };

  return (
    <AppLayout title="Meu cardápio">
      <div className="mb-5"><h1 className="text-3xl font-black">Meu cardápio</h1><p className="text-sm text-muted-foreground mt-1">Cadastre os sabores e controle o que está disponível.</p></div>
      <Card className="p-5 border-0 shadow-soft mb-5">
        <h2 className="font-bold text-xl flex items-center gap-2 mb-4"><Plus className="w-5 h-5 text-primary" /> Adicionar item</h2>
        <form onSubmit={add} className="space-y-3">
          <div><Label>Foto do item</Label>{imagePreview ? <div className="relative mt-2"><img src={imagePreview} alt="Prévia do item" className="w-full h-40 object-cover rounded-xl" /><Button type="button" size="icon" variant="destructive" className="absolute top-2 right-2" onClick={() => { setImageFile(null); setImagePreview(null); }}><X /></Button></div> : <button type="button" onClick={() => fileRef.current?.click()} className="mt-2 w-full h-28 border-2 border-dashed rounded-xl flex flex-col items-center justify-center text-muted-foreground hover:bg-secondary/50"><Upload className="w-6 h-6 mb-1" /><span className="text-xs">Enviar uma foto</span></button>}<input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={chooseImage} /></div>
          <div><Label htmlFor="product-name">Nome do item</Label><Input id="product-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Ex.: Espetinho de frango" /></div>
          <div className="grid grid-cols-2 gap-3"><div><Label htmlFor="product-price">Preço (R$)</Label><Input id="product-price" type="number" min="0.01" step="0.01" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} placeholder="0,00" /></div><div><Label htmlFor="product-stock">Quantidade</Label><Input id="product-stock" type="number" min="0" value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} placeholder="0" /></div></div>
          <div className="grid grid-cols-2 gap-3"><div><Label>Categoria</Label><Select value={form.category} onValueChange={(value) => setForm({ ...form, category: value })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{CATEGORIES.map((category) => <SelectItem key={category} value={category}>{category}</SelectItem>)}</SelectContent></Select></div><div><Label htmlFor="product-unit">Vendido por</Label><Input id="product-unit" value={form.unit} onChange={(event) => setForm({ ...form, unit: event.target.value })} placeholder="un" /></div></div>
          <Button type="submit" className="w-full h-11 font-bold" disabled={saving}>{saving ? "Salvando..." : "Adicionar ao cardápio"}</Button>
        </form>
      </Card>

      <section><h2 className="font-bold text-xl mb-3">Itens cadastrados ({products.length})</h2>{products.length === 0 ? <Card className="p-8 text-center border-0 shadow-soft"><Flame className="w-10 h-10 mx-auto text-muted-foreground mb-3" /><p className="text-sm text-muted-foreground">Nenhum item cadastrado ainda. Adicione o primeiro acima.</p></Card> : <div className="space-y-3">{products.map((product) => <Card key={product.id} className="p-3 border-0 shadow-soft flex items-center gap-3">{product.image_url ? <img src={product.image_url} alt={product.name} className="w-16 h-16 rounded-xl object-cover" /> : <span className="w-16 h-16 rounded-xl bg-secondary grid place-items-center"><Flame className="w-7 h-7 text-primary" /></span>}<div className="flex-1 min-w-0"><p className="text-[10px] uppercase font-bold text-primary">{product.category}</p><h3 className="font-bold truncate">{product.name}</h3><p className="text-xs text-muted-foreground">R$ {Number(product.price).toFixed(2).replace(".", ",")} · {product.stock} disponíveis</p></div><div className="flex gap-1"><Button size="icon" variant="ghost" aria-label={`Editar ${product.name}`} onClick={() => openEdit(product)}><Pencil /></Button><Button size="icon" variant="ghost" aria-label={`Remover ${product.name}`} onClick={() => void remove(product)}><Trash2 /></Button></div></Card>)}</div>}</section>

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}><DialogContent><DialogHeader><DialogTitle>Editar item</DialogTitle></DialogHeader><div className="space-y-3"><div><Label htmlFor="edit-name">Nome</Label><Input id="edit-name" value={editForm.name} onChange={(event) => setEditForm({ ...editForm, name: event.target.value })} /></div><div className="grid grid-cols-2 gap-3"><div><Label htmlFor="edit-price">Preço (R$)</Label><Input id="edit-price" type="number" min="0.01" step="0.01" value={editForm.price} onChange={(event) => setEditForm({ ...editForm, price: event.target.value })} /></div><div><Label htmlFor="edit-stock">Quantidade</Label><Input id="edit-stock" type="number" min="0" value={editForm.stock} onChange={(event) => setEditForm({ ...editForm, stock: event.target.value })} /></div></div><div><Label htmlFor="edit-category">Categoria</Label><Select value={editForm.category} onValueChange={(value) => setEditForm({ ...editForm, category: value })}><SelectTrigger id="edit-category"><SelectValue /></SelectTrigger><SelectContent>{CATEGORIES.map((category) => <SelectItem key={category} value={category}>{category}</SelectItem>)}</SelectContent></Select></div><div className="flex gap-2"><Button variant="outline" className="flex-1" onClick={() => setEditing(null)}>Cancelar</Button><Button className="flex-1" disabled={saving} onClick={() => void saveEdit()}>Salvar</Button></div></div></DialogContent></Dialog>
    </AppLayout>
  );
}
