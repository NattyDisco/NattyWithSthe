import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface Branch {
  id: string;
  name: string;
  address: string | null;
  phone: string | null;
  active: boolean;
}

const ACTIVE_KEY = "active_branch_id";

export const useBranches = () => {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [activeBranchId, setActiveBranchIdState] = useState<string | null>(
    () => localStorage.getItem(ACTIVE_KEY)
  );
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("branches" as any)
      .select("*")
      .order("name");
    if (error) {
      toast.error("Failed to load branches");
    } else {
      setBranches((data ?? []) as unknown as Branch[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const setActiveBranchId = (id: string | null) => {
    setActiveBranchIdState(id);
    if (id) localStorage.setItem(ACTIVE_KEY, id);
    else localStorage.removeItem(ACTIVE_KEY);
  };

  const addBranch = async (input: { name: string; address?: string; phone?: string }) => {
    const { data, error } = await supabase
      .from("branches" as any)
      .insert(input as any)
      .select("*")
      .single();
    if (error) { toast.error(error.message); return null; }
    await refresh();
    toast.success(`Branch '${(data as any).name}' added`);
    return data as unknown as Branch;
  };

  const updateBranch = async (id: string, patch: Partial<Branch>) => {
    const { error } = await supabase.from("branches" as any).update(patch as any).eq("id", id);
    if (error) { toast.error(error.message); return false; }
    await refresh();
    return true;
  };

  const deleteBranch = async (id: string) => {
    const { error } = await supabase.from("branches" as any).delete().eq("id", id);
    if (error) { toast.error(error.message); return false; }
    if (activeBranchId === id) setActiveBranchId(null);
    await refresh();
    return true;
  };

  return { branches, activeBranchId, setActiveBranchId, addBranch, updateBranch, deleteBranch, loading, refresh };
};
