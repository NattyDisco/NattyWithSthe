import { Link, useLocation } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  FileText,
  Clock,
  DollarSign,
  Settings,
  ClipboardList,
  Megaphone,
  Receipt,
  BarChart3,
  Workflow,
} from "lucide-react";
import { useSystemSettings } from "@/context/SystemSettingsContext";

const menuItems = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard },
  { path: "/employees", label: "Employees", icon: Users },
  { path: "/attendance", label: "Attendance", icon: CalendarCheck },
  { path: "/leave-requests", label: "Leave Requests", icon: Clock },
  { path: "/payroll", label: "Payroll", icon: DollarSign },
  { path: "/documents", label: "Documents", icon: FileText },
  { path: "/tasks", label: "Tasks", icon: ClipboardList },
  { path: "/workflows", label: "Workflows", icon: Workflow },
  { path: "/announcements", label: "Announcements", icon: Megaphone },
  { path: "/pos", label: "POS", icon: Receipt },
  { path: "/reports", label: "Reports", icon: BarChart3 },
  { path: "/settings", label: "Settings", icon: Settings },
];

export function AppSidebar() {
  const location = useLocation();
  const { settings } = useSystemSettings();

  return (
    <Sidebar variant="floating" className="border-r-0">
      <SidebarContent>
        <div className="p-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary to-accent text-white flex items-center justify-center shadow-lg">
              <span className="font-bold text-lg">{settings.companyName?.charAt(0) || "E"}</span>
            </div>
            <div className="min-w-0">
              <p className="font-bold text-sm leading-tight truncate">{settings.companyName || "Employee Biz Hub"}</p>
              <p className="text-[11px] text-muted-foreground truncate">Admin Panel</p>
            </div>
          </div>
        </div>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => {
                const isActive = location.pathname === item.path || 
                  (item.path !== "/" && location.pathname.startsWith(item.path));
                return (
                  <SidebarMenuItem key={item.path}>
                    <SidebarMenuButton asChild isActive={isActive} tooltip={item.label}>
                      <Link to={item.path}>
                        <item.icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
