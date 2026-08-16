import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Check, Clock, X, MessageSquare, User, ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

interface TimelineStep {
  id: string;
  step: number;
  label: string;
  status: "pending" | "approved" | "rejected" | "current";
  approver_name?: string;
  approver_email?: string;
  timestamp?: string;
  comment?: string;
}

interface LeaveTimelineProps {
  requestId: string;
  steps?: TimelineStep[];
  currentStep?: number;
  className?: string;
}

const defaultSteps: TimelineStep[] = [
  { id: "1", step: 1, label: "Submitted", status: "approved", approver_name: "Employee", timestamp: "2026-01-15T09:00:00Z" },
  { id: "2", step: 2, label: "Manager Review", status: "approved", approver_name: "Sarah Manager", timestamp: "2026-01-15T14:30:00Z", comment: "Approved - sufficient balance" },
  { id: "3", step: 3, label: "HR Review", status: "current", approver_name: "Pending" },
  { id: "4", step: 4, label: "Final Approved", status: "pending" },
];

const stepIcons = {
  pending: Clock,
  approved: Check,
  rejected: X,
  current: Clock,
};

const statusColors: Record<string, string> = {
  pending: "bg-muted text-muted-foreground",
  approved: "bg-success/15 text-success border-success/30",
  rejected: "bg-destructive/15 text-destructive border-destructive/30",
  current: "bg-primary/15 text-primary border-primary/30",
};

export function LeaveTimeline({ requestId, steps = defaultSteps, currentStep = 2, className }: LeaveTimelineProps) {
  const [expandedStep, setExpandedStep] = useState<string | null>(steps.find(s => s.status === "current")?.id || null);

  return (
    <Card className={cn("border-border/60 shadow-sm", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-primary" />
          Approval Timeline
          <span className="text-xs font-normal text-muted-foreground ml-auto">{requestId}</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[300px] pr-2">
          <div className="space-y-0 relative">
            <div className="absolute left-4 top-2 bottom-2 w-0.5 bg-border/60" />
            {steps.map((step, idx) => {
              const Icon = stepIcons[step.status];
              const isExpanded = expandedStep === step.id;
              const isLast = idx === steps.length - 1;

              return (
                <div key={step.id} className="relative pb-6 last:pb-0">
                  <div className={cn(
                    "absolute left-3 top-1 w-3 h-3 rounded-full border-2 z-10",
                    step.status === "approved" && "bg-success border-success",
                    step.status === "rejected" && "bg-destructive border-destructive",
                    step.status === "current" && "bg-primary border-primary animate-pulse",
                    step.status === "pending" && "bg-muted border-muted-foreground/30",
                  )} />

                  <div className="ml-10">
                    <div
                      className="flex items-center gap-2 cursor-pointer group"
                      onClick={() => setExpandedStep(isExpanded ? null : step.id)}
                    >
                      <Badge variant="outline" className={cn("text-[10px] uppercase tracking-wider", statusColors[step.status])}>
                        {step.label}
                      </Badge>
                      {isExpanded ? (
                        <ChevronDown className="h-3 w-3 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="h-3 w-3 text-muted-foreground" />
                      )}
                    </div>

                    <div className="flex items-center gap-2 mt-1">
                      <User className="h-3 w-3 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">
                        {step.approver_name || "Unknown"}
                      </span>
                      {step.timestamp && (
                        <span className="text-[10px] text-muted-foreground/60">
                          {format(new Date(step.timestamp), "MMM dd, HH:mm")}
                        </span>
                      )}
                    </div>

                    {isExpanded && step.comment && (
                      <div className="mt-2 ml-2 pl-3 border-l-2 border-primary/20">
                        <p className="text-xs text-muted-foreground italic">"{step.comment}"</p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}

export default LeaveTimeline;