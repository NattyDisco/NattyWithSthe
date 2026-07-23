import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useUserRole } from "@/hooks/useUserRole";

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: ("super_admin" | "admin" | "manager" | "employee")[];
}

export const getEmployeeSession = () => {
  try {
    const raw = sessionStorage.getItem('employee_session');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const ProtectedRoute = ({ children, allowedRoles = [] }: ProtectedRouteProps) => {
  const { roles, loading, isAdmin, isSuperAdmin, isManager } = useUserRole();
  const [isEmployee, setIsEmployee] = useState(false);
  const [session, setSession] = useState<any>(null);
  const [checking, setChecking] = useState(true);
  const location = useLocation();

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        setSession(session);

        const empSession = getEmployeeSession();
        setIsEmployee(!!empSession);
      } catch (error) {
        console.error('Auth check error:', error);
      } finally {
        setChecking(false);
      }
    };
    checkAuth();
  }, []);

  if (loading || checking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
      </div>
    );
  }

  const isAuthenticated = session !== null || isEmployee;

  if (!isAuthenticated) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  if (allowedRoles.length > 0) {
    const hasAllowedRole = allowedRoles.some(role => {
      if (role === 'admin') return isAdmin || isSuperAdmin;
      if (role === 'super_admin') return isSuperAdmin;
      if (role === 'manager') return isManager;
      if (role === 'employee') return isEmployee || roles.includes('employee');
      return roles.includes(role);
    });

    if (!hasAllowedRole) {
      // Role mismatch: route to the correct home.
      if (isAdmin || isSuperAdmin || isManager) {
        return <Navigate to="/dashboard" replace />;
      }
      if (isEmployee || roles.includes('employee')) {
        return <Navigate to="/employee/dashboard" replace />;
      }
      return <Navigate to="/auth" replace />;
    }
  }

  return <>{children}</>;
};
