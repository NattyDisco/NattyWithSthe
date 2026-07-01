import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";

import { supabase } from "@/integrations/supabase/client";
import { Employee } from "@/data/mockData";
import type { Database } from "@/integrations/supabase/types";

interface EmployeeContextType {
  employees: Employee[];
  loading: boolean;
  addEmployee: (emp: Omit<Employee, "id">) => Promise<void>;
  updateEmployee: (emp: Employee) => Promise<void>;
  deleteEmployee: (id: string) => Promise<void>;
  refreshEmployees: () => Promise<void>;
}

const EmployeeContext = createContext<EmployeeContextType | null>(null);

type EmployeeRow = Database["public"]["Tables"]["employees"]["Row"];

const mapEmployeeRow = (row: EmployeeRow): Employee => ({
  id: row.id,
  name: row.name,
  department: row.department,
  position: row.position,
  email: row.email,
  phone: row.phone,
  joinDate: row.join_date,
  salary: row.salary,
});

const getCurrentUserId = async () => {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    throw new Error(error.message);
  }

  if (!user) {
    throw new Error("You must be signed in to manage employees.");
  }

  return user.id;
};

export function EmployeeProvider({ children }: { children: ReactNode }) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(false);

  // LOAD EMPLOYEES FROM SUPABASE
  const fetchEmployees = async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from("employees")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error loading employees:", error.message);
    } else {
      setEmployees((data || []).map(mapEmployeeRow));
    }

    setLoading(false);
  };

  // PUBLIC REFRESH FUNCTION
  const refreshEmployees = async () => {
    await fetchEmployees();
  };

  // RUN ON START
  useEffect(() => {
    fetchEmployees();
  }, []);

  // ADD EMPLOYEE
  const addEmployee = async (emp: Omit<Employee, "id">) => {
    const userId = await getCurrentUserId();

    const { data, error } = await supabase
      .from("employees")
      .insert([
        {
          name: emp.name,
          department: emp.department,
          position: emp.position,
          email: emp.email,
          phone: emp.phone,
          join_date: emp.joinDate,
          salary: emp.salary,
          user_id: userId,
        },
      ])
      .select()
      .single();

    if (error) {
      console.error("Add employee error:", error.message);
      throw new Error(error.message);
    }

    setEmployees((prev) => [mapEmployeeRow(data), ...prev]);
  };

  // UPDATE EMPLOYEE
  const updateEmployee = async (emp: Employee) => {
    const { error } = await supabase
      .from("employees")
      .update({
        name: emp.name,
        department: emp.department,
        position: emp.position,
        email: emp.email,
        phone: emp.phone,
        join_date: emp.joinDate,
        salary: emp.salary,
      })
      .eq("id", emp.id);

    if (error) {
      console.error("Update employee error:", error.message);
      throw new Error(error.message);
    }

    setEmployees((prev) =>
      prev.map((e) => (e.id === emp.id ? emp : e))
    );
  };

  // DELETE EMPLOYEE
  const deleteEmployee = async (id: string) => {
    const { error } = await supabase
      .from("employees")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Delete employee error:", error.message);
      throw new Error(error.message);
    }

    setEmployees((prev) => prev.filter((e) => e.id !== id));
  };

  return (
    <EmployeeContext.Provider
      value={{
        employees,
        loading,
        addEmployee,
        updateEmployee,
        deleteEmployee,
        refreshEmployees,
      }}
    >
      {children}
    </EmployeeContext.Provider>
  );
}

export const useEmployees = () => {
  const ctx = useContext(EmployeeContext);
  if (!ctx) throw new Error("useEmployees must be used within EmployeeProvider");
  return ctx;
};
