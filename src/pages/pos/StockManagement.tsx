import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { initialProducts, Product } from "@/data/mockData";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Plus, Edit, Trash2, Package, AlertTriangle, ArrowUpDown, Search, DollarSign, CalendarClock, Bell,
} from "lucide-react";
import { getPosSettings, getExpiryStatus, daysUntilExpiry } from "@/lib/posSettings";

const CUR = "M";
const LOW_STOCK_THRESHOLD = 10;

interface StockAdjustment {
  id: string;
  productId: string;
  productName: string;
  type: "in" | "out" | "adjustment";
  quantity: number;
  reason: string;
  date: string;
  previousStock: number;
  newStock: number;
}

const StockManagement = () => {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"name" | "stock" | "price">("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustProduct, setAdjustProduct] = useState<Product | null>(null);
  const [adjustForm, setAdjustForm] = useState({ type: "in" as "in" | "out" | "adjustment", quantity: "", reason: "" });

  const [history, setHistory] = useState<StockAdjustment[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);

  const categories = [...new Set(products.map((p) => p.category))];

  const filtered = products
    .filter((p) => p.name.toLowerCase().includes(search.toLowerCase()) || p.sku.toLowerCase().includes(search.toLowerCase()))
    .filter((p) => categoryFilter === "all" || p.category === categoryFilter)
    .filter((p) => {
      if (stockFilter === "low") return p.stock <= LOW_STOCK_THRESHOLD && p.stock > 0;
      if (stockFilter === "out") return p.stock === 0;
      if (stockFilter === "in") return p.stock > LOW_STOCK_THRESHOLD;
      return true;
    })
    .sort((a, b) => {
      const mul = sortDir === "asc" ? 1 : -1;
      if (sortBy === "name") return a.name.localeCompare(b.name) * mul;
      if (sortBy === "stock") return (a.stock - b.stock) * mul;
      return (a.price - b.price) * mul;
    });

  const totalValue = products.reduce((s, p) => s + p.price * p.stock, 0);
  const lowStockCount = products.filter((p) => p.stock <= LOW_STOCK_THRESHOLD && p.stock > 0).length;
  const outOfStockCount = products.filter((p) => p.stock === 0).length;

  const warnDays = getPosSettings().expiryWarningDays;
  const expiringSoon = products.filter((p) => getExpiryStatus(p.expiryDate, warnDays) === "warning");
  const expired = products.filter((p) => getExpiryStatus(p.expiryDate, warnDays) === "expired");

  const openAdjust = (p: Product) => {
    setAdjustProduct(p);
    setAdjustForm({ type: "in", quantity: "", reason: "" });
    setAdjustOpen(true);
  };

  const handleAdjust = () => {
    if (!adjustProduct || !adjustForm.quantity) return;
    const qty = parseInt(adjustForm.quantity);
    if (isNaN(qty) || qty <= 0) return;

    const previousStock = adjustProduct.stock;
    let newStock = previousStock;
    if (adjustForm.type === "in") newStock = previousStock + qty;
    else if (adjustForm.type === "out") newStock = Math.max(0, previousStock - qty);
    else newStock = qty;

    setProducts((prev) =>
      prev.map((p) => (p.id === adjustProduct.id ? { ...p, stock: newStock } : p))
    );

    setHistory((prev) => [
      {
        id: String(Date.now()),
        productId: adjustProduct.id,
        productName: adjustProduct.name,
        type: adjustForm.type,
        quantity: qty,
        reason: adjustForm.reason || "Manual adjustment",
        date: new Date().toLocaleString(),
        previousStock,
        newStock,
      },
      ...prev,
    ]);

    setAdjustOpen(false);
  };

  const toggleSort = (col: "name" | "stock" | "price") => {
    if (sortBy === col) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortBy(col); setSortDir("asc"); }
  };

  const getStockBadge = (stock: number) => {
    if (stock === 0) return <Badge variant="destructive">Out of Stock</Badge>;
    if (stock <= LOW_STOCK_THRESHOLD) return <Badge variant="outline" className="text-warning border-warning/30">Low Stock</Badge>;
    return <Badge variant="outline" className="text-success border-success/30">In Stock</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Stock Management</h1>
          <p className="text-muted-foreground">Track and manage your inventory levels.</p>
        </div>
        <Button variant="outline" onClick={() => setHistoryOpen(true)}>
          <ArrowUpDown className="h-4 w-4 mr-1" /> Adjustment History
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-l-4 border-l-primary bg-primary/5">
          <CardContent className="p-4 text-center">
            <Package className="h-8 w-8 mx-auto text-primary mb-2" />
            <p className="text-xs text-muted-foreground">Total Products</p>
            <p className="text-2xl font-bold text-primary">{products.length}</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-success bg-success/5">
          <CardContent className="p-4 text-center">
            <DollarSign className="h-8 w-8 mx-auto text-success mb-2" />
            <p className="text-xs text-muted-foreground">Inventory Value</p>
            <p className="text-2xl font-bold text-success">{CUR} {totalValue.toFixed(2)}</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-warning bg-warning/5">
          <CardContent className="p-4 text-center">
            <AlertTriangle className="h-8 w-8 mx-auto text-warning mb-2" />
            <p className="text-xs text-muted-foreground">Low Stock Items</p>
            <p className="text-2xl font-bold text-warning">{lowStockCount}</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-destructive bg-destructive/5">
          <CardContent className="p-4 text-center">
            <Package className="h-8 w-8 mx-auto text-destructive mb-2" />
            <p className="text-xs text-muted-foreground">Out of Stock</p>
            <p className="text-2xl font-bold text-destructive">{outOfStockCount}</p>
          </CardContent>
        </Card>
      </div>

      {/* Expiry Notification Banner */}
      {(expired.length > 0 || expiringSoon.length > 0) && (
        <Card className="border-l-4 border-l-warning bg-warning/5">
          <CardContent className="p-4 flex items-start gap-3">
            <Bell className="h-5 w-5 text-warning shrink-0 mt-0.5" />
            <div className="flex-1 space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-semibold text-sm">Stock Expiry Alerts</p>
                {expired.length > 0 && <Badge variant="destructive">{expired.length} expired</Badge>}
                {expiringSoon.length > 0 && <Badge variant="outline" className="text-warning border-warning/40">{expiringSoon.length} expiring within {warnDays} days</Badge>}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[...expired, ...expiringSoon].slice(0, 8).map((p) => (
                  <Badge key={p.id} variant="outline" className="text-[10px]">
                    {p.name} • {p.expiryDate}
                  </Badge>
                ))}
                {(expired.length + expiringSoon.length) > 8 && (
                  <span className="text-xs text-muted-foreground">+{(expired.length + expiringSoon.length) - 8} more</span>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search by name or SKU..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Category" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={stockFilter} onValueChange={setStockFilter}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Stock Level" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Levels</SelectItem>
            <SelectItem value="in">In Stock</SelectItem>
            <SelectItem value="low">Low Stock</SelectItem>
            <SelectItem value="out">Out of Stock</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Stock Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="cursor-pointer" onClick={() => toggleSort("name")}>
                  Product {sortBy === "name" && (sortDir === "asc" ? "↑" : "↓")}
                </TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="cursor-pointer text-right" onClick={() => toggleSort("price")}>
                  Price {sortBy === "price" && (sortDir === "asc" ? "↑" : "↓")}
                </TableHead>
                <TableHead className="cursor-pointer text-right" onClick={() => toggleSort("stock")}>
                  Stock {sortBy === "stock" && (sortDir === "asc" ? "↑" : "↓")}
                </TableHead>
                <TableHead className="text-right">Value</TableHead>
                <TableHead>Status</TableHead>
                <TableHead><CalendarClock className="h-3.5 w-3.5 inline mr-1" />Expiry</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((p) => {
                const exStatus = getExpiryStatus(p.expiryDate, warnDays);
                return (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell className="text-muted-foreground">{p.sku}</TableCell>
                    <TableCell>{p.category}</TableCell>
                    <TableCell className="text-right">{CUR} {p.price.toFixed(2)}</TableCell>
                    <TableCell className="text-right font-semibold">{p.stock}</TableCell>
                    <TableCell className="text-right">{CUR} {(p.price * p.stock).toFixed(2)}</TableCell>
                    <TableCell>{getStockBadge(p.stock)}</TableCell>
                    <TableCell>
                      {p.expiryDate ? (
                        <div className="text-xs">
                          <div>{p.expiryDate}</div>
                          {exStatus === "expired" && <Badge variant="destructive" className="text-[10px] mt-0.5">Expired</Badge>}
                          {exStatus === "warning" && <Badge variant="outline" className="text-[10px] mt-0.5 text-warning border-warning/40">{daysUntilExpiry(p.expiryDate)}d left</Badge>}
                          {exStatus === "ok" && <span className="text-muted-foreground text-[10px]">{daysUntilExpiry(p.expiryDate)}d</span>}
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-xs">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => openAdjust(p)}>
                        <Edit className="h-3 w-3 mr-1" /> Adjust
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {filtered.length === 0 && (
                <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">No products found.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Adjust Stock Dialog */}
      <Dialog open={adjustOpen} onOpenChange={setAdjustOpen}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto" onOpenAutoFocus={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>Adjust Stock — {adjustProduct?.name}</DialogTitle>
            <DialogDescription>Current stock: {adjustProduct?.stock} units</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="space-y-1">
              <Label>Adjustment Type</Label>
              <Select value={adjustForm.type} onValueChange={(v) => setAdjustForm({ ...adjustForm, type: v as any })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="in">Stock In (Add)</SelectItem>
                  <SelectItem value="out">Stock Out (Remove)</SelectItem>
                  <SelectItem value="adjustment">Set Exact Count</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Quantity</Label>
              <Input type="number" min="0" value={adjustForm.quantity} onChange={(e) => setAdjustForm({ ...adjustForm, quantity: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Reason</Label>
              <Input value={adjustForm.reason} onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })} placeholder="e.g. Restock, Damaged, Count correction" />
            </div>
          </div>
          <DialogFooter><Button onClick={handleAdjust}>Apply Adjustment</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* History Dialog */}
      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-w-2xl max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Stock Adjustment History</DialogTitle>
            <DialogDescription>Recent stock changes and adjustments.</DialogDescription>
          </DialogHeader>
          {history.length === 0 ? (
            <p className="text-center text-muted-foreground py-6">No adjustments recorded yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Before</TableHead>
                  <TableHead className="text-right">After</TableHead>
                  <TableHead>Reason</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((h) => (
                  <TableRow key={h.id}>
                    <TableCell className="text-xs">{h.date}</TableCell>
                    <TableCell>{h.productName}</TableCell>
                    <TableCell>
                      <Badge variant={h.type === "in" ? "default" : h.type === "out" ? "destructive" : "outline"}>
                        {h.type === "in" ? "Stock In" : h.type === "out" ? "Stock Out" : "Set"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">{h.quantity}</TableCell>
                    <TableCell className="text-right">{h.previousStock}</TableCell>
                    <TableCell className="text-right font-semibold">{h.newStock}</TableCell>
                    <TableCell className="text-xs">{h.reason}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default StockManagement;
