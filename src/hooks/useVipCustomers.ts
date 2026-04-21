import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

export interface VipCustomer {
  id: string;
  phone: string;
  name: string;
  email: string | null;
  points: number;
  total_spent: number;
  notes: string | null;
  created_at: string;
}

export const useVipCustomers = () =>
  useQuery({
    queryKey: ["vip_customers"],
    queryFn: async (): Promise<VipCustomer[]> => {
      const { data, error } = await supabase
        .from("vip_customers")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []).map((d: any) => ({
        ...d,
        points: Number(d.points),
        total_spent: Number(d.total_spent),
      }));
    },
  });

export const useCreateVip = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { phone: string; name: string; email?: string; notes?: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase.from("vip_customers").insert({
        user_id: user.id,
        phone: input.phone.trim(),
        name: input.name.trim(),
        email: input.email?.trim() || null,
        notes: input.notes?.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vip_customers"] });
      toast({ title: "VIP registered", description: "Customer added to loyalty program." });
    },
    onError: (e: any) => toast({ title: "Failed", description: e.message, variant: "destructive" }),
  });
};

export const useDeleteVip = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("vip_customers").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vip_customers"] }),
  });
};

export const lookupVipByPhone = async (phone: string): Promise<VipCustomer | null> => {
  const { data, error } = await supabase
    .from("vip_customers")
    .select("*")
    .eq("phone", phone.trim())
    .maybeSingle();
  if (error || !data) return null;
  return { ...data, points: Number(data.points), total_spent: Number(data.total_spent) } as VipCustomer;
};
