import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type AppRole = "super_admin" | "admin" | "manager" | "employee";

export const useUserRole = () => {
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const { data: u } = await supabase.auth.getUser();
        if (!u.user) { if (mounted) { setRoles([]); setLoading(false); } return; }
        const { data } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", u.user.id);
        if (mounted) {
          setRoles((data ?? []).map((r: any) => r.role as AppRole));
          setLoading(false);
        }
      } catch (err) {
        console.error("useUserRole error:", err);
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const has = (role: AppRole) => roles.includes(role);
  const isAdmin = has("admin") || has("super_admin");
  const isSuperAdmin = has("super_admin");
  const isManager = isAdmin || has("manager");

  return { roles, loading, has, isAdmin, isSuperAdmin, isManager };
};
