import { Link, useLocation } from "@/lib/rr-compat";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/lib/cart";
import { ClipboardList, Home, ListOrdered, ShoppingBasket, ShoppingCart, User, UtensilsCrossed } from "lucide-react";

export default function BottomNav() {
  const { profile } = useAuth();
  const { pathname } = useLocation();
  const count = useCart((state) => state.count());
  if (!profile) return null;

  const isOwner = profile.user_type === "produtor";
  const items: { to: string; icon: typeof Home; label: string; badge?: number }[] = isOwner ? [
    { to: "/", icon: Home, label: "Início" },
    { to: "/orders", icon: ListOrdered, label: "Fila" },
    { to: "/catalog", icon: UtensilsCrossed, label: "Cardápio" },
  ] : [
    { to: "/", icon: Home, label: "Início" },
    { to: "/marketplace", icon: ShoppingBasket, label: "Cardápio" },
    { to: "/orders", icon: ClipboardList, label: "Pedidos" },
    { to: "/cart", icon: ShoppingCart, label: "Carrinho", badge: count },
  ];
  items.push({ to: "/account", icon: User, label: "Perfil" });

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t bg-card pb-[env(safe-area-inset-bottom)]" aria-label="Navegação principal">
      <div className="app-container flex h-16 max-w-xl">
        {items.map((item) => {
          const Icon = item.icon;
          const active = (pathname.replace(/\/$/, "") || "/") === item.to;
          return (
            <Link key={item.to} to={item.to} aria-current={active ? "page" : undefined} className={`flex-1 flex flex-col items-center justify-center gap-1 py-2 relative transition-colors ${active ? "text-primary" : "text-muted-foreground"}`}>
              <span className={`grid h-7 w-11 place-items-center rounded-full ${active ? "bg-accent" : ""}`}><Icon size={19} strokeWidth={1.7} aria-hidden="true" /></span>
              <span className={`text-xs ${active ? "font-bold" : "font-medium"}`}>{item.label}</span>
              {item.badge !== undefined && item.badge > 0 && <span className="absolute top-1 right-1/4 bg-destructive text-destructive-foreground text-xs font-semibold rounded-full min-w-[18px] h-[18px] grid place-items-center px-1">{item.badge}</span>}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
