import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import {
  TrendingUp, TrendingDown, DollarSign, ShoppingBag, ReceiptText, Eye, Search, Calendar,
} from "lucide-react";

const CUR = "M";

interface SaleItem {
  productName: string;
  qty: number;
  unitPrice: number;
  discount: number;
  total: number;
}

interface SaleRecord {
  id: string;
  date: string;
  items: SaleItem[];
  subtotal: number;
  discountTotal: number;
  tax: number;
  total: number;
  paymentMethod: string;
}

// Demo data
const demoSales: SaleRecord[] = [
  {
    id: "S001", date: "2026-02-24 09:15",
    items: [
      { productName: "Wireless Mouse", qty: 2, unitPrice: 29.99, discount: 0, total: 59.98 },
      { productName: "USB Keyboard", qty: 1, unitPrice: 49.99, discount: 10, total: 44.99 },
    ],
    subtotal: 104.97, discountTotal: 5.00, tax: 14.99, total: 114.96, paymentMethod: "Cash",
  },
  {
    id: "S002", date: "2026-02-24 10:30",
    items: [
      { productName: "Desk Lamp", qty: 3, unitPrice: 24.99, discount: 0, total: 74.97 },
    ],
    subtotal: 74.97, discountTotal: 0, tax: 11.25, total: 86.22, paymentMethod: "Card",
  },
  {
    id: "S003", date: "2026-02-24 11:45",
    items: [
      { productName: "Headset Pro", qty: 1, unitPrice: 79.99, discount: 5, total: 75.99 },
      { productName: "Webcam HD", qty: 1, unitPrice: 59.99, discount: 0, total: 59.99 },
    ],
    subtotal: 135.98, discountTotal: 4.00, tax: 19.80, total: 151.78, paymentMethod: "Cash",
  },
  {
    id: "S004", date: "2026-02-23 14:20",
    items: [
      { productName: "Notebook Pack", qty: 5, unitPrice: 12.99, discount: 0, total: 64.95 },
      { productName: "Pen Set", qty: 10, unitPrice: 8.99, discount: 15, total: 76.42 },
    ],
    subtotal: 141.37, discountTotal: 13.49, tax: 19.18, total: 147.06, paymentMethod: "Cash",
  },
  {
    id: "S005", date: "2026-02-23 16:00",
    items: [
      { productName: "Monitor Stand", qty: 2, unitPrice: 39.99, discount: 0, total: 79.98 },
    ],
    subtotal: 79.98, discountTotal: 0, tax: 12.00, total: 91.98, paymentMethod: "Card",
  },
];

const SalesTracker = () => {
  const [sales] = useState<SaleRecord[]>(demoSales);
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("all");
  const [detailSale, setDetailSale] = useState<SaleRecord | null>(null);

  const todayStr = new Date().toISOString().slice(0, 10);
  const yesterdayStr = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  const filteredSales = sales
    .filter((s) => {
      if (dateFilter === "today") return s.date.startsWith(todayStr);
      if (dateFilter === "yesterday") return s.date.startsWith(yesterdayStr);
      return true;
    })
    .filter((s) =>
      s.id.toLowerCase().includes(search.toLowerCase()) ||
      s.items.some((i) => i.productName.toLowerCase().includes(search.toLowerCase()))
    );

  const totalRevenue = filteredSales.reduce((s, r) => s + r.total, 0);
  const totalTax = filteredSales.reduce((s, r) => s + r.tax, 0);
  const totalDiscount = filteredSales.reduce((s, r) => s + r.discountTotal, 0);
  const totalTransactions = filteredSales.length;
  const avgTransaction = totalTransactions > 0 ? totalRevenue / totalTransactions : 0;

  // Top products
  const productMap = new Map<string, { qty: number; revenue: number }>();
  filteredSales.forEach((s) =>
    s.items.forEach((i) => {
      const existing = productMap.get(i.productName) || { qty: 0, revenue: 0 };
      productMap.set(i.productName, { qty: existing.qty + i.qty, revenue: existing.revenue + i.total });
    })
  );
  const topProducts = [...productMap.entries()]
    .sort((a, b) => b[1].revenue - a[1].revenue)
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Sales Tracker</h1>
        <p className="text-muted-foreground">Monitor sales performance, revenue, and trends.</p>
      </div>

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardContent className="p-4 text-center">
            <DollarSign className="h-6 w-6 mx-auto text-primary mb-1" />
            <p className="text-xs text-muted-foreground">Total Revenue</p>
            <p className="text-xl font-bold">{CUR} {totalRevenue.toFixed(2)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <ShoppingBag className="h-6 w-6 mx-auto text-primary mb-1" />
            <p className="text-xs text-muted-foreground">Transactions</p>
            <p className="text-xl font-bold">{totalTransactions}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <TrendingUp className="h-6 w-6 mx-auto text-green-500 mb-1" />
            <p className="text-xs text-muted-foreground">Avg Transaction</p>
            <p className="text-xl font-bold">{CUR} {avgTransaction.toFixed(2)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground">Tax Collected</p>
            <p className="text-xl font-bold">{CUR} {totalTax.toFixed(2)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <TrendingDown className="h-6 w-6 mx-auto text-destructive mb-1" />
            <p className="text-xs text-muted-foreground">Discounts Given</p>
            <p className="text-xl font-bold">-{CUR} {totalDiscount.toFixed(2)}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Sales List */}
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
                    <TableHead>Sale ID</TableHead>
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
                      <TableCell className="font-mono text-sm">{s.id}</TableCell>
                      <TableCell className="text-sm">{s.date}</TableCell>
                      <TableCell>{s.items.length} item{s.items.length > 1 ? "s" : ""}</TableCell>
                      <TableCell><Badge variant="outline">{s.paymentMethod}</Badge></TableCell>
                      <TableCell className="text-right font-semibold">{CUR} {s.total.toFixed(2)}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" onClick={() => setDetailSale(s)}>
                          <Eye className="h-3 w-3 mr-1" /> View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredSales.length === 0 && (
                    <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No sales found.</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        {/* Top Products */}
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

      {/* Sale Detail Dialog */}
      <Dialog open={!!detailSale} onOpenChange={() => setDetailSale(null)}>
        <DialogContent className="max-w-md max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><ReceiptText className="h-5 w-5" /> Sale {detailSale?.id}</DialogTitle>
            <DialogDescription>{detailSale?.date}</DialogDescription>
          </DialogHeader>
          {detailSale && (
            <div className="space-y-3">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detailSale.items.map((item, i) => (
                    <TableRow key={i}>
                      <TableCell>{item.productName}</TableCell>
                      <TableCell className="text-right">{item.qty}</TableCell>
                      <TableCell className="text-right">{CUR} {item.unitPrice.toFixed(2)}</TableCell>
                      <TableCell className="text-right">{CUR} {item.total.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="border-t pt-2 space-y-1 text-sm">
                <div className="flex justify-between"><span>Subtotal</span><span>{CUR} {detailSale.subtotal.toFixed(2)}</span></div>
                {detailSale.discountTotal > 0 && (
                  <div className="flex justify-between text-muted-foreground"><span>Discount</span><span>-{CUR} {detailSale.discountTotal.toFixed(2)}</span></div>
                )}
                <div className="flex justify-between"><span>Tax (15%)</span><span>{CUR} {detailSale.tax.toFixed(2)}</span></div>
                <div className="flex justify-between font-bold text-base border-t pt-1"><span>Total</span><span>{CUR} {detailSale.total.toFixed(2)}</span></div>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Payment</span>
                <Badge variant="outline">{detailSale.paymentMethod}</Badge>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SalesTracker;
