import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface SaleItem {
  id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  discount: number;
  total: number;
  product_id: string | null;
}

export interface SaleRecord {
  id: string;
  sale_number: string;
  sale_date: string;
  subtotal: number;
  discount_total: number;
  tax: number;
  total: number;
  payment_method: string;
  notes: string | null;
  items: SaleItem[];
}

export const useSales = () => {
  return useQuery({
    queryKey: ["sales"],
    queryFn: async (): Promise<SaleRecord[]> => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data: sales, error } = await supabase
        .from("sales")
        .select("*")
        .order("sale_date", { ascending: false });

      if (error) throw error;
      if (!sales || sales.length === 0) return [];

      const saleIds = sales.map((s) => s.id);
      const { data: items, error: itemsError } = await supabase
        .from("sale_items")
        .select("*")
        .in("sale_id", saleIds);

      if (itemsError) throw itemsError;

      const itemsBySale = new Map<string, SaleItem[]>();
      (items || []).forEach((item) => {
        const list = itemsBySale.get(item.sale_id) || [];
        list.push({
          id: item.id,
          product_name: item.product_name,
          quantity: item.quantity,
          unit_price: Number(item.unit_price),
          discount: Number(item.discount),
          total: Number(item.total),
          product_id: item.product_id,
        });
        itemsBySale.set(item.sale_id, list);
      });

      return sales.map((s) => ({
        id: s.id,
        sale_number: s.sale_number,
        sale_date: s.sale_date,
        subtotal: Number(s.subtotal),
        discount_total: Number(s.discount_total),
        tax: Number(s.tax),
        total: Number(s.total),
        payment_method: s.payment_method,
        notes: s.notes,
        items: itemsBySale.get(s.id) || [],
      }));
    },
  });
};
