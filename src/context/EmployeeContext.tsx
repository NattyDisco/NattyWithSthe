import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { supabase, anonSupabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface Employee {
  id: string;
  name: string;
  department: string;
  position: string;
  email?: string | null;
  phone: string;
  joinDate: string;
  salary: number;
  employee_id?: string | null;
  status?: string;
  photo_url?: string | null;
  user_id?: string | null;
  branch_id?: string | null;
  created_at?: string;
  company_id?: string | null;
}

interface EmployeeInput {
  name: string;
  department: string;
  position: string;
  email?: string | null;
  phone: string;
  joinDate: string;
  salary: number;
  employee_id?: string | null;
  status?: string;
  photo_url?: string | null;
  branch_id?: string | null;
}

interface EmployeeContextType {
  employees: Employee[];
  loading: boolean;
  companyId: string | null;
  addEmployee: (employee: EmployeeInput) => Promise<void>;
  updateEmployee: (employee: Employee) => Promise<void>;
  deleteEmployee: (id: string) => Promise<void>;
  refreshEmployees: () => Promise<void>;
}

const EmployeeContext = createContext<EmployeeContextType | undefined>(undefined);

export const EmployeeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [companyId, setCompanyId] = useState<string | null>(null);

  const getCompanyId = useCallback(async (): Promise<string | null> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    
    const { data: roles } = await supabase
      .from("user_roles")
      .select("company_id")
      .eq("user_id", user.id)
      .limit(1);
    
    return roles && roles.length > 0 ? roles[0].company_id : null;
  }, []);

  const fetchEmployees = useCallback(async () => {
    try {
      setLoading(true);
      let cid: string | null = null;
      try {
        cid = await getCompanyId();
      } catch (err) {
        console.error("Error fetching company ID:", err);
      }
      if (!cid) { setEmployees([]); setLoading(false); return; }
      setCompanyId(cid);

      const { data, error } = await anonSupabase
        .from('employees')
        .select('*')
        .eq('company_id', cid)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const mappedEmployees: Employee[] = (data || []).map(emp => ({
        id: emp.id,
        name: emp.name,
        department: emp.department,
        position: emp.position,
        email: emp.email,
        phone: emp.phone,
        joinDate: emp.join_date,
        salary: emp.salary || 0,
        employee_id: emp.employee_id,
        status: emp.status,
        photo_url: emp.photo_url,
        user_id: emp.user_id,
        branch_id: emp.branch_id,
        created_at: emp.created_at,
        company_id: emp.company_id,
      }));

      setEmployees(mappedEmployees);
    } catch (error) {
      console.error('Error fetching employees:', error);
      toast.error('Failed to load employees');
    } finally {
      setLoading(false);
    }
  }, [getCompanyId]);

  useEffect(() => {
    fetchEmployees();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        fetchEmployees();
      }
    });

    return () => subscription.unsubscribe();
  }, [fetchEmployees]);

  const addEmployee = async (employee: EmployeeInput) => {
    try {
      const cid = await getCompanyId();
      if (!cid) throw new Error("No company context");

      const { data, error } = await supabase
        .from('employees')
        .insert({
          company_id: cid,
          name: employee.name,
          department: employee.department,
          position: employee.position,
          email: employee.email || null,
          phone: employee.phone,
          join_date: employee.joinDate,
          salary: employee.salary,
          employee_id: employee.employee_id || null,
          status: employee.status || 'active',
          photo_url: employee.photo_url || null,
          branch_id: employee.branch_id || null,
        })
        .select()
        .single();

      if (error) throw error;

      const newEmployee: Employee = {
        id: data.id,
        name: data.name,
        department: data.department,
        position: data.position,
        email: data.email,
        phone: data.phone,
        joinDate: data.join_date,
        salary: data.salary || 0,
        employee_id: data.employee_id,
        status: data.status,
        photo_url: data.photo_url,
        user_id: data.user_id,
        branch_id: data.branch_id,
        created_at: data.created_at,
        company_id: data.company_id,
      };

      setEmployees(prev => [newEmployee, ...prev]);
    } catch (error) {
      console.error('Error adding employee:', error);
      throw error;
    }
  };

  const updateEmployee = async (employee: Employee) => {
    try {
      const { error } = await supabase
        .from('employees')
        .update({
          name: employee.name,
          department: employee.department,
          position: employee.position,
          email: employee.email || null,
          phone: employee.phone,
          join_date: employee.joinDate,
          salary: employee.salary,
          employee_id: employee.employee_id || null,
          status: employee.status || 'active',
          photo_url: employee.photo_url || null,
          branch_id: employee.branch_id || null,
        })
        .eq('company_id', employee.company_id || '')
        .eq('id', employee.id);

      if (error) throw error;

      setEmployees(prev => 
        prev.map(emp => emp.id === employee.id ? employee : emp)
      );
    } catch (error) {
      console.error('Error updating employee:', error);
      throw error;
    }
  };

  const deleteEmployee = async (id: string) => {
    try {
      const cid = await getCompanyId();
      if (!cid) throw new Error("No company context");

      const { error } = await supabase
        .from('employees')
        .delete()
        .eq('company_id', cid)
        .eq('id', id);

      if (error) throw error;

      setEmployees(prev => prev.filter(emp => emp.id !== id));
    } catch (error) {
      console.error('Error deleting employee:', error);
      throw error;
    }
  };

  const refreshEmployees = async () => {
    await fetchEmployees();
  };

  const value = {
    employees,
    loading,
    companyId,
    addEmployee,
    updateEmployee,
    deleteEmployee,
    refreshEmployees,
  };

  return (
    <EmployeeContext.Provider value={value}>
      {children}
    </EmployeeContext.Provider>
  );
};

export const useEmployees = () => {
  const context = useContext(EmployeeContext);
  if (!context) {
    throw new Error("useEmployees must be used within an EmployeeProvider");
  }
  return context;
};
