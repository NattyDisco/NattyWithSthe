import React, { createContext, useContext, useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type Company = Database["public"]["Tables"]["companies"]["Row"];

interface CompanyContextType {
  company: Company | null;
  companies: Company[];
  loading: boolean;
  switchCompany: (companyId: string) => void;
  refresh: () => Promise<void>;
}

const CompanyContext = createContext<CompanyContextType | undefined>(undefined);

export const CompanyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [company, setCompany] = useState<Company | null>(null);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setCompany(null);
        setCompanies([]);
        setLoading(false);
        return;
      }

      // Try to load user roles and company
      try {
        const { data: userRoles } = await supabase
          .from("user_roles")
          .select("company_id, role")
          .eq("user_id", user.id)
          .limit(1);

        if (userRoles && userRoles.length > 0) {
          const companyId = userRoles[0].company_id;
          if (companyId) {
            const { data: companyData } = await supabase
              .from("companies")
              .select("*")
              .eq("id", companyId)
              .maybeSingle();
            setCompany(companyData);
            setCompanies(companyData ? [companyData] : []);
          } else {
            setCompany(null);
            setCompanies([]);
          }
        } else {
          setCompany(null);
          setCompanies([]);
        }
      } catch (queryError) {
        console.warn("Company/role query failed:", queryError);
        setCompany(null);
        setCompanies([]);
      }
    } catch (error) {
      console.error("Error loading company:", error);
      setCompany(null);
      setCompanies([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      load();
    });

    return () => subscription.unsubscribe();
  }, []);

  const switchCompany = async (companyId: string) => {
    const found = companies.find(c => c.id === companyId);
    setCompany(found || null);
  };

  return (
    <CompanyContext.Provider value={{ company, companies, loading, switchCompany, refresh: load }}>
      {children}
    </CompanyContext.Provider>
  );
};

export const useCompany = () => {
  const context = useContext(CompanyContext);
  if (!context) {
    throw new Error("useCompany must be used within a CompanyProvider");
  }
  return context;
};
