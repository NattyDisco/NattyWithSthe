import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  CalendarDays,
  CalendarOff,
  FileText,
  UserCircle,
  Bell,
  LogOut,
  Building2,
} from "lucide-react";
import { useEmployeeSession, clearEmployeeSession } from "@/hooks/useEmployeeSession";
import { useNavigate } from "react-router-dom";
import { useSystemSettings } from "@/context/SystemSettingsContext";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

const NAV = [
  { to: "/employee/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/employee/attendance", label: "Attendance", icon: CalendarDays },
  { to: "/employee/leave", label: "Leave", icon: CalendarOff },
  { to: "/employee/documents", label: "Documents", icon: FileText },
  { to: "/employee/profile", label: "My Profile", icon: UserCircle },
  { to: "/employee/notifications", label: "Notifications", icon: Bell },
];

export const EmployeeSidebar = () => {
  const { session } = useEmployeeSession();
  const navigate = useNavigate();
  const { settings } = useSystemSettings();

  const logout = () => {
    clearEmployeeSession();
    navigate("/auth");
  };

  return (
    <aside className="w-64 shrink-0 h-full bg-white dark:bg-slate-900 border-r border-border/60 flex flex-col shadow-sm">
      <div className="px-5 py-5 border-b border-border/60 flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary to-accent text-white flex items-center justify-center shadow-lg">
          <Building2 className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="font-bold leading-tight truncate">{settings.companyName || "Company"}</p>
          <p className="text-[11px] text-muted-foreground truncate">Employee Portal</p>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-gradient-to-r from-primary to-primary/90 text-primary-foreground shadow-md"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )
            }
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-border/60">
        <div className="flex items-center gap-3 px-2 py-2 mb-3 min-w-0">
          <Avatar className="h-9 w-9 border-2 border-primary/20">
            <AvatarFallback className="bg-gradient-to-br from-primary to-accent text-white text-xs font-bold">
              {(session?.name || "E").charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{session?.name}</p>
            <p className="text-[11px] text-muted-foreground truncate">{session?.employee_id || ""}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium text-destructive hover:bg-destructive/10 transition-all duration-200"
        >
          <LogOut className="h-4 w-4" /> Logout
        </button>
      </div>
    </aside>
  );
};
