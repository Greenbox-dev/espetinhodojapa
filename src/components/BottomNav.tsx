import { Link, useLocation } from "@/lib/rr-compat";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/lib/cart";
import { ClipboardList, Home, ListOrdered, ShoppingBasket, ShoppingCart, UtensilsCrossed } from "lucide-react";

export default function BottomNav() {
  const { profile } = useAuth();
  const { pathname } = useLocation();
  const count = useCart((state) => state.count());
  if (!profile) return null;

  const isOwner = profile.user_type === "produtor";
  const items = isOwner ? [
    { to: "/", icon: Home, label: "Início" },
    { to: "/orders", icon: ListOrdered, label: "Fila" },
    { to: "/catalog", icon: UtensilsCrossed, label: "Cardápio" },
  ] : [
    { to: "/", icon: Home, label: "Início" },
    { to: "/marketplace", icon: ShoppingBasket, label: "Cardápio" },
    { to: "/orders", icon: ClipboardList, label: "Pedidos" },
    { to: "/cart", icon: ShoppingCart, label: "Carrinho", badge: count },
  ];

  return (
    <nav className="fixed bottom-4 inset-x-0 bg-card border border-border z-40 max-w-md mx-auto rounded-3xl shadow-elevated" aria-label="Navegação principal">
      <div className="flex h-18 px-2">
        {items.map((item) => {
          const Icon = item.icon;
          const active = (pathname.replace(/\/$/, "") || "/") === item.to;
          return (
            <Link key={item.to} to={item.to} className={`flex-1 flex flex-col items-center justify-center gap-1 py-3 relative transition ${active ? "text-primary" : "text-muted-foreground"}`}>
              <Icon className="w-5 h-5" strokeWidth={active ? 2.5 : 2} />
              <span className={`text-[10px] ${active ? "font-bold" : "font-medium"}`}>{item.label}</span>
              {"badge" in item && !!item.badge && item.badge > 0 && <span className="absolute top-1 right-1/4 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full min-w-[18px] h-[18px] grid place-items-center px-1">{item.badge}</span>}
              {active && <div className="absolute top-0 w-8 h-1 bg-primary rounded-b-full" />}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
