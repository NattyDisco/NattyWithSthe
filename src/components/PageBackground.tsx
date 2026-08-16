import { type ReactNode } from "react";

export type PageBgVariant =
  | "auth"
  | "dashboard"
  | "tasks"
  | "attendance"
  | "leave"
  | "payroll"
  | "employees"
  | "documents"
  | "announcements"
  | "reports"
  | "pos"
  | "settings"
  | "employee-dashboard"
  | "employee-attendance"
  | "employee-leave"
  | "employee-documents"
  | "employee-profile"
  | "employee-notifications"
  | "notfound";

const backgrounds: Record<PageBgVariant, string> = {
  auth: "linear-gradient(135deg, #0f172a 0%, #1e3a8a 40%, #312e81 100%)",
  dashboard: "linear-gradient(160deg, #0f172a 0%, #1e40af 45%, #1e3a8a 100%)",
  tasks: "linear-gradient(160deg, #1c1917 0%, #7c2d12 45%, #92400e 100%)",
  attendance: "linear-gradient(160deg, #042f2e 0%, #0e7490 45%, #155e75 100%)",
  leave: "linear-gradient(160deg, #2e1065 0%, #6b21a8 45%, #581c87 100%)",
  payroll: "linear-gradient(160deg, #052e16 0%, #15803d 45%, #166534 100%)",
  employees: "linear-gradient(160deg, #0c4a6e 0%, #0369a1 45%, #075985 100%)",
  documents: "linear-gradient(160deg, #1e293b 0%, #475569 45%, #334155 100%)",
  announcements: "linear-gradient(160deg, #4c0519 0%, #be123c 45%, #9f1239 100%)",
  reports: "linear-gradient(160deg, #172554 0%, #1d4ed8 45%, #1e40af 100%)",
  pos: "linear-gradient(160deg, #431407 0%, #c2410c 45%, #9a3412 100%)",
  settings: "linear-gradient(160deg, #0f172a 0%, #334155 45%, #1e293b 100%)",
  "employee-dashboard": "linear-gradient(160deg, #0f172a 0%, #1e40af 45%, #1e3a8a 100%)",
  "employee-attendance": "linear-gradient(160deg, #042f2e 0%, #0e7490 45%, #155e75 100%)",
  "employee-leave": "linear-gradient(160deg, #2e1065 0%, #6b21a8 45%, #581c87 100%)",
  "employee-documents": "linear-gradient(160deg, #1e293b 0%, #475569 45%, #334155 100%)",
  "employee-profile": "linear-gradient(160deg, #0c4a6e 0%, #0369a1 45%, #075985 100%)",
  "employee-notifications": "linear-gradient(160deg, #4c0519 0%, #be123c 45%, #9f1239 100%)",
  notfound: "linear-gradient(160deg, #0f172a 0%, #334155 45%, #1e293b 100%)",
};

interface PageBackgroundProps {
  variant: PageBgVariant;
  children: ReactNode;
  className?: string;
}

export function PageBackground({ variant, children, className = "" }: PageBackgroundProps) {
  return (
    <div
      className={`relative min-h-[100dvh] w-full ${className}`}
      style={{
        backgroundImage: backgrounds[variant],
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    >
      {/* Dark overlay */}
      <div className="absolute inset-0 bg-black/40" aria-hidden="true" />

      {/* Content */}
      <div className="relative z-10">{children}</div>
    </div>
  );
}
