import { LayoutDashboard, CheckSquare, CalendarCheck, CalendarOff, DollarSign, Users, ShoppingCart, FileText, Settings, Megaphone, BarChart3 } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem,
} from "@/components/ui/sidebar";

const mainItems = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Tasks", url: "/tasks", icon: CheckSquare },
  { title: "Attendance", url: "/attendance", icon: CalendarCheck },
  { title: "Leave Management", url: "/leave-requests", icon: CalendarOff },
  { title: "Payroll", url: "/payroll", icon: DollarSign },
];

const managementItems = [
  { title: "Employees", url: "/employees", icon: Users },
  { title: "Documents", url: "/documents", icon: FileText },
  { title: "Announcements", url: "/announcements", icon: Megaphone },
  { title: "Reports", url: "/reports", icon: BarChart3 },
  { title: "POS System", url: "/pos", icon: ShoppingCart },
];

const systemItems = [
  { title: "Settings", url: "/settings", icon: Settings },
];

function SidebarSection({ label, items }: { label: string; items: typeof mainItems }) {
  return (
    <SidebarGroup>
      <SidebarGroupLabel>{label}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton asChild>
                <NavLink to={item.url} end={item.url === "/"}>
                  <item.icon className="h-4 w-4" />
                  <span>{item.title}</span>
                </NavLink>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

export function AppSidebar() {
  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        <div className="p-4 mb-2">
          <h2 className="text-lg font-bold tracking-tight">HR System</h2>
        </div>
        <SidebarSection label="Main" items={mainItems} />
        <SidebarSection label="Management" items={managementItems} />
        <SidebarSection label="System" items={systemItems} />
      </SidebarContent>
    </Sidebar>
  );
}
