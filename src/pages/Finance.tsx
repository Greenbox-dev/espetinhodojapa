import { useEffect, useMemo, useState } from "react";
import AppLayout from "@/components/AppLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "@/lib/rr-compat";
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis,
  Tooltip, ResponsiveContainer, CartesianGrid, Legend,
} from "recharts";
import {
  TrendingUp, TrendingDown, DollarSign, ShoppingBag, Package, Users,
  Award, AlertTriangle, Clock, FileDown, FileText, ArrowLeft,
} from "lucide-react";
import { toast } from "sonner";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

type Period = "day" | "week" | "month" | "year" | "custom";
type OrderRow = {
  id: string;
  client_id: string;
  items: any;
  total: number;
  status: string;
  is_reward: boolean | null;
  created_at: string;
};
type Product = {
  id: string; name: string; price: number; stock: number;
  category: string | null; producer_id: string;
};

const BRL = (v: number) => `R$ ${v.toFixed(2)}`;
const PCT = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(1)}%`;
const COLORS = ["#16a34a", "#059669", "#65a30d", "#ca8a04", "#dc2626", "#7c3aed", "#0891b2"];

function periodRange(p: Period, from?: string, to?: string): [Date, Date] {
  const now = new Date();
  const end = new Date(now); end.setHours(23, 59, 59, 999);
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  if (p === "day") return [start, end];
  if (p === "week") { start.setDate(start.getDate() - 6); return [start, end]; }
  if (p === "month") { start.setDate(1); return [start, end]; }
  if (p === "year") { start.setMonth(0, 1); return [start, end]; }
  return [from ? new Date(from) : start, to ? new Date(to + "T23:59:59") : end];
}

export default function Finance() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [clients, setClients] = useState<Record<string, { name: string; email: string }>>({});
  const [period, setPeriod] = useState<Period>("month");
  const [from, setFrom] = useState<string>("");
  const [to, setTo] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    if (profile.user_type !== "produtor") { navigate("/"); return; }
    (async () => {
      setLoading(true);
      const { data: prods } = await supabase.from("products").select("*").eq("producer_id", profile.id);
      const productList = (prods ?? []) as Product[];
      setProducts(productList);
      const ids = new Set(productList.map((p) => p.id));

      const { data: allOrders } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
      const mine = ((allOrders ?? []) as OrderRow[]).filter((o) =>
        Array.isArray(o.items) && (o.items as any[]).some((it) => ids.has(it.id))
      );
      setOrders(mine);

      const clientIds = Array.from(new Set(mine.map((o) => o.client_id).filter(Boolean)));
      if (clientIds.length) {
        const { data: profs } = await supabase.from("profiles").select("id,name,email").in("id", clientIds);
        const map: Record<string, { name: string; email: string }> = {};
        (profs ?? []).forEach((p: any) => { map[p.id] = { name: p.name, email: p.email }; });
        setClients(map);
      }
      setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id, profile?.user_type]);

  const productIds = useMemo(() => new Set(products.map((p) => p.id)), [products]);
  const productMap = useMemo(() => {
    const m: Record<string, Product> = {};
    products.forEach((p) => { m[p.id] = p; });
    return m;
  }, [products]);

  // Extract revenue/items from an order restricted to my products
  const orderMetrics = (o: OrderRow) => {
    let revenue = 0, units = 0;
    const perProduct: Record<string, { qty: number; revenue: number }> = {};
    (o.items as any[]).forEach((it) => {
      if (!productIds.has(it.id)) return;
      const line = (it.price ?? 0) * (it.qty ?? 0);
      revenue += line;
      units += it.qty ?? 0;
      const cur = perProduct[it.id] ?? { qty: 0, revenue: 0 };
      cur.qty += it.qty ?? 0; cur.revenue += line;
      perProduct[it.id] = cur;
    });
    return { revenue, units, perProduct };
  };

  const [rangeStart, rangeEnd] = useMemo(() => periodRange(period, from, to), [period, from, to]);
  const prevRange = useMemo<[Date, Date]>(() => {
    const span = rangeEnd.getTime() - rangeStart.getTime();
    return [new Date(rangeStart.getTime() - span - 1), new Date(rangeStart.getTime() - 1)];
  }, [rangeStart, rangeEnd]);

  const inRange = (d: Date, a: Date, b: Date) => d >= a && d <= b;

  const filtered = useMemo(
    () => orders.filter((o) => !o.is_reward && inRange(new Date(o.created_at), rangeStart, rangeEnd)),
    [orders, rangeStart, rangeEnd]
  );
  const prevFiltered = useMemo(
    () => orders.filter((o) => !o.is_reward && inRange(new Date(o.created_at), prevRange[0], prevRange[1])),
    [orders, prevRange]
  );

  const totals = useMemo(() => {
    let revenue = 0, units = 0;
    const perProd: Record<string, { qty: number; revenue: number }> = {};
    const perCat: Record<string, number> = {};
    const perClient: Record<string, { qty: number; revenue: number }> = {};
    const perHour: Record<number, number> = {};
    filtered.forEach((o) => {
      const m = orderMetrics(o);
      revenue += m.revenue; units += m.units;
      Object.entries(m.perProduct).forEach(([pid, v]) => {
        const cur = perProd[pid] ?? { qty: 0, revenue: 0 };
        cur.qty += v.qty; cur.revenue += v.revenue;
        perProd[pid] = cur;
        const cat = productMap[pid]?.category ?? "—";
        perCat[cat] = (perCat[cat] ?? 0) + v.revenue;
      });
      if (o.client_id) {
        const cur = perClient[o.client_id] ?? { qty: 0, revenue: 0 };
        cur.qty += 1; cur.revenue += m.revenue;
        perClient[o.client_id] = cur;
      }
      const h = new Date(o.created_at).getHours();
      perHour[h] = (perHour[h] ?? 0) + m.revenue;
    });
    return { revenue, units, perProd, perCat, perClient, perHour, orderCount: filtered.length };
  }, [filtered, productMap]);

  const prevRevenue = useMemo(
    () => prevFiltered.reduce((acc, o) => acc + orderMetrics(o).revenue, 0),
    [prevFiltered]
  );

  const growth = prevRevenue > 0 ? ((totals.revenue - prevRevenue) / prevRevenue) * 100 : totals.revenue > 0 ? 100 : 0;
  const ticket = totals.orderCount > 0 ? totals.revenue / totals.orderCount : 0;
  const netProfit = totals.revenue * 0.7; // heurística: 30% custo estimado

  // Lucro por período (day/week/month/year) — sempre baseado em todos os pedidos
  const profitFor = (a: Date, b: Date) =>
    orders
      .filter((o) => !o.is_reward && inRange(new Date(o.created_at), a, b))
      .reduce((acc, o) => acc + orderMetrics(o).revenue, 0) * 0.7;

  const now = new Date();
  const dayStart = new Date(now); dayStart.setHours(0, 0, 0, 0);
  const weekStart = new Date(dayStart); weekStart.setDate(weekStart.getDate() - 6);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const yearStart = new Date(now.getFullYear(), 0, 1);
  const dayProfit = profitFor(dayStart, now);
  const weekProfit = profitFor(weekStart, now);
  const monthProfit = profitFor(monthStart, now);
  const yearProfit = profitFor(yearStart, now);

  // Evolução diária
  const evolution = useMemo(() => {
    const days: { label: string; revenue: number; orders: number }[] = [];
    const span = Math.max(1, Math.ceil((rangeEnd.getTime() - rangeStart.getTime()) / 86400000));
    const bucketSize = span > 90 ? 30 : span > 31 ? 7 : 1;
    const map: Record<string, { revenue: number; orders: number }> = {};
    filtered.forEach((o) => {
      const d = new Date(o.created_at);
      const key = bucketSize === 1
        ? d.toISOString().slice(0, 10)
        : bucketSize === 7
          ? `S${Math.ceil(d.getDate() / 7)}/${d.getMonth() + 1}`
          : `${d.getMonth() + 1}/${d.getFullYear()}`;
      const cur = map[key] ?? { revenue: 0, orders: 0 };
      cur.revenue += orderMetrics(o).revenue; cur.orders += 1;
      map[key] = cur;
    });
    Object.entries(map)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .forEach(([label, v]) => days.push({ label, ...v }));
    return days;
  }, [filtered, rangeStart, rangeEnd]);

  const topProducts = useMemo(() => {
    return Object.entries(totals.perProd)
      .map(([id, v]) => ({ id, name: productMap[id]?.name ?? "—", ...v }))
      .sort((a, b) => b.qty - a.qty);
  }, [totals.perProd, productMap]);

  const stalest = useMemo(() => {
    return products
      .map((p) => ({ ...p, sold: totals.perProd[p.id]?.qty ?? 0 }))
      .sort((a, b) => a.sold - b.sold)
      .slice(0, 5);
  }, [products, totals.perProd]);

  const lowStock = useMemo(() => products.filter((p) => (p.stock ?? 0) <= 5).sort((a, b) => a.stock - b.stock), [products]);

  const topClients = useMemo(() => {
    return Object.entries(totals.perClient)
      .map(([id, v]) => ({ id, name: clients[id]?.name ?? "Cliente", email: clients[id]?.email ?? "", ...v }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [totals.perClient, clients]);

  const totalClients = topClients.length;
  const repeatRate = totalClients > 0 ? (topClients.filter((c) => c.qty > 1).length / totalClients) * 100 : 0;
  const avgPerClient = totalClients > 0 ? totals.revenue / totalClients : 0;
  const newClients = useMemo(() => {
    const prevIds = new Set(prevFiltered.map((o) => o.client_id));
    return topClients.filter((c) => !prevIds.has(c.id)).length;
  }, [topClients, prevFiltered]);

  const categoryData = Object.entries(totals.perCat).map(([name, value]) => ({ name, value }));
  const hourData = Array.from({ length: 24 }, (_, h) => ({ hour: `${h}h`, revenue: totals.perHour[h] ?? 0 }));

  const exportCSV = () => {
    const rows = [
      ["Pedido", "Data", "Cliente", "Itens", "Faturamento"],
      ...filtered.map((o) => {
        const m = orderMetrics(o);
        return [
          o.id.slice(0, 8),
          new Date(o.created_at).toLocaleString("pt-BR"),
          clients[o.client_id]?.name ?? "—",
          String(m.units),
          m.revenue.toFixed(2),
        ];
      }),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `greenbox-financeiro-${Date.now()}.csv`; a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV exportado");
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(16); doc.text("Painel Financeiro — GreenBox", 14, 18);
    doc.setFontSize(10);
    doc.text(`Período: ${rangeStart.toLocaleDateString("pt-BR")} — ${rangeEnd.toLocaleDateString("pt-BR")}`, 14, 26);
    autoTable(doc, {
      startY: 32,
      head: [["Indicador", "Valor"]],
      body: [
        ["Faturamento bruto", BRL(totals.revenue)],
        ["Lucro líquido (est. 70%)", BRL(netProfit)],
        ["Pedidos", String(totals.orderCount)],
        ["Itens vendidos", String(totals.units)],
        ["Ticket médio", BRL(ticket)],
        ["Clientes ativos", String(totalClients)],
        ["Novos clientes", String(newClients)],
        ["Taxa de recompra", `${repeatRate.toFixed(1)}%`],
        ["Crescimento vs período anterior", PCT(growth)],
      ],
    });
    autoTable(doc, {
      head: [["Produto", "Qtd", "Faturamento"]],
      body: topProducts.slice(0, 10).map((p) => [p.name, String(p.qty), BRL(p.revenue)]),
    });
    doc.save(`greenbox-financeiro-${Date.now()}.pdf`);
    toast.success("PDF exportado");
  };

  if (loading || !profile) {
    return <AppLayout title="Financeiro"><p className="text-muted-foreground">Carregando...</p></AppLayout>;
  }

  return (
    <AppLayout title="Financeiro">
      <div className="space-y-4">
        <button onClick={() => navigate("/")} className="flex items-center gap-1 text-sm text-muted-foreground">
          <ArrowLeft className="w-4 h-4" /> Voltar
        </button>

        {/* Filtros de período */}
        <Card className="p-3 border-0 shadow-soft">
          <div className="flex flex-wrap gap-1">
            {(["day", "week", "month", "year", "custom"] as Period[]).map((p) => (
              <Button
                key={p} size="sm"
                variant={period === p ? "default" : "outline"}
                onClick={() => setPeriod(p)}
                className="text-xs h-8"
              >
                {p === "day" ? "Hoje" : p === "week" ? "Semana" : p === "month" ? "Mês" : p === "year" ? "Ano" : "Personalizado"}
              </Button>
            ))}
          </div>
          {period === "custom" && (
            <div className="grid grid-cols-2 gap-2 mt-3">
              <div><Label className="text-xs">De</Label><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
              <div><Label className="text-xs">Até</Label><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
            </div>
          )}
          <div className="flex gap-2 mt-3">
            <Button size="sm" variant="outline" className="flex-1" onClick={exportCSV}><FileDown className="w-3 h-3 mr-1" /> CSV</Button>
            <Button size="sm" variant="outline" className="flex-1" onClick={exportPDF}><FileText className="w-3 h-3 mr-1" /> PDF</Button>
          </div>
        </Card>

        {/* Lucro por horizonte */}
        <div className="grid grid-cols-2 gap-2">
          {[
            { label: "Hoje", value: dayProfit },
            { label: "Semana", value: weekProfit },
            { label: "Mês", value: monthProfit },
            { label: "Ano", value: yearProfit },
          ].map((c) => (
            <Card key={c.label} className="p-3 border-0 shadow-soft">
              <p className="text-[11px] text-muted-foreground">Lucro • {c.label}</p>
              <p className="text-lg font-extrabold text-primary">{BRL(c.value)}</p>
            </Card>
          ))}
        </div>

        {/* Cards principais */}
        <Card className="gradient-card-eco border-0 p-5 text-primary-foreground">
          <div className="flex items-center gap-2 text-sm opacity-90"><DollarSign className="w-4 h-4" /> Faturamento bruto</div>
          <p className="text-3xl font-extrabold mt-1">{BRL(totals.revenue)}</p>
          <div className="flex items-center gap-2 mt-2 text-xs">
            {growth >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            <span>{PCT(growth)} vs período anterior ({BRL(prevRevenue)})</span>
          </div>
          <p className="text-xs opacity-80 mt-2">Lucro líquido estimado: <b>{BRL(netProfit)}</b></p>
        </Card>

        <div className="grid grid-cols-3 gap-2">
          <Card className="p-3 border-0 shadow-soft">
            <ShoppingBag className="w-4 h-4 text-primary mb-1" />
            <p className="text-[11px] text-muted-foreground">Pedidos</p>
            <p className="text-lg font-extrabold">{totals.orderCount}</p>
          </Card>
          <Card className="p-3 border-0 shadow-soft">
            <Package className="w-4 h-4 text-primary mb-1" />
            <p className="text-[11px] text-muted-foreground">Itens</p>
            <p className="text-lg font-extrabold">{totals.units}</p>
          </Card>
          <Card className="p-3 border-0 shadow-soft">
            <DollarSign className="w-4 h-4 text-primary mb-1" />
            <p className="text-[11px] text-muted-foreground">Ticket</p>
            <p className="text-lg font-extrabold">{BRL(ticket)}</p>
          </Card>
          <Card className="p-3 border-0 shadow-soft">
            <Users className="w-4 h-4 text-primary mb-1" />
            <p className="text-[11px] text-muted-foreground">Clientes ativos</p>
            <p className="text-lg font-extrabold">{totalClients}</p>
          </Card>
          <Card className="p-3 border-0 shadow-soft">
            <Users className="w-4 h-4 text-primary mb-1" />
            <p className="text-[11px] text-muted-foreground">Novos</p>
            <p className="text-lg font-extrabold">{newClients}</p>
          </Card>
          <Card className="p-3 border-0 shadow-soft">
            <Award className="w-4 h-4 text-primary mb-1" />
            <p className="text-[11px] text-muted-foreground">Recompra</p>
            <p className="text-lg font-extrabold">{repeatRate.toFixed(0)}%</p>
          </Card>
        </div>

        <Tabs defaultValue="evolution">
          <TabsList className="grid grid-cols-4 h-9">
            <TabsTrigger value="evolution" className="text-xs">Evolução</TabsTrigger>
            <TabsTrigger value="products" className="text-xs">Produtos</TabsTrigger>
            <TabsTrigger value="clients" className="text-xs">Clientes</TabsTrigger>
            <TabsTrigger value="insights" className="text-xs">Insights</TabsTrigger>
          </TabsList>

          <TabsContent value="evolution" className="space-y-3 mt-3">
            <Card className="p-3 border-0 shadow-soft">
              <p className="text-sm font-bold mb-2">Evolução das vendas</p>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={evolution}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="label" fontSize={10} />
                    <YAxis fontSize={10} />
                    <Tooltip formatter={(v: any) => BRL(Number(v))} />
                    <Line type="monotone" dataKey="revenue" stroke="#16a34a" strokeWidth={2} name="Faturamento" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card className="p-3 border-0 shadow-soft">
              <p className="text-sm font-bold mb-2 flex items-center gap-1"><Clock className="w-3 h-3" /> Horários de maior volume</p>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={hourData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="hour" fontSize={9} />
                    <YAxis fontSize={10} />
                    <Tooltip formatter={(v: any) => BRL(Number(v))} />
                    <Bar dataKey="revenue" fill="#059669" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="products" className="space-y-3 mt-3">
            <Card className="p-3 border-0 shadow-soft">
              <p className="text-sm font-bold mb-2">Categorias mais vendidas</p>
              {categoryData.length === 0 ? (
                <p className="text-xs text-muted-foreground">Sem dados no período.</p>
              ) : (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={categoryData} dataKey="value" nameKey="name" outerRadius={80} label>
                        {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v: any) => BRL(Number(v))} />
                      <Legend fontSize={10} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card className="p-3 border-0 shadow-soft">
              <p className="text-sm font-bold mb-2 flex items-center gap-1"><Award className="w-3 h-3 text-primary" /> Mais vendidos</p>
              {topProducts.slice(0, 5).map((p) => (
                <div key={p.id} className="flex justify-between text-sm py-1.5 border-b last:border-0">
                  <span className="truncate">{p.name}</span>
                  <span className="text-muted-foreground shrink-0 ml-2">{p.qty}× · {BRL(p.revenue)}</span>
                </div>
              ))}
              {topProducts.length === 0 && <p className="text-xs text-muted-foreground">—</p>}
            </Card>

            <Card className="p-3 border-0 shadow-soft">
              <p className="text-sm font-bold mb-2 flex items-center gap-1"><TrendingDown className="w-3 h-3 text-destructive" /> Produtos parados</p>
              {stalest.map((p) => (
                <div key={p.id} className="flex justify-between text-sm py-1.5 border-b last:border-0">
                  <span className="truncate">{p.name}</span>
                  <span className="text-muted-foreground shrink-0 ml-2">{p.sold} vendidos</span>
                </div>
              ))}
            </Card>

            <Card className="p-3 border-0 shadow-soft">
              <p className="text-sm font-bold mb-2 flex items-center gap-1"><AlertTriangle className="w-3 h-3 text-destructive" /> Estoque baixo</p>
              {lowStock.length === 0 ? (
                <p className="text-xs text-muted-foreground">Nenhum produto com estoque crítico.</p>
              ) : lowStock.map((p) => (
                <div key={p.id} className="flex justify-between text-sm py-1.5 border-b last:border-0">
                  <span className="truncate">{p.name}</span>
                  <Badge variant={p.stock === 0 ? "destructive" : "secondary"}>{p.stock} un.</Badge>
                </div>
              ))}
            </Card>
          </TabsContent>

          <TabsContent value="clients" className="space-y-3 mt-3">
            <Card className="p-3 border-0 shadow-soft">
              <p className="text-sm font-bold mb-2">Cliente recorrente</p>
              {topClients[0] ? (
                <div>
                  <p className="text-lg font-extrabold">{topClients[0].name}</p>
                  <p className="text-xs text-muted-foreground">{topClients[0].email}</p>
                  <p className="text-sm mt-1">{topClients[0].qty} pedidos · {BRL(topClients[0].revenue)}</p>
                </div>
              ) : <p className="text-xs text-muted-foreground">—</p>}
            </Card>

            <Card className="p-3 border-0 shadow-soft">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[11px] text-muted-foreground">Valor médio / cliente</p>
                  <p className="text-lg font-extrabold">{BRL(avgPerClient)}</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground">Taxa de recompra</p>
                  <p className="text-lg font-extrabold">{repeatRate.toFixed(1)}%</p>
                </div>
              </div>
            </Card>

            <Card className="p-3 border-0 shadow-soft">
              <p className="text-sm font-bold mb-2">Top clientes</p>
              {topClients.slice(0, 10).map((c) => (
                <div key={c.id} className="flex justify-between text-sm py-1.5 border-b last:border-0">
                  <span className="truncate">{c.name}</span>
                  <span className="text-muted-foreground shrink-0 ml-2">{c.qty}× · {BRL(c.revenue)}</span>
                </div>
              ))}
              {topClients.length === 0 && <p className="text-xs text-muted-foreground">Sem pedidos no período.</p>}
            </Card>
          </TabsContent>

          <TabsContent value="insights" className="space-y-3 mt-3">
            <Card className="p-3 border-0 shadow-soft">
              <p className="text-sm font-bold mb-2">Comparativo</p>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span>Faturamento atual</span><b>{BRL(totals.revenue)}</b></div>
                <div className="flex justify-between"><span>Período anterior</span><b>{BRL(prevRevenue)}</b></div>
                <div className={`flex justify-between font-bold ${growth >= 0 ? "text-primary" : "text-destructive"}`}>
                  <span>Variação</span><span>{PCT(growth)}</span>
                </div>
              </div>
            </Card>
            <Card className="p-3 border-0 shadow-soft">
              <p className="text-sm font-bold mb-2">Faturamento por categoria</p>
              {categoryData.length === 0 ? (
                <p className="text-xs text-muted-foreground">—</p>
              ) : categoryData.sort((a, b) => b.value - a.value).map((c) => (
                <div key={c.name} className="flex justify-between text-sm py-1.5 border-b last:border-0">
                  <span>{c.name}</span><b>{BRL(c.value)}</b>
                </div>
              ))}
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
