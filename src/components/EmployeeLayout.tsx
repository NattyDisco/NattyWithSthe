import { Outlet, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { Menu, X, Building2, Bell } from "lucide-react";
import { EmployeeSidebar } from "@/components/employee/EmployeeSidebar";
import { useSystemSettings } from "@/context/SystemSettingsContext";

export const EmployeeLayout = () => {
  const navigate = useNavigate();
  const { settings } = useSystemSettings();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const session = sessionStorage.getItem("employee_session");
    if (!session) navigate("/auth");
  }, [navigate]);

  return (
    <div className="min-h-[100dvh] flex bg-gradient-to-br from-slate-50/50 to-white dark:from-slate-900/50 dark:to-slate-950" style={{ "--sidebar-width-mobile": "18rem" } as React.CSSProperties}>
      {}
      <div className="hidden md:flex">
        <EmployeeSidebar />
      </div>

      {}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="absolute left-0 top-0 h-full w-[--sidebar-width-mobile]">
            <EmployeeSidebar />
          </div>
          <button
            className="absolute right-3 top-3 text-white h-10 w-10 rounded-full bg-black/20 flex items-center justify-center hover:bg-black/40 transition-colors z-10"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            <X className="h-6 w-6" />
          </button>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        {}
        <header className="md:hidden flex items-center justify-between px-4 py-3 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-border/60 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-primary to-accent text-white flex items-center justify-center shadow-lg">
              <Building2 className="h-5 w-5" />
            </div>
            <span className="font-bold text-sm">{settings.companyName || "Company"}</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="h-5 w-5" />
              <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-destructive" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => setMobileOpen(true)}>
              <Menu className="h-5 w-5" />
            </Button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-7xl 2xl:max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
