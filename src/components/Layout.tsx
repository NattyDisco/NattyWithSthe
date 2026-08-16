import { Outlet } from "react-router-dom";
import { AppSidebar } from "./AppSidebar";
import { TopBar } from "./TopBar";
import { SidebarTrigger } from "@/components/ui/sidebar";

export const Layout = () => {
  return (
    <div className="flex min-h-[100dvh] w-full">
      <AppSidebar />
      <div className="flex flex-1 flex-col overflow-hidden min-w-0">
        {}
        <header className="md:hidden flex items-center justify-between px-4 h-14 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-b border-border/60 sticky top-0 z-40 shrink-0">
          <SidebarTrigger className="hover:bg-muted/50" />
          <span className="font-bold text-sm tracking-tight">Employee Biz Hub</span>
          <div className="w-8" />
        </header>
        <TopBar />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 min-w-0 bg-gradient-to-br from-slate-50/50 to-white dark:from-slate-900/50 dark:to-slate-950">
          <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
