import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { initialProducts, Product } from "@/data/mockData";
import { Plus, Minus, ShoppingCart, Trash2 } from "lucide-react";

interface CartItem { product: Product; qty: number; }

const POS = () => {
  const [products, setProducts] = useState(initialProducts);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState('');

  const filtered = products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(c => c.product.id === product.id);
      if (existing) return prev.map(c => c.product.id === product.id ? { ...c, qty: c.qty + 1 } : c);
      return [...prev, { product, qty: 1 }];
    });
  };

  const updateQty = (id: string, delta: number) => {
    setCart(prev => prev.map(c => c.product.id === id ? { ...c, qty: Math.max(0, c.qty + delta) } : c).filter(c => c.qty > 0));
  };

  const total = cart.reduce((s, c) => s + c.product.price * c.qty, 0);

  const checkout = () => {
    if (cart.length === 0) return;
    setProducts(prev => prev.map(p => {
      const item = cart.find(c => c.product.id === p.id);
      return item ? { ...p, stock: p.stock - item.qty } : p;
    }));
    setCart([]);
    alert(`Checkout complete! Total: $${total.toFixed(2)}`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">POS System</h1>
        <p className="text-muted-foreground">Point of sale and inventory management.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <Input placeholder="Search products..." value={search} onChange={e => setSearch(e.target.value)} />
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {filtered.map(p => (
              <Card key={p.id} className="cursor-pointer hover:ring-2 hover:ring-ring/20 transition-all" onClick={() => addToCart(p)}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-sm">{p.name}</h3>
                      <p className="text-xs text-muted-foreground">{p.sku}</p>
                    </div>
                    <Badge variant="outline" className="text-xs">{p.category}</Badge>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-lg font-bold">${p.price}</span>
                    <span className="text-xs text-muted-foreground">Stock: {p.stock}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        <Card className="h-fit sticky top-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" /> Cart ({cart.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {cart.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">Cart is empty</p>}
            {cart.map(c => (
              <div key={c.product.id} className="flex items-center justify-between py-2 border-b last:border-0">
                <div>
                  <p className="text-sm font-medium">{c.product.name}</p>
                  <p className="text-xs text-muted-foreground">${c.product.price} each</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => updateQty(c.product.id, -1)}><Minus className="h-3 w-3" /></Button>
                  <span className="text-sm font-medium w-6 text-center">{c.qty}</span>
                  <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => updateQty(c.product.id, 1)}><Plus className="h-3 w-3" /></Button>
                </div>
              </div>
            ))}
            {cart.length > 0 && (
              <>
                <div className="flex justify-between pt-3 border-t font-bold">
                  <span>Total</span>
                  <span>${total.toFixed(2)}</span>
                </div>
                <Button className="w-full" onClick={checkout}>Checkout</Button>
                <Button variant="outline" className="w-full" onClick={() => setCart([])}>
                  <Trash2 className="h-4 w-4 mr-2" />Clear Cart
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default POS;
