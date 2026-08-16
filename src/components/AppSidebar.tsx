import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSystemSettings } from "@/context/SystemSettingsContext";
import { useUserRole } from "@/hooks/useUserRole";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  LayoutDashboard,
  Users,
  Clock,
  CalendarDays,
  ClipboardList,
  CheckCircle,
  WalletCards,
  Calendar,
  BarChart3,
  Tags,
  FileText,
  CalendarCheck,
  Banknote,
  Files,
  ListChecks,
  GitBranch,
  Megaphone,
  ShoppingCart,
  BarChart,
  Settings,
  ChevronRight,
  LogOut,
  User,
  Shield,
  X,
  Building2,
} from "lucide-react";

const mainNav = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard },
  { path: "/employees", label: "Employees", icon: Users },
  { path: "/attendance", label: "Attendance", icon: Clock },
];

const leaveManagementNav = [
  { path: "/hr/leave-dashboard", label: "Overview", icon: LayoutDashboard },
  { path: "/leave-requests", label: "Leave Requests", icon: ClipboardList },
  { path: "/leave-approvals", label: "Leave Approvals", icon: CheckCircle },
  { path: "/leave-balances", label: "Leave Balances", icon: WalletCards },
  { path: "/team-calendar", label: "Team Calendar", icon: Calendar },
  { path: "/hr/leave-reports", label: "Leave Reports", icon: BarChart3 },
];

const leaveConfigNav = [
  { path: "/leave-types", label: "Leave Types", icon: Tags },
  { path: "/leave-policies", label: "Leave Policies", icon: FileText },
  { path: "/public-holidays", label: "Public Holidays", icon: CalendarCheck },
  { path: "/leave-settings", label: "Leave Settings", icon: Settings },
];

const peopleHrNav = [
  { path: "/payroll", label: "Payroll", icon: Banknote },
  { path: "/documents", label: "Documents", icon: Files },
  { path: "/tasks", label: "Tasks", icon: ListChecks },
  { path: "/workflows", label: "Workflows", icon: GitBranch },
  { path: "/announcements", label: "Announcements", icon: Megaphone },
];

const businessNav = [
  { path: "/pos", label: "POS", icon: ShoppingCart },
  { path: "/reports", label: "Reports", icon: BarChart },
];

const systemNav = [
  { path: "/company-approvals", label: "Company Approvals", icon: Building2 },
  { path: "/settings", label: "Settings", icon: Settings }
];

const LEAVE_ROUTES = [
  "/hr/leave-dashboard",
  "/leave-requests",
  "/leave-approvals",
  "/leave-balances",
  "/team-calendar",
  "/hr/leave-reports",
  "/leave-types",
  "/leave-policies",
  "/public-holidays",
  "/leave-settings",
];

const LEAVE_CONFIG_ROUTES = [
  "/leave-types",
  "/leave-policies",
  "/public-holidays",
  "/leave-settings",
];

const isRouteActive = (path: string, current: string) => {
  if (path === "/") return current === "/";
  return current === path || current.startsWith(path + "/");
};

const isLeaveRoute = (current: string) =>
  LEAVE_ROUTES.some((route) => isRouteActive(route, current));

const isLeaveConfigRoute = (current: string) =>
  LEAVE_CONFIG_ROUTES.some((route) => isRouteActive(route, current));

export function AppSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { settings } = useSystemSettings();
  const { isAdmin, isSuperAdmin, isManager } = useUserRole();
  const { isMobile, state, openMobile, setOpenMobile, toggleSidebar } = useSidebar();
  const isCollapsed = state === "collapsed";

  const [leaveOpen, setLeaveOpen] = useState(() => {
    if (isLeaveRoute(location.pathname)) return true;
    const saved = localStorage.getItem("sidebar_leave_open");
    return saved === "true";
  });
  const [configOpen, setConfigOpen] = useState(() => {
    return isLeaveConfigRoute(location.pathname) || false;
  });

  // Auto-expand Leave Management when on a leave route
  useEffect(() => {
    if (isLeaveRoute(location.pathname)) {
      setLeaveOpen(true);
      if (isLeaveConfigRoute(location.pathname)) {
        setConfigOpen(true);
      }
    }
  }, [location.pathname]);

  // Persist user's Leave Management preference
  useEffect(() => {
    if (!isLeaveRoute(location.pathname)) {
      localStorage.setItem("sidebar_leave_open", String(leaveOpen));
    }
  }, [leaveOpen, location.pathname]);

  // Fetch user profile for the footer
  const [userName, setUserName] = useState<string>("");
  const [userEmail, setUserEmail] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  useEffect(() => {
    const loadUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setUserEmail(user.email || "");
      const { data } = await supabase
        .from("profiles")
        .select("display_name, avatar_url")
        .eq("user_id", user.id)
        .single();
      if (data) {
        setUserName(data.display_name || user.email?.split("@")[0] || "User");
        setAvatarUrl(data.avatar_url);
      } else {
        setUserName(user.email?.split("@")[0] || "User");
      }
    };
    loadUser();
  }, []);

  const getRoleLabel = () => {
    if (isSuperAdmin) return "Super Admin";
    if (isAdmin) return "Administrator";
    if (isManager) return "Manager";
    return "Admin";
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    sessionStorage.removeItem("employee_session");
    toast.success("Logged out successfully");
    navigate("/auth");
  };

  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const renderNavItem = (
    item: { path: string; label: string; icon: React.ElementType },
    isSub = false,
  ) => {
    const active = isRouteActive(item.path, location.pathname);
    const Icon = item.icon;
    return (
      <SidebarMenuItem key={item.path}>
        {isSub ? (
          <SidebarMenuSubButton asChild isActive={active} tooltip={item.label}>
            <Link to={item.path}>
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          </SidebarMenuSubButton>
        ) : (
          <SidebarMenuButton asChild isActive={active} tooltip={item.label}>
            <Link to={item.path}>
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          </SidebarMenuButton>
        )}
      </SidebarMenuItem>
    );
  };

  return (
    <Sidebar
      variant="floating"
      className="z-[40] border-border/60 shadow-xl"
      {...(isCollapsed ? { collapsible: "icon" } : {})}
    >
      {/* Company Header */}
      <SidebarHeader className="border-b border-border/60">
        <div className="flex items-center gap-3 p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent text-white font-bold text-lg shadow-lg">
            {settings.companyName?.charAt(0) || "E"}
          </div>
          <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
            <p className="font-bold text-sm leading-tight truncate">{settings.companyName || "My Company"}</p>
            <p className="text-[11px] text-muted-foreground truncate">Administration</p>
          </div>
          {!isCollapsed && (
            <SidebarTrigger className="hidden sm:flex h-7 w-7 opacity-60 hover:opacity-100" />
          )}
          {isMobile && (
            <Button
              variant="ghost"
              size="icon"
              className="sm:hidden h-8 w-8 text-muted-foreground hover:text-foreground"
              onClick={() => setOpenMobile(false)}
              aria-label="Close menu"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </SidebarHeader>

      {/* Scrollable Navigation */}
      <SidebarContent>
        {/* MAIN */}
        <SidebarGroup>
          <div className="px-4 mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60 group-data-[collapsible=icon]:hidden">
            Main
          </div>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainNav.map((item) => renderNavItem(item))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* PEOPLE & HR */}
        <SidebarGroup>
          <div className="px-4 mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60 group-data-[collapsible=icon]:hidden">
            People & HR
          </div>
          <SidebarGroupContent>
            <SidebarMenu>
              {/* Leave Management collapsible group */}
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild={false}
                  tooltip="Leave Management"
                  className={cn(
                    "w-full cursor-pointer justify-between",
                    isLeaveRoute(location.pathname) && "bg-accent/50 font-medium",
                    !leaveOpen && isCollapsed && "justify-center",
                  )}
                  onClick={() => setLeaveOpen(!leaveOpen)}
                >
                  <div className="flex w-full items-center gap-2">
                    <CalendarDays className="h-4 w-4" />
                    <span>Leave Management</span>
                    {!isCollapsed && (
                      <ChevronRight
                        className={cn(
                          "ml-auto h-4 w-4 shrink-0 transition-transform duration-200",
                          leaveOpen && "rotate-90",
                        )}
                      />
                    )}
                  </div>
                </SidebarMenuButton>

                {leaveOpen && (
                  <SidebarMenuSub className="mt-1 border-l border-border/30 pl-0 md:pl-3.5">
                    <div className="border-l border-border/30 pl-0 md:pl-3.5">
                      {leaveManagementNav.map((item) => (
                        <SidebarMenuItem key={item.path}>
                          <SidebarMenuSubButton
                            asChild
                            isActive={isRouteActive(item.path, location.pathname)}
                            tooltip={item.label}
                          >
                            <Link to={item.path}>
                              <item.icon className="h-3.5 w-3.5" />
                              <span>{item.label}</span>
                            </Link>
                          </SidebarMenuSubButton>
                        </SidebarMenuItem>
                      ))}

                      {/* Configuration collapsible subgroup */}
                      <SidebarMenuItem>
                        <SidebarMenuButton
                          asChild={false}
                          tooltip="Configuration"
                          className={cn(
                            "w-full cursor-pointer justify-between py-1.5",
                            isLeaveConfigRoute(location.pathname) && "bg-accent/40 font-medium",
                          )}
                          onClick={() => setConfigOpen(!configOpen)}
                        >
                          <div className="flex w-full items-center gap-2">
                            <Settings className="h-3.5 w-3.5" />
                            <span>Configuration</span>
                            <ChevronRight
                              className={cn(
                                "ml-auto h-3.5 w-3.5 shrink-0 transition-transform duration-200",
                                configOpen && "rotate-90",
                              )}
                            />
                          </div>
                        </SidebarMenuButton>

                        {configOpen && (
                          <div className="ml-4 pl-3 border-l border-border/30 mt-1 space-y-0.5">
                            {leaveConfigNav.map((item) => {
                              const active = isRouteActive(item.path, location.pathname);
                              const Icon = item.icon;
                              return (
                                <Link
                                  key={item.path}
                                  to={item.path}
                                  className={cn(
                                    "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-sidebar-foreground outline-none transition-colors",
                                    active
                                      ? "bg-accent text-accent-foreground font-medium"
                                      : "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                                  )}
                                >
                                  <Icon className="h-3.5 w-3.5" />
                                  <span>{item.label}</span>
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </SidebarMenuItem>
                    </div>
                  </SidebarMenuSub>
                )}
              </SidebarMenuItem>

              {peopleHrNav.map((item) => renderNavItem(item))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* BUSINESS */}
        <SidebarGroup>
          <div className="px-4 mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60 group-data-[collapsible=icon]:hidden">
            Business
          </div>
          <SidebarGroupContent>
            <SidebarMenu>
              {businessNav.map((item) => renderNavItem(item))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* SYSTEM */}
        <SidebarGroup>
          <div className="px-4 mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60 group-data-[collapsible=icon]:hidden">
            System
          </div>
          <SidebarGroupContent>
            <SidebarMenu>
              {systemNav.map((item) => renderNavItem(item))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* User Profile Footer */}
      <SidebarFooter className="border-t border-border/60">
        <div className="p-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className={cn(
                  "w-full justify-start gap-3 rounded-xl p-2 text-left",
                  isCollapsed && "justify-center p-2",
                )}
              >
                <Avatar className="h-9 w-9 shrink-0 border-2 border-primary/20">
                  <AvatarImage src={avatarUrl || undefined} alt={userName} />
                  <AvatarFallback className="bg-gradient-to-br from-primary to-accent text-white text-xs font-bold">
                    {initials || "U"}
                  </AvatarFallback>
                </Avatar>
                {!isCollapsed && (
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate">{userName || "User"}</p>
                    <p className="text-xs text-muted-foreground truncate">{getRoleLabel()}</p>
                  </div>
                )}
                {!isCollapsed && <ChevronRight className="ml-auto h-4 w-4 opacity-50" />}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="start" className="w-56">
              <DropdownMenuLabel>
                <div>
                  <p className="font-medium">{userName || "User"}</p>
                  <p className="text-xs text-muted-foreground">{userEmail}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate("/settings?tab=profile")} className="cursor-pointer gap-2">
                <User className="h-4 w-4" />
                Profile
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate("/settings")} className="cursor-pointer gap-2">
                <Shield className="h-4 w-4" />
                Account Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={handleLogout}
                className="cursor-pointer gap-2 text-destructive focus:text-destructive"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}

export { AppSidebar as default };
