import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Eye, Search, Loader2, ArrowLeft } from "lucide-react";
import { useSales, type SaleRecord } from "@/hooks/useSales";
import SalesSummaryCards from "@/components/pos/SalesSummaryCards";
import SaleDetailDialog from "@/components/pos/SaleDetailDialog";
import { useSystemSettings } from "@/context/SystemSettingsContext";

const SalesTracker = () => {
  const navigate = useNavigate();
  const { settings } = useSystemSettings();
  const CUR = settings.currencySymbol;
  const { data: sales = [], isLoading } = useSales();
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("all");
  const [detailSale, setDetailSale] = useState<SaleRecord | null>(null);

  const todayStr = new Date().toISOString().slice(0, 10);
  const yesterdayStr = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  const filteredSales = useMemo(() => {
    return sales
      .filter((s) => {
        if (dateFilter === "today") return s.sale_date.startsWith(todayStr);
        if (dateFilter === "yesterday") return s.sale_date.startsWith(yesterdayStr);
        return true;
      })
      .filter((s) =>
        s.sale_number.toLowerCase().includes(search.toLowerCase()) ||
        s.items.some((i) => i.product_name.toLowerCase().includes(search.toLowerCase()))
      );
  }, [sales, dateFilter, search, todayStr, yesterdayStr]);

  const totalRevenue = filteredSales.reduce((s, r) => s + r.total, 0);
  const totalTax = filteredSales.reduce((s, r) => s + r.tax, 0);
  const totalDiscount = filteredSales.reduce((s, r) => s + r.discount_total, 0);
  const totalTransactions = filteredSales.length;
  const avgTransaction = totalTransactions > 0 ? totalRevenue / totalTransactions : 0;

  const topProducts = useMemo(() => {
    const productMap = new Map<string, { qty: number; revenue: number }>();
    filteredSales.forEach((s) =>
      s.items.forEach((i) => {
        const existing = productMap.get(i.product_name) || { qty: 0, revenue: 0 };
        productMap.set(i.product_name, { qty: existing.qty + i.quantity, revenue: existing.revenue + i.total });
      })
    );
    return [...productMap.entries()].sort((a, b) => b[1].revenue - a[1].revenue).slice(0, 5);
  }, [filteredSales]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Sales Tracker</h1>
          <p className="text-muted-foreground">Monitor sales performance, revenue, and trends.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => navigate("/pos")} className="gap-1.5">
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
      </div>

      <SalesSummaryCards
        totalRevenue={totalRevenue}
        totalTransactions={totalTransactions}
        avgTransaction={avgTransaction}
        totalTax={totalTax}
        totalDiscount={totalDiscount}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search sales..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
            <Select value={dateFilter} onValueChange={setDateFilter}>
              <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="yesterday">Yesterday</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Sale #</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Items</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSales.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="font-mono text-sm">{s.sale_number || s.id.slice(0, 8)}</TableCell>
                      <TableCell className="text-sm">{new Date(s.sale_date).toLocaleString()}</TableCell>
                      <TableCell>{s.items.length} item{s.items.length !== 1 ? "s" : ""}</TableCell>
                      <TableCell><Badge variant="outline">{s.payment_method}</Badge></TableCell>
                      <TableCell className="text-right font-semibold">{CUR} {s.total.toFixed(2)}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" onClick={() => setDetailSale(s)}>
                          <Eye className="h-3 w-3 mr-1" /> View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredSales.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        No sales found.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="text-lg">Top Selling Products</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {topProducts.length === 0 && <p className="text-sm text-muted-foreground">No data yet.</p>}
            {topProducts.map(([name, data], i) => (
              <div key={name} className="flex items-center justify-between py-2 border-b last:border-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-muted-foreground w-5">#{i + 1}</span>
                  <div>
                    <p className="text-sm font-medium">{name}</p>
                    <p className="text-xs text-muted-foreground">{data.qty} units sold</p>
                  </div>
                </div>
                <span className="text-sm font-semibold">{CUR} {data.revenue.toFixed(2)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <SaleDetailDialog sale={detailSale} onClose={() => setDetailSale(null)} />
    </div>
  );
};

export default SalesTracker;
