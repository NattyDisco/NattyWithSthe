import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

export interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;
  category: string;
  sku: string;
  manufacturingDate?: string | null;
  expiryDate?: string | null;
}

export interface ProductInput {
  name: string;
  price: number;
  stock: number;
  category: string;
  sku: string;
  manufacturingDate?: string | null;
  expiryDate?: string | null;
}

const fromRow = (r: any): Product => ({
  id: r.id,
  name: r.name,
  price: Number(r.price),
  stock: r.stock,
  category: r.category ?? "",
  sku: r.sku ?? "",
  manufacturingDate: r.manufacturing_date,
  expiryDate: r.expiry_date,
});

const toRow = (p: ProductInput) => ({
  name: p.name.trim(),
  price: Number(p.price) || 0,
  stock: Number(p.stock) || 0,
  category: p.category.trim(),
  sku: p.sku.trim(),
  manufacturing_date: p.manufacturingDate || null,
  expiry_date: p.expiryDate || null,
});

export const useProducts = (companyId?: string | null) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    let q = supabase.from("products").select("*");
    if (companyId) q = q.eq("company_id", companyId);
    const { data, error } = await q.order("name", { ascending: true });
    if (error) {
      toast({ title: "Failed to load products", description: error.message, variant: "destructive" });
      setLoading(false);
      return;
    }
    setProducts((data ?? []).map(fromRow));
    setLoading(false);
  }, [companyId]);

  useEffect(() => { refresh(); }, [refresh]);

  const addProduct = async (input: ProductInput) => {
    if (!companyId) {
      toast({ title: "No company context", variant: "destructive" });
      return null;
    }
    const { data: userRes } = await supabase.auth.getUser();
    if (!userRes.user) {
      toast({ title: "Not signed in", variant: "destructive" });
      return null;
    }
    const { data, error } = await supabase
      .from("products")
      .insert({ ...toRow(input), company_id: companyId, user_id: userRes.user.id })
      .select("*")
      .single();
    if (error) {
      toast({ title: "Add failed", description: error.message, variant: "destructive" });
      return null;
    }
    const created = fromRow(data);
    setProducts((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
    toast({ title: "Product added", description: created.name });
    return created;
  };

  const updateProduct = async (id: string, input: Partial<ProductInput>) => {
    const patch: any = {};
    if (input.name !== undefined) patch.name = input.name.trim();
    if (input.price !== undefined) patch.price = Number(input.price) || 0;
    if (input.stock !== undefined) patch.stock = Number(input.stock) || 0;
    if (input.category !== undefined) patch.category = input.category.trim();
    if (input.sku !== undefined) patch.sku = input.sku.trim();
    if (input.manufacturingDate !== undefined) patch.manufacturing_date = input.manufacturingDate || null;
    if (input.expiryDate !== undefined) patch.expiry_date = input.expiryDate || null;

    const { data, error } = await supabase
      .from("products")
      .update(patch)
      .eq("company_id", companyId || '')
      .eq("id", id)
      .select("*")
      .single();
    if (error) {
      toast({ title: "Update failed", description: error.message, variant: "destructive" });
      return null;
    }
    const updated = fromRow(data);
    setProducts((prev) => prev.map((p) => (p.id === id ? updated : p)));
    toast({ title: "Product updated", description: updated.name });
    return updated;
  };

  const deleteProduct = async (id: string) => {
    const { error } = await supabase.from("products").delete().eq("company_id", companyId || '').eq("id", id);
    if (error) {
      toast({ title: "Delete failed", description: error.message, variant: "destructive" });
      return false;
    }
    setProducts((prev) => prev.filter((p) => p.id !== id));
    toast({ title: "Product deleted" });
    return true;
  };

  const setStock = async (id: string, newStock: number) => {
    return updateProduct(id, { stock: Math.max(0, newStock) });
  };

  return { products, loading, refresh, addProduct, updateProduct, deleteProduct, setStock };
};
