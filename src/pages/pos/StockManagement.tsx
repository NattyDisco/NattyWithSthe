import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useProducts, Product, ProductInput } from "@/hooks/useProducts";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Plus, Edit, Trash2, Package, AlertTriangle, ArrowUpDown, Search, DollarSign, CalendarClock, Bell, Tag, ArrowLeft,
} from "lucide-react";
import { getPosSettings, getExpiryStatus, daysUntilExpiry } from "@/lib/posSettings";
import { useEmployees } from "@/context/EmployeeContext";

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

const emptyForm: ProductInput = {
  name: "", price: 0, stock: 0, category: "", sku: "",
  manufacturingDate: "", expiryDate: "",
};

const StockManagement = () => {
  const { companyId } = useEmployees();
  const navigate = useNavigate();
  const { products, loading, addProduct, updateProduct, deleteProduct, setStock } = useProducts(companyId);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"name" | "stock" | "price">("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  // Add/Edit product dialog
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductInput>(emptyForm);
  const [saving, setSaving] = useState(false);

  // Quick price edit
  const [priceDialogOpen, setPriceDialogOpen] = useState(false);
  const [priceTarget, setPriceTarget] = useState<Product | null>(null);
  const [newPrice, setNewPrice] = useState("");

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  // Stock adjust
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustProduct, setAdjustProduct] = useState<Product | null>(null);
  const [adjustForm, setAdjustForm] = useState({ type: "in" as "in" | "out" | "adjustment", quantity: "", reason: "" });

  const [history, setHistory] = useState<StockAdjustment[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);

  const categories = [...new Set(products.map((p) => p.category).filter(Boolean))];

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

  const openAdd = () => {
    setEditingProduct(null);
    setForm(emptyForm);
    setProductDialogOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditingProduct(p);
    setForm({
      name: p.name,
      price: p.price,
      stock: p.stock,
      category: p.category,
      sku: p.sku,
      manufacturingDate: p.manufacturingDate ?? "",
      expiryDate: p.expiryDate ?? "",
    });
    setProductDialogOpen(true);
  };

  const handleSaveProduct = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    const result = editingProduct
      ? await updateProduct(editingProduct.id, form)
      : await addProduct(form);
    setSaving(false);
    if (result) {
      setProductDialogOpen(false);
      setEditingProduct(null);
      setForm(emptyForm);
    }
  };

  const openPriceEdit = (p: Product) => {
    setPriceTarget(p);
    setNewPrice(String(p.price));
    setPriceDialogOpen(true);
  };

  const handleSavePrice = async () => {
    if (!priceTarget) return;
    const value = parseFloat(newPrice);
    if (isNaN(value) || value < 0) return;
    const ok = await updateProduct(priceTarget.id, { price: value });
    if (ok) setPriceDialogOpen(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const ok = await deleteProduct(deleteTarget.id);
    if (ok) setDeleteTarget(null);
  };

  const openAdjust = (p: Product) => {
    setAdjustProduct(p);
    setAdjustForm({ type: "in", quantity: "", reason: "" });
    setAdjustOpen(true);
  };

  const handleAdjust = async () => {
    if (!adjustProduct || !adjustForm.quantity) return;
    const qty = parseInt(adjustForm.quantity);
    if (isNaN(qty) || qty <= 0) return;

    const previousStock = adjustProduct.stock;
    let newStock = previousStock;
    if (adjustForm.type === "in") newStock = previousStock + qty;
    else if (adjustForm.type === "out") newStock = Math.max(0, previousStock - qty);
    else newStock = qty;

    const updated = await setStock(adjustProduct.id, newStock);
    if (!updated) return;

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
            <p className="text-muted-foreground">Add, edit, price and manage your inventory.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate("/pos")} className="gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
            <Button variant="outline" onClick={() => setHistoryOpen(true)}>
            <ArrowUpDown className="h-4 w-4 mr-1" /> History
          </Button>
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4 mr-1" /> Add Product
          </Button>
        </div>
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
              {loading && (
                <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">Loading products...</TableCell></TableRow>
              )}
              {!loading && filtered.map((p) => {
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
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openPriceEdit(p)} title="Change price">
                          <Tag className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => openAdjust(p)} title="Adjust stock">
                          <ArrowUpDown className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => openEdit(p)} title="Edit">
                          <Edit className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(p)} title="Delete" className="text-destructive hover:text-destructive">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {!loading && filtered.length === 0 && (
                <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">No products found.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add/Edit Product Dialog */}
      <Dialog open={productDialogOpen} onOpenChange={setProductDialogOpen}>
        <DialogContent className="max-w-2xl" onOpenAutoFocus={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>{editingProduct ? "Edit Product" : "Add Product"}</DialogTitle>
            <DialogDescription>
              {editingProduct ? "Update product details below." : "Enter the new product details."}
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto min-h-0">
            <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1 sm:col-span-2">
              <Label>Name *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Product name" />
            </div>
            <div className="space-y-1">
              <Label>SKU</Label>
              <Input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="e.g. WM-001" />
            </div>
            <div className="space-y-1">
              <Label>Category</Label>
              <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="e.g. Electronics" />
            </div>
            <div className="space-y-1">
              <Label>Price ({CUR})</Label>
              <Input type="number" min="0" step="0.01" value={form.price}
                onChange={(e) => setForm({ ...form, price: parseFloat(e.target.value) || 0 })} />
            </div>
            <div className="space-y-1">
              <Label>Stock</Label>
              <Input type="number" min="0" value={form.stock}
                onChange={(e) => setForm({ ...form, stock: parseInt(e.target.value) || 0 })} />
            </div>
            <div className="space-y-1">
              <Label>Manufacturing Date</Label>
              <Input type="date" value={form.manufacturingDate ?? ""}
                onChange={(e) => setForm({ ...form, manufacturingDate: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Expiry Date</Label>
              <Input type="date" value={form.expiryDate ?? ""}
                onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} />
             </div>
           </div>
           </div>
           <DialogFooter>
             <Button variant="outline" onClick={() => setProductDialogOpen(false)} className="h-10">Cancel</Button>
             <Button onClick={handleSaveProduct} disabled={saving || !form.name.trim()} className="h-10">
               {saving ? "Saving..." : editingProduct ? "Save Changes" : "Add Product"}
             </Button>
           </DialogFooter>
         </DialogContent>
      </Dialog>

      {/* Quick Price Edit Dialog */}
      <Dialog open={priceDialogOpen} onOpenChange={setPriceDialogOpen}>
        <DialogContent className="max-w-sm" onOpenAutoFocus={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>Change Price — {priceTarget?.name}</DialogTitle>
            <DialogDescription>Current price: {CUR} {priceTarget?.price.toFixed(2)}</DialogDescription>
          </DialogHeader>
          <div className="space-y-1">
            <Label>New Price ({CUR})</Label>
            <Input type="number" min="0" step="0.01" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPriceDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSavePrice}>Update Price</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete product?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove <strong>{deleteTarget?.name}</strong> from your inventory. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Adjust Stock Dialog */}
      <Dialog open={adjustOpen} onOpenChange={setAdjustOpen}>
        <DialogContent className="max-w-lg" onOpenAutoFocus={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>Adjust Stock — {adjustProduct?.name}</DialogTitle>
            <DialogDescription>Current stock: {adjustProduct?.stock} units</DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto min-h-0">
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
          </div>
           <DialogFooter>
            <Button variant="outline" onClick={() => setAdjustOpen(false)} className="h-10">Cancel</Button>
            <Button onClick={handleAdjust} className="h-10">Apply Adjustment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* History Dialog */}
      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Stock Adjustment History</DialogTitle>
            <DialogDescription>Recent stock changes and adjustments (this session).</DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto min-h-0">
            {history.length === 0 ? (
            <p className="text-center text-muted-foreground py-6">No adjustments recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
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
             </div>
            )}
            </div>
          </DialogContent>
      </Dialog>
    </div>
  );
};

export default StockManagement;
