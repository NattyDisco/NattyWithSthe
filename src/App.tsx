import { useState, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { SidebarProvider } from "@/components/ui/sidebar";
import { Layout } from "@/components/Layout";
import { EmployeeLayout } from "@/components/EmployeeLayout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { EmployeeProvider } from "@/context/EmployeeContext";
import { SystemSettingsProvider } from "@/context/SystemSettingsContext";
import { CompanyProvider } from "@/context/CompanyContext";
import { supabase } from "@/integrations/supabase/client";
import type { Session } from "@supabase/supabase-js";

// Admin Pages
import Dashboard from "./pages/Dashboard";
import Tasks from "./pages/Tasks";
import Attendance from "./pages/Attendance";
import LeaveRequests from "./pages/LeaveRequests";
import LeaveTypes from "./pages/admin/LeaveTypes";
import LeavePolicies from "./pages/admin/LeavePolicies";
import LeaveBalances from "./pages/admin/LeaveBalances";
import LeaveSettings from "./pages/admin/LeaveSettings";
import PublicHolidays from "./pages/admin/PublicHolidays";
import CompanyApprovals from "./pages/admin/CompanyApprovals";
import Payroll from "./pages/Payroll";
import Employees from "./pages/Employees";
import Documents from "./pages/Documents";
import Workflows from "./pages/Workflows";
import POSLayout from "./pages/pos/POSLayout";
import SettingsPage from "./pages/Settings";
import Announcements from "./pages/Announcements";
import Reports from "./pages/Reports";
import LeaveReports from "./pages/hr/LeaveReports";
import LeaveDashboard from "./pages/hr/LeaveDashboard";
import LeaveApprovals from "./pages/manager/LeaveApprovals";
import TeamCalendar from "./pages/manager/TeamCalendar";
import LeaveManagementIndex from "./pages/leave-management";

// Employee Pages
import EmployeeDashboard from "./pages/employee/Dashboard";
import EmployeeAttendance from "./pages/employee/Attendance";
import EmployeeLeaveDashboard from "./pages/employee/LeaveDashboard";
import EmployeeLeaveApply from "./pages/employee/LeaveApply";
import EmployeeLeaveHistory from "./pages/employee/LeaveHistory";
import EmployeeLeaveDetails from "./pages/employee/LeaveDetails";
import EmployeeDocuments from "./pages/employee/Documents";
import EmployeeProfile from "./pages/employee/Profile";
import EmployeeNotifications from "./pages/employee/Notifications";

// Auth Pages
import Auth from "./pages/Auth";
import ResetPassword from "./pages/ResetPassword";
import RegisterCompany from "./pages/RegisterCompany";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

// ===== APP CONTENT =====
const AppContent = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      console.log('Auth state changed:', _event, session?.user?.email);
      setSession(session);
      setLoading(false);
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      console.log('Initial session:', session?.user?.email);
      setSession(session);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  console.log('Current session:', session?.user?.email);

  // Single router for the whole app. Auth/unauthenticated states are
  // handled by dedicated routes (guarded by ProtectedRoute), so redirects
  // such as /auth and /reset-password always resolve to a real page.
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        {/* Public / unauthenticated routes */}
        <Route path="/auth" element={<Auth />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/register-company" element={<RegisterCompany />} />

        {/* Admin Routes */}
        <Route
          path="/"
          element={
            <ProtectedRoute allowedRoles={["super_admin", "admin", "manager"]}>
              <SidebarProvider defaultOpen={true}>
                <Layout />
              </SidebarProvider>
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="tasks" element={<Tasks />} />
          <Route path="attendance" element={<Attendance />} />
          <Route path="leave-requests" element={<LeaveRequests />} />
          <Route path="leave-types" element={<LeaveTypes />} />
          <Route path="leave-policies" element={<LeavePolicies />} />
          <Route path="leave-balances" element={<LeaveBalances />} />
          <Route path="leave-settings" element={<LeaveSettings />} />
          <Route path="public-holidays" element={<PublicHolidays />} />
          <Route path="company-approvals" element={<CompanyApprovals />} />
          <Route path="payroll" element={<Payroll />} />
          <Route path="employees" element={<Employees />} />
          <Route path="documents" element={<Documents />} />
          <Route path="workflows" element={<Workflows />} />
          <Route path="announcements" element={<Announcements />} />
          <Route path="reports" element={<Reports />} />
          <Route path="pos" element={<POSLayout />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="leave-approvals" element={<LeaveApprovals />} />
          <Route path="team-calendar" element={<TeamCalendar />} />
          <Route path="leave-management" element={<LeaveManagementIndex />} />
          <Route path="hr/leave-dashboard" element={<LeaveDashboard />} />
          <Route path="hr/leave-reports" element={<LeaveReports />} />
        </Route>

        {/* Employee Routes */}
        <Route
          path="/employee"
          element={
            <ProtectedRoute allowedRoles={["employee"]}>
              <EmployeeLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/employee/dashboard" replace />} />
          <Route path="dashboard" element={<EmployeeDashboard />} />
          <Route path="attendance" element={<EmployeeAttendance />} />
          <Route path="leave" element={<EmployeeLeaveDashboard />} />
          <Route path="leave/apply" element={<EmployeeLeaveApply />} />
          <Route path="leave/history" element={<EmployeeLeaveHistory />} />
          <Route path="leave/:id" element={<EmployeeLeaveDetails />} />
          <Route path="documents" element={<EmployeeDocuments />} />
          <Route path="profile" element={<EmployeeProfile />} />
          <Route path="notifications" element={<EmployeeNotifications />} />
        </Route>

        {/* 404 */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
};

// ===== MAIN APP =====
const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <SystemSettingsProvider>
          <EmployeeProvider>
            <CompanyProvider>
              <Toaster />
              <Sonner />
              <AppContent />
            </CompanyProvider>
          </EmployeeProvider>
        </SystemSettingsProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
