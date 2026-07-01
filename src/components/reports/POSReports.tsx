import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from "recharts";
import { ShoppingCart, DollarSign, TrendingUp, Receipt, CalendarIcon, Loader2 } from "lucide-react";
import { useSales } from "@/hooks/useSales";
import { format, startOfDay, endOfDay, startOfMonth, endOfMonth, startOfYear, endOfYear, eachDayOfInterval, eachMonthOfInterval, isWithinInterval } from "date-fns";
import { cn } from "@/lib/utils";

type RangeMode = "today" | "month" | "year" | "custom";

const COLORS = ["hsl(var(--primary))", "hsl(var(--success))", "hsl(var(--warning))", "hsl(var(--info))", "hsl(var(--accent))"];
const CUR = "M";

const POSReports = () => {
  const { data: sales = [], isLoading } = useSales();
  const [mode, setMode] = useState<RangeMode>("month");
  const [customFrom, setCustomFrom] = useState<Date | undefined>();
  const [customTo, setCustomTo] = useState<Date | undefined>();

  const { start, end } = useMemo(() => {
    const now = new Date();
    if (mode === "today") return { start: startOfDay(now), end: endOfDay(now) };
    if (mode === "month") return { start: startOfMonth(now), end: endOfMonth(now) };
    if (mode === "year") return { start: startOfYear(now), end: endOfYear(now) };
    return { start: customFrom ? startOfDay(customFrom) : startOfMonth(now), end: customTo ? endOfDay(customTo) : endOfDay(now) };
  }, [mode, customFrom, customTo]);

  const filtered = useMemo(() =>
    sales.filter(s => {
      const d = new Date(s.sale_date);
      return isWithinInterval(d, { start, end });
    }), [sales, start, end]);

  const totalRevenue = filtered.reduce((a, s) => a + s.total, 0);
  const totalTax = filtered.reduce((a, s) => a + s.tax, 0);
  const totalDiscount = filtered.reduce((a, s) => a + s.discount_total, 0);
  const totalTransactions = filtered.length;
  const avgTransaction = totalTransactions > 0 ? totalRevenue / totalTransactions : 0;

  // Revenue over time chart data
  const revenueOverTime = useMemo(() => {
    if (mode === "year") {
      const months = eachMonthOfInterval({ start, end });
      return months.map(m => {
        const mStart = startOfMonth(m);
        const mEnd = endOfMonth(m);
        const rev = filtered.filter(s => isWithinInterval(new Date(s.sale_date), { start: mStart, end: mEnd })).reduce((a, s) => a + s.total, 0);
        const count = filtered.filter(s => isWithinInterval(new Date(s.sale_date), { start: mStart, end: mEnd })).length;
        return { label: format(m, "MMM"), revenue: Math.round(rev * 100) / 100, transactions: count };
      });
    }
    const days = eachDayOfInterval({ start, end });
    // Limit to 31 days max for readability
    const sliced = days.slice(-31);
    return sliced.map(d => {
      const dStart = startOfDay(d);
      const dEnd = endOfDay(d);
      const rev = filtered.filter(s => isWithinInterval(new Date(s.sale_date), { start: dStart, end: dEnd })).reduce((a, s) => a + s.total, 0);
      const count = filtered.filter(s => isWithinInterval(new Date(s.sale_date), { start: dStart, end: dEnd })).length;
      return { label: format(d, "dd MMM"), revenue: Math.round(rev * 100) / 100, transactions: count };
    });
  }, [filtered, mode, start, end]);

  // Payment method breakdown
  const paymentBreakdown = useMemo(() => {
    const map = new Map<string, { count: number; total: number }>();
    filtered.forEach(s => {
      const ex = map.get(s.payment_method) || { count: 0, total: 0 };
      map.set(s.payment_method, { count: ex.count + 1, total: ex.total + s.total });
    });
    return [...map.entries()].map(([name, d]) => ({ name, value: Math.round(d.total * 100) / 100, count: d.count }));
  }, [filtered]);

  // Top products
  const topProducts = useMemo(() => {
    const map = new Map<string, { qty: number; revenue: number }>();
    filtered.forEach(s => s.items.forEach(i => {
      const ex = map.get(i.product_name) || { qty: 0, revenue: 0 };
      map.set(i.product_name, { qty: ex.qty + i.quantity, revenue: ex.revenue + i.total });
    }));
    return [...map.entries()].sort((a, b) => b[1].revenue - a[1].revenue).slice(0, 10).map(([name, d]) => ({ name, qty: d.qty, revenue: Math.round(d.revenue * 100) / 100 }));
  }, [filtered]);

  if (isLoading) {
    return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  }

  return (
    <div className="space-y-4">
      {/* Date range selector */}
      <div className="flex flex-wrap items-center gap-3">
        <Select value={mode} onValueChange={(v) => setMode(v as RangeMode)}>
          <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="today">Today</SelectItem>
            <SelectItem value="month">This Month</SelectItem>
            <SelectItem value="year">This Year</SelectItem>
            <SelectItem value="custom">Custom Range</SelectItem>
          </SelectContent>
        </Select>

        {mode === "custom" && (
          <div className="flex items-center gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className={cn("w-[130px] justify-start text-left font-normal", !customFrom && "text-muted-foreground")}>
                  <CalendarIcon className="mr-2 h-3 w-3" />
                  {customFrom ? format(customFrom, "dd MMM yyyy") : "From"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar mode="single" selected={customFrom} onSelect={setCustomFrom} initialFocus className="p-3 pointer-events-auto" />
              </PopoverContent>
            </Popover>
            <span className="text-muted-foreground text-sm">to</span>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className={cn("w-[130px] justify-start text-left font-normal", !customTo && "text-muted-foreground")}>
                  <CalendarIcon className="mr-2 h-3 w-3" />
                  {customTo ? format(customTo, "dd MMM yyyy") : "To"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar mode="single" selected={customTo} onSelect={setCustomTo} initialFocus className="p-3 pointer-events-auto" />
              </PopoverContent>
            </Popover>
          </div>
        )}

        <Badge variant="outline" className="ml-auto text-muted-foreground">
          {format(start, "dd MMM yyyy")} — {format(end, "dd MMM yyyy")}
        </Badge>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 md:grid-cols-5">
        {[
          { label: "Revenue", value: `${CUR} ${totalRevenue.toFixed(2)}`, icon: DollarSign, color: "text-success" },
          { label: "Transactions", value: totalTransactions, icon: ShoppingCart, color: "text-primary" },
          { label: "Avg. Sale", value: `${CUR} ${avgTransaction.toFixed(2)}`, icon: TrendingUp, color: "text-info" },
          { label: "Tax Collected", value: `${CUR} ${totalTax.toFixed(2)}`, icon: Receipt, color: "text-warning" },
          { label: "Discounts", value: `${CUR} ${totalDiscount.toFixed(2)}`, icon: DollarSign, color: "text-destructive" },
        ].map(s => (
          <Card key={s.label}>
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm text-muted-foreground">{s.label}</CardTitle>
              <s.icon className={cn("h-5 w-5", s.color)} />
            </CardHeader>
            <CardContent>
              <div className={cn("text-2xl font-bold", s.color)}>{s.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Revenue Trend</CardTitle></CardHeader>
          <CardContent>
            {revenueOverTime.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={revenueOverTime}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" fontSize={11} />
                  <YAxis fontSize={11} />
                  <Tooltip formatter={(v: number) => `${CUR} ${v.toFixed(2)}`} />
                  <Line type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-muted-foreground py-8">No data for this period.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Payment Methods</CardTitle></CardHeader>
          <CardContent className="flex justify-center">
            {paymentBreakdown.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie data={paymentBreakdown} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, value }) => `${name}: ${CUR}${value}`}>
                    {paymentBreakdown.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => `${CUR} ${v.toFixed(2)}`} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-muted-foreground py-8">No data for this period.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Transactions per period bar chart */}
      {revenueOverTime.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Transactions Over Time</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={revenueOverTime}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" fontSize={11} />
                <YAxis fontSize={11} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="transactions" fill="hsl(var(--info))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Top products table */}
      <Card>
        <CardHeader><CardTitle>Top Selling Products</CardTitle></CardHeader>
        <CardContent>
          {topProducts.length > 0 ? (
            <div className="rounded-md border overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead className="text-center">Qty Sold</TableHead>
                    <TableHead className="text-right">Revenue</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topProducts.map((p, i) => (
                    <TableRow key={p.name}>
                      <TableCell className="font-bold text-muted-foreground">{i + 1}</TableCell>
                      <TableCell className="font-medium">{p.name}</TableCell>
                      <TableCell className="text-center">{p.qty}</TableCell>
                      <TableCell className="text-right font-semibold text-success">{CUR} {p.revenue.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-8">No sales data for this period.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default POSReports;
