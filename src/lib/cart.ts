import { create } from "zustand";

export interface CartItem {
  id: string;
  name: string;
  icon: string;
  image_url?: string | null;
  price: number;
  unit: string;
  qty: number;
  stock: number;
}

interface CartState {
  items: Record<string, CartItem>;
  add: (p: Omit<CartItem, "qty">) => boolean;
  addQty: (p: Omit<CartItem, "qty">, qty: number) => boolean;
  remove: (id: string) => void;
  decrease: (id: string) => void;
  clear: () => void;
  total: () => number;
  count: () => number;
}

export const useCart = create<CartState>((set, get) => ({
  items: {},
  add: (p) => get().addQty(p, 1),
  addQty: (p, qty) => {
    const cur = get().items[p.id];
    const newQty = (cur?.qty ?? 0) + Math.max(1, qty);
    if (newQty > p.stock) return false;
    set((s) => ({ items: { ...s.items, [p.id]: { ...p, qty: newQty } } }));
    return true;
  },
  remove: (id) =>
    set((s) => {
      const { [id]: _, ...rest } = s.items;
      return { items: rest };
    }),
  decrease: (id) =>
    set((s) => {
      const cur = s.items[id];
      if (!cur) return s;
      if (cur.qty <= 1) {
        const { [id]: _, ...rest } = s.items;
        return { items: rest };
      }
      return { items: { ...s.items, [id]: { ...cur, qty: cur.qty - 1 } } };
    }),
  clear: () => set({ items: {} }),
  total: () => Object.values(get().items).reduce((s, i) => s + i.price * i.qty, 0),
  count: () => Object.values(get().items).reduce((s, i) => s + i.qty, 0),
}));
