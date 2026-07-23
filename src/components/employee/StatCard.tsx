import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  icon: LucideIcon;
  color?: string;
  hint?: string;
}

export const StatCard = ({ label, value, icon: Icon, color = "#6366f1", hint }: StatCardProps) => {
  return (
    <Card className="overflow-hidden border-border/60 shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-4 flex items-center gap-4">
        <div
          className="h-12 w-12 rounded-xl flex items-center justify-center shrink-0"
          style={{ backgroundColor: `${color}1a`, color }}
        >
          <Icon className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <p className="text-2xl font-bold leading-tight truncate">{value}</p>
          <p className="text-xs text-muted-foreground truncate">{label}</p>
          {hint && <p className="text-[11px] text-muted-foreground/70 truncate">{hint}</p>}
        </div>
      </CardContent>
    </Card>
  );
};

export const SectionCard = ({
  title,
  icon: Icon,
  action,
  children,
  className,
}: {
  title: string;
  icon?: LucideIcon;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) => {
  return (
    <Card className={cn("border-border/60 shadow-sm", className)}>
      <div className="flex items-center justify-between px-5 pt-4 pb-2">
        <h3 className="flex items-center gap-2 font-semibold text-sm text-foreground">
          {Icon && <Icon className="h-4 w-4 text-primary" />}
          {title}
        </h3>
        {action}
      </div>
      <div className="px-5 pb-5 pt-1">{children}</div>
    </Card>
  );
};
