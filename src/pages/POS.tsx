import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useProducts, Product } from "@/hooks/useProducts";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  Plus, Minus, ShoppingCart, Trash2, Edit, Printer, Percent, ReceiptText, Calculator, Crown, X, Search, Bug, RefreshCw,
} from "lucide-react";
import { lookupVipByPhone, VipCustomer } from "@/hooks/useVipCustomers";
import { getPosSettings, getExpiryStatus } from "@/lib/posSettings";
import { useSystemSettings } from "@/context/SystemSettingsContext";
import { useEmployees } from "@/context/EmployeeContext";

interface CartItem { product: Product; qty: number; discount: number; }
interface Sale {
  items: CartItem[];
  subtotal: number;
  discountTotal: number;
  tax: number;
  total: number;
  date: string;
  saleNumber?: string;
  vip?: { name: string; phone: string; pointsBefore: number; pointsEarned: number; pointsAfter: number } | null;
}

const POS = () => {
  const queryClient = useQueryClient();
  const { settings: sysSettings } = useSystemSettings();
  const { companyId } = useEmployees();
  const TAX_RATE = (sysSettings.taxRate || 0) / 100;
  const CUR = sysSettings.currencySymbol;
  const { products, addProduct, updateProduct, deleteProduct, setStock, refresh: refreshProducts } = useProducts(companyId);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState("");
  const [sales, setSales] = useState<Sale[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<"Cash" | "Card" | "Mobile Money">("Cash");

  // VIP customer attached to this sale
  const [vip, setVip] = useState<VipCustomer | null>(null);
  const [vipPhoneInput, setVipPhoneInput] = useState("");
  const [vipLoading, setVipLoading] = useState(false);

  const lookupVip = async (phoneArg?: string) => {
    const phone = (phoneArg ?? vipPhoneInput).trim();
    if (!phone) return null;
    setVipLoading(true);
    const found = await lookupVipByPhone(phone);
    setVipLoading(false);
    return found;
  };

  const handleManualLookup = async () => {
    const found = await lookupVip();
    if (found) {
      setVip(found);
      toast({ title: "VIP attached", description: `${found.name} • ${found.points} pts` });
    } else if (vipPhoneInput.trim()) {
      toast({ title: "Not a VIP", description: "Phone not found. Register in Settings.", variant: "destructive" });
    }
  };

  // Auto-lookup as the user types (debounced) so VIP info appears live
  useEffect(() => {
    if (vip) return; // already attached
    const phone = vipPhoneInput.trim();
    if (phone.length < 3) return;
    const t = setTimeout(async () => {
      const found = await lookupVipByPhone(phone);
      if (found) setVip(found);
    }, 400);
    return () => clearTimeout(t);
  }, [vipPhoneInput, vip]);

  // Product CRUD dialogs
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [form, setForm] = useState({ name: "", price: "", stock: "", category: "", sku: "", manufacturingDate: "", expiryDate: "" });

  // Cart discount dialog
  const [discountOpen, setDiscountOpen] = useState(false);
  const [discountTarget, setDiscountTarget] = useState<string | null>(null);
  const [discountValue, setDiscountValue] = useState("");

  // Receipt dialog
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [currentReceipt, setCurrentReceipt] = useState<Sale | null>(null);

  // Daily summary dialog
  const [summaryOpen, setSummaryOpen] = useState(false);

  const receiptRef = useRef<HTMLDivElement>(null);

  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  // ---- Product CRUD ----
  const resetForm = () => setForm({ name: "", price: "", stock: "", category: "", sku: "", manufacturingDate: "", expiryDate: "" });

  const handleAddProduct = async () => {
    if (!form.name || !form.price) return;
    await addProduct({
      name: form.name,
      price: parseFloat(form.price) || 0,
      stock: parseInt(form.stock) || 0,
      category: form.category || "General",
      sku: form.sku || `SKU-${Date.now()}`,
      manufacturingDate: form.manufacturingDate || null,
      expiryDate: form.expiryDate || null,
    });
    resetForm();
    setAddOpen(false);
  };

  const openEdit = (p: Product) => {
    setEditProduct(p);
    setForm({ name: p.name, price: String(p.price), stock: String(p.stock), category: p.category, sku: p.sku, manufacturingDate: p.manufacturingDate || "", expiryDate: p.expiryDate || "" });
    setEditOpen(true);
  };

  const handleEditProduct = async () => {
    if (!editProduct) return;
    await updateProduct(editProduct.id, {
      name: form.name || editProduct.name,
      price: parseFloat(form.price) || editProduct.price,
      stock: parseInt(form.stock) ?? editProduct.stock,
      category: form.category || editProduct.category,
      sku: form.sku || editProduct.sku,
      manufacturingDate: form.manufacturingDate || null,
      expiryDate: form.expiryDate || null,
    });
    setEditOpen(false);
    resetForm();
    setEditProduct(null);
  };

  const handleDeleteProduct = async (id: string) => {
    await deleteProduct(id);
    setCart((prev) => prev.filter((c) => c.product.id !== id));
  };

  // ---- Cart ----
  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.product.id === product.id);
      if (existing) return prev.map((c) => c.product.id === product.id ? { ...c, qty: c.qty + 1 } : c);
      return [...prev, { product, qty: 1, discount: 0 }];
    });
  };

  const updateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev.map((c) => (c.product.id === id ? { ...c, qty: Math.max(0, c.qty + delta) } : c)).filter((c) => c.qty > 0)
    );
  };

  const openDiscount = (id: string) => {
    const item = cart.find((c) => c.product.id === id);
    setDiscountTarget(id);
    setDiscountValue(item ? String(item.discount) : "0");
    setDiscountOpen(true);
  };

  const applyDiscount = () => {
    const val = Math.min(100, Math.max(0, parseFloat(discountValue) || 0));
    setCart((prev) => prev.map((c) => (c.product.id === discountTarget ? { ...c, discount: val } : c)));
    setDiscountOpen(false);
  };

  const subtotal = cart.reduce((s, c) => {
    const itemPrice = c.product.price * c.qty;
    return s + itemPrice - itemPrice * (c.discount / 100);
  }, 0);
  const taxAmount = subtotal * TAX_RATE;
  const total = subtotal + taxAmount;

  // ---- Checkout ----
  const checkout = async () => {
    if (cart.length === 0) return;

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      toast({ title: "Error", description: "You must be logged in.", variant: "destructive" });
      return;
    }

    const discountTotal = cart.reduce((s, c) => s + c.product.price * c.qty * (c.discount / 100), 0);
    const saleNumber = `SALE-${Date.now()}`;
    const settings = getPosSettings();
    const pointsEarned = vip ? Math.floor(total * settings.pointsPerCurrency) : 0;

    // Insert sale
    const { data: saleRow, error: saleErr } = await supabase
      .from("sales")
      .insert({
        company_id: companyId,
        user_id: user.id,
        sale_number: saleNumber,
        subtotal,
        discount_total: discountTotal,
        tax: taxAmount,
        total,
        payment_method: paymentMethod,
        notes: vip ? `VIP: ${vip.name} (${vip.phone})` : null,
        vip_customer_id: vip?.id ?? null,
        points_earned: pointsEarned,
      })
      .select("id")
      .single();

    if (saleErr || !saleRow) {
      toast({ title: "Checkout failed", description: saleErr?.message || "Unknown error", variant: "destructive" });
      return;
    }

    // Insert sale items
    const items = cart.map((c) => {
      const lineTotal = c.product.price * c.qty;
      const afterDiscount = lineTotal - lineTotal * (c.discount / 100);
      return {
        company_id: companyId,
        sale_id: saleRow.id,
        product_name: c.product.name,
        quantity: c.qty,
        unit_price: c.product.price,
        discount: c.discount,
        total: afterDiscount,
        product_id: null,
      };
    });

    const { error: itemsErr } = await supabase.from("sale_items").insert(items);
    if (itemsErr) {
      toast({ title: "Error saving items", description: itemsErr.message, variant: "destructive" });
    }

    // Build local receipt
    const sale: Sale = {
      items: [...cart],
      subtotal,
      discountTotal,
      tax: taxAmount,
      total,
      date: new Date().toLocaleString(),
      saleNumber,
      vip: vip
        ? {
            name: vip.name,
            phone: vip.phone,
            pointsBefore: vip.points,
            pointsEarned,
            pointsAfter: vip.points + pointsEarned,
          }
        : null,
    };
    setSales((prev) => [...prev, sale]);
    // Decrement stock in DB for each sold item
    await Promise.all(
      cart.map((c) => setStock(c.product.id, Math.max(0, c.product.stock - c.qty)))
    );
    setCart([]);
    setCurrentReceipt(sale);
    setReceiptOpen(true);

    // Award VIP points
    if (vip && pointsEarned > 0) {
      const newPoints = vip.points + pointsEarned;
      const newTotal = vip.total_spent + total;
      await supabase
        .from("vip_customers")
        .update({ points: newPoints, total_spent: newTotal })
        .eq("company_id", companyId || '')
        .eq("id", vip.id);
      await supabase.from("vip_transactions").insert({
        company_id: companyId,
        user_id: user.id,
        vip_customer_id: vip.id,
        sale_id: saleRow.id,
        points_change: pointsEarned,
        amount: total,
        type: "earn",
      });
      queryClient.invalidateQueries({ queryKey: ["vip_customers"] });
      toast({ title: `+${pointsEarned} VIP points`, description: `${vip.name} now has ${newPoints} pts.` });
    }
    setVip(null);
    setVipPhoneInput("");

    // Invalidate sales query so reports/tracker refresh
    queryClient.invalidateQueries({ queryKey: ["sales"] });
    toast({ title: "Sale completed", description: `${saleNumber} saved successfully.` });
  };

  // ---- Print ----
  const printReceipt = () => {
    const content = receiptRef.current;
    if (!content) return;
    const win = window.open("", "_blank", "width=400,height=600");
    if (!win) return;
    win.document.write(`<html><head><title>Receipt</title><style>body{font-family:monospace;padding:20px;font-size:12px}table{width:100%;border-collapse:collapse}td,th{padding:4px 2px;text-align:left}th{border-bottom:1px dashed #000}.right{text-align:right}.center{text-align:center}.bold{font-weight:bold}.line{border-top:1px dashed #000;margin:8px 0}</style></head><body>${content.innerHTML}</body></html>`);
    win.document.close();
    win.print();
  };

  // ---- Daily Summary ----
  const todaySales = sales.filter((s) => s.date.startsWith(new Date().toLocaleDateString()));
  const dailySubtotal = todaySales.reduce((s, sale) => s + sale.subtotal, 0);
  const dailyTax = todaySales.reduce((s, sale) => s + sale.tax, 0);
  const dailyTotal = todaySales.reduce((s, sale) => s + sale.total, 0);
  const dailyDiscount = todaySales.reduce((s, sale) => s + sale.discountTotal, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">POS System</h1>
          <p className="text-muted-foreground">Point of sale and inventory management.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={() => { resetForm(); setAddOpen(true); }}>
            <Plus className="h-4 w-4 mr-1" />Add Product
          </Button>
          <Button variant="outline" onClick={() => setSummaryOpen(true)}>
            <Calculator className="h-4 w-4 mr-1" />Daily Summary
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Product grid */}
        <div className="lg:col-span-2 space-y-4">
          <Input placeholder="Search products..." value={search} onChange={(e) => setSearch(e.target.value)} />

          {/* Debug panel: shows loaded count + active filter so you can verify why items aren't appearing */}
          <details className="rounded-md border border-dashed border-muted-foreground/30 bg-muted/30 text-xs">
            <summary className="cursor-pointer select-none px-3 py-2 flex items-center gap-2 font-medium">
              <Bug className="h-3.5 w-3.5" />
              Product search debug
              <span className="ml-auto text-muted-foreground">
                {filtered.length} of {products.length} shown
              </span>
            </summary>
            <div className="px-3 pb-3 pt-1 space-y-2 font-mono">
              <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                <span className="text-muted-foreground">Total loaded</span>
                <span>{products.length}</span>
                <span className="text-muted-foreground">Matching filter</span>
                <span>{filtered.length}</span>
                <span className="text-muted-foreground">Search term</span>
                <span>{search ? `"${search}"` : <em className="text-muted-foreground">(empty)</em>}</span>
              </div>
              <div>
                <p className="text-muted-foreground mb-1">Server query (Supabase):</p>
                <pre className="rounded bg-background/60 p-2 overflow-x-auto whitespace-pre-wrap break-all">
{`supabase
  .from("products")
  .select("*")
  .order("name", { ascending: true })
// RLS: user_id = auth.uid()`}
                </pre>
              </div>
              <div>
                <p className="text-muted-foreground mb-1">Client filter:</p>
                <pre className="rounded bg-background/60 p-2 overflow-x-auto whitespace-pre-wrap break-all">
{`p.name.toLowerCase().includes(${JSON.stringify(search.toLowerCase())})`}
                </pre>
              </div>
              {products.length > 0 && (
                <div>
                  <p className="text-muted-foreground mb-1">Loaded products:</p>
                  <ul className="max-h-32 overflow-y-auto rounded bg-background/60 p-2 space-y-0.5">
                    {products.map((p) => (
                      <li key={p.id} className="flex justify-between gap-2">
                        <span className="truncate">{p.name}</span>
                        <span className="text-muted-foreground shrink-0">
                          {p.sku || "no-sku"} · stock {p.stock}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => refreshProducts()}>
                <RefreshCw className="h-3 w-3 mr-1" /> Reload from database
              </Button>
            </div>
          </details>

          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {filtered.map((p) => (
              <Card key={p.id} className="relative group cursor-pointer hover:ring-2 hover:ring-ring/20 transition-all" onClick={() => addToCart(p)}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-sm">{p.name}</h3>
                      <p className="text-xs text-muted-foreground">{p.sku}</p>
                    </div>
                    <Badge variant="outline" className="text-xs">{p.category}</Badge>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-lg font-bold">{CUR} {p.price.toFixed(2)}</span>
                    <span className="text-xs text-muted-foreground">Stock: {p.stock}</span>
                  </div>
                  {(() => {
                    const status = getExpiryStatus(p.expiryDate, getPosSettings().expiryWarningDays);
                    if (status === "expired") return <Badge variant="destructive" className="mt-2 text-[10px]">Expired</Badge>;
                    if (status === "warning") return <Badge variant="outline" className="mt-2 text-[10px] text-warning border-warning/40">Expires soon</Badge>;
                    return null;
                  })()}
                  {/* Edit/Delete buttons */}
                  <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1" onClick={(e) => e.stopPropagation()}>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => openEdit(p)}>
                      <Edit className="h-3 w-3" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => handleDeleteProduct(p.id)}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Cart */}
        <Card className="h-fit sticky top-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <ShoppingCart className="h-5 w-5" /> Cart ({cart.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {cart.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">Cart is empty</p>}
            {cart.map((c) => {
              const lineTotal = c.product.price * c.qty;
              const afterDiscount = lineTotal - lineTotal * (c.discount / 100);
              return (
                <div key={c.product.id} className="py-2 border-b last:border-0 space-y-1">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">{c.product.name}</p>
                      <p className="text-xs text-muted-foreground">{CUR} {c.product.price.toFixed(2)} each</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => updateQty(c.product.id, -1)}><Minus className="h-3 w-3" /></Button>
                      <span className="text-sm font-medium w-6 text-center">{c.qty}</span>
                      <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => updateQty(c.product.id, 1)}><Plus className="h-3 w-3" /></Button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={() => openDiscount(c.product.id)}>
                      <Percent className="h-3 w-3 mr-1" />{c.discount > 0 ? `${c.discount}% off` : "Discount"}
                    </Button>
                    <span className="font-medium">{CUR} {afterDiscount.toFixed(2)}</span>
                  </div>
                </div>
              );
            })}
            {cart.length > 0 && (
              <>
                <div className="space-y-1 pt-3 border-t text-sm">
                  <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{CUR} {subtotal.toFixed(2)}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Tax (15%)</span><span>{CUR} {taxAmount.toFixed(2)}</span></div>
                  <div className="flex justify-between font-bold text-base pt-1 border-t"><span>Total</span><span>{CUR} {total.toFixed(2)}</span></div>
                </div>
                <div className="space-y-1.5 pt-2">
                  <Label className="text-xs text-muted-foreground">Payment Method</Label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["Cash", "Card", "Mobile Money"] as const).map((m) => (
                      <Button
                        key={m}
                        type="button"
                        variant={paymentMethod === m ? "default" : "outline"}
                        size="sm"
                        className="text-xs"
                        onClick={() => setPaymentMethod(m)}
                      >
                        {m}
                      </Button>
                    ))}
                  </div>
                </div>

                {/* VIP Section */}
                <div className="space-y-1.5 pt-2 p-3 rounded-md bg-accent/10 border border-accent/30">
                  <Label className="text-xs flex items-center gap-1">
                    <Crown className="h-3 w-3 text-accent" /> VIP Customer
                  </Label>
                  {vip ? (
                    <div className="flex items-center justify-between gap-2 bg-accent/20 rounded p-2">
                      <div className="text-xs">
                        <p className="font-semibold">{vip.name}</p>
                        <p className="text-muted-foreground">{vip.phone} • {vip.points} pts</p>
                        <p className="text-accent-foreground font-medium mt-0.5">
                          + {Math.floor(total * getPosSettings().pointsPerCurrency)} pts this sale
                        </p>
                      </div>
                      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { setVip(null); setVipPhoneInput(""); }}>
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex gap-1.5">
                      <Input
                        placeholder="VIP phone number"
                        value={vipPhoneInput}
                        onChange={(e) => setVipPhoneInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleManualLookup()}
                        className="h-8 text-xs"
                      />
                      <Button size="sm" variant="outline" onClick={handleManualLookup} disabled={vipLoading} className="h-8">
                        <Search className="h-3 w-3" />
                      </Button>
                    </div>
                  )}
                </div>

                <Button className="w-full" onClick={checkout}>
                  <ReceiptText className="h-4 w-4 mr-2" />Checkout ({paymentMethod})
                </Button>
                <Button variant="outline" className="w-full" onClick={() => setCart([])}>
                  <Trash2 className="h-4 w-4 mr-2" />Clear Cart
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add Product Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Product</DialogTitle>
            <DialogDescription>Fill in the product details below.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="space-y-1"><Label>Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Price *</Label><Input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
              <div className="space-y-1"><Label>Stock</Label><Input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Category</Label><Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
              <div className="space-y-1"><Label>SKU</Label><Input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Manufacturing Date</Label><Input type="date" value={form.manufacturingDate} onChange={(e) => setForm({ ...form, manufacturingDate: e.target.value })} /></div>
              <div className="space-y-1"><Label>Expiry Date</Label><Input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} /></div>
            </div>
          </div>
          <DialogFooter><Button onClick={handleAddProduct}>Add Product</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Product Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Product</DialogTitle>
            <DialogDescription>Update product details and pricing.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="space-y-1"><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Price</Label><Input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
              <div className="space-y-1"><Label>Stock</Label><Input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Category</Label><Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
              <div className="space-y-1"><Label>SKU</Label><Input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Manufacturing Date</Label><Input type="date" value={form.manufacturingDate} onChange={(e) => setForm({ ...form, manufacturingDate: e.target.value })} /></div>
              <div className="space-y-1"><Label>Expiry Date</Label><Input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} /></div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="destructive" onClick={() => { handleDeleteProduct(editProduct!.id); setEditOpen(false); }}>Delete</Button>
            <Button onClick={handleEditProduct}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Discount Dialog */}
      <Dialog open={discountOpen} onOpenChange={setDiscountOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Apply Discount</DialogTitle>
            <DialogDescription>Enter discount percentage for this item.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Discount (%)</Label>
            <Input type="number" min="0" max="100" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} />
          </div>
          <DialogFooter><Button onClick={applyDiscount}>Apply</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Receipt Dialog */}
      <Dialog open={receiptOpen} onOpenChange={setReceiptOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><ReceiptText className="h-5 w-5" />Receipt</DialogTitle>
            <DialogDescription>Transaction completed successfully.</DialogDescription>
          </DialogHeader>
          {currentReceipt && (
            <div ref={receiptRef}>
              <div className="text-center mb-3">
                <p className="font-bold text-lg">HR System - POS</p>
                <p className="text-xs text-muted-foreground">{currentReceipt.date}</p>
                {currentReceipt.saleNumber && (
                  <p className="text-xs text-muted-foreground">{currentReceipt.saleNumber}</p>
                )}
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-dashed">
                    <th className="text-left py-1">Item</th>
                    <th className="text-right py-1">Qty</th>
                    <th className="text-right py-1">Disc</th>
                    <th className="text-right py-1">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {currentReceipt.items.map((c) => {
                    const line = c.product.price * c.qty;
                    const after = line - line * (c.discount / 100);
                    return (
                      <tr key={c.product.id}>
                        <td className="py-1">{c.product.name}</td>
                        <td className="text-right">{c.qty}</td>
                        <td className="text-right">{c.discount > 0 ? `${c.discount}%` : "-"}</td>
                        <td className="text-right">{CUR} {after.toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="border-t border-dashed mt-2 pt-2 space-y-1 text-sm">
                <div className="flex justify-between"><span>Subtotal</span><span>{CUR} {currentReceipt.subtotal.toFixed(2)}</span></div>
                {currentReceipt.discountTotal > 0 && (
                  <div className="flex justify-between text-muted-foreground"><span>Discount</span><span>-{CUR} {currentReceipt.discountTotal.toFixed(2)}</span></div>
                )}
                <div className="flex justify-between"><span>Tax (15%)</span><span>{CUR} {currentReceipt.tax.toFixed(2)}</span></div>
                <div className="flex justify-between font-bold text-base border-t border-dashed pt-1"><span>Total</span><span>{CUR} {currentReceipt.total.toFixed(2)}</span></div>
              </div>

              {currentReceipt.vip && (
                <div className="border-t border-dashed mt-3 pt-2 text-sm">
                  <p className="font-semibold text-center mb-1">★ VIP Member ★</p>
                  <div className="flex justify-between"><span>Name</span><span>{currentReceipt.vip.name}</span></div>
                  <div className="flex justify-between"><span>VIP Number</span><span className="font-mono">{currentReceipt.vip.phone}</span></div>
                  <div className="flex justify-between"><span>Points before</span><span>{currentReceipt.vip.pointsBefore}</span></div>
                  <div className="flex justify-between text-success"><span>Points earned</span><span>+{currentReceipt.vip.pointsEarned}</span></div>
                  <div className="flex justify-between font-bold border-t border-dashed pt-1 mt-1"><span>New balance</span><span>{currentReceipt.vip.pointsAfter} pts</span></div>
                </div>
              )}

              <p className="text-center text-xs text-muted-foreground mt-4">Thank you for your purchase!</p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setReceiptOpen(false)}>Close</Button>
            <Button onClick={printReceipt}><Printer className="h-4 w-4 mr-2" />Print</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Daily Summary Dialog */}
      <Dialog open={summaryOpen} onOpenChange={setSummaryOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Calculator className="h-5 w-5" />Daily Tax Summary</DialogTitle>
            <DialogDescription>End-of-day tax and sales summary.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Card><CardContent className="p-4 text-center"><p className="text-xs text-muted-foreground">Transactions</p><p className="text-2xl font-bold">{todaySales.length}</p></CardContent></Card>
              <Card><CardContent className="p-4 text-center"><p className="text-xs text-muted-foreground">Subtotal</p><p className="text-2xl font-bold">{CUR} {dailySubtotal.toFixed(2)}</p></CardContent></Card>
              <Card><CardContent className="p-4 text-center"><p className="text-xs text-muted-foreground">Discounts</p><p className="text-2xl font-bold text-destructive">-{CUR} {dailyDiscount.toFixed(2)}</p></CardContent></Card>
              <Card><CardContent className="p-4 text-center"><p className="text-xs text-muted-foreground">Tax (15%)</p><p className="text-2xl font-bold text-accent">{CUR} {dailyTax.toFixed(2)}</p></CardContent></Card>
            </div>
            <Card><CardContent className="p-4 text-center"><p className="text-xs text-muted-foreground">Total Revenue</p><p className="text-3xl font-bold">{CUR} {dailyTotal.toFixed(2)}</p></CardContent></Card>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setSummaryOpen(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default POS;
