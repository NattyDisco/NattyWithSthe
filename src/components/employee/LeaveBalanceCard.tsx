import { type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";

interface LeaveBalanceCardProps {
  type: string;
  color: string;
  icon: LucideIcon;
  entitled: number;
  used: number;
  pending: number;
  remaining: number;
  variant?: "compact" | "full";
  className?: string;
}

export const LeaveBalanceCard = ({
  type,
  color,
  icon: Icon,
  entitled,
  used,
  pending,
  remaining,
  variant = "full",
  className,
}: LeaveBalanceCardProps) => {
  const usagePercent = entitled > 0 ? Math.round(((used + pending) / entitled) * 100) : 0;

  if (variant === "compact") {
    return (
      <div
        className={cn(
          "rounded-xl border border-border/60 p-3 flex items-center gap-3 bg-card shadow-sm transition-all hover:shadow-md",
          className
        )}
      >
        <div className="h-10 w-10 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: `${color}1a`, color }}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{type}</p>
          <p className="text-xs text-muted-foreground">{remaining} remaining</p>
        </div>
        <div className="h-1.5 w-16 rounded-full bg-muted overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500 ease-out"
            style={{ width: `${Math.min(usagePercent, 100)}%`, backgroundColor: color }}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-2xl border border-border/60 p-5 bg-card shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5",
        className
      )}
    >
      <div className="flex items-center gap-3 mb-4">
        <div className="h-12 w-12 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: `${color}1a`, color }}>
          <Icon className="h-6 w-6" />
        </div>
        <div>
          <p className="font-semibold">{type}</p>
          <p className="text-xs text-muted-foreground">Entitled: {entitled} days</p>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3 mb-4 text-center">
        <div>
          <p className="text-lg font-bold">{used}</p>
          <p className="text-[11px] text-muted-foreground">Used</p>
        </div>
        <div>
          <p className="text-lg font-bold">{pending}</p>
          <p className="text-[11px] text-muted-foreground">Pending</p>
        </div>
        <div>
          <p className="text-lg font-bold" style={{ color }}>{remaining}</p>
          <p className="text-[11px] text-muted-foreground">Remaining</p>
        </div>
      </div>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Usage</span>
          <span className="font-medium">{usagePercent}%</span>
        </div>
        <Progress value={usagePercent} className="h-2" />
      </div>
    </div>
  );
};
