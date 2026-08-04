import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border-0 px-3 py-1 text-xs font-bold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 hover:scale-105",
  {
    variants: {
      variant: {
        default: "bg-gradient-to-r from-primary to-primary/80 text-primary-foreground shadow-md",
        secondary: "bg-gradient-to-r from-secondary to-secondary/80 text-secondary-foreground shadow-sm",
        destructive: "bg-gradient-to-r from-destructive to-destructive/80 text-destructive-foreground shadow-md",
        outline: "text-foreground border-2 border-border bg-transparent",
        success: "bg-gradient-to-r from-success to-success/80 text-success-foreground shadow-md",
        warning: "bg-gradient-to-r from-warning to-warning/80 text-warning-foreground shadow-md",
        info: "bg-gradient-to-r from-info to-info/80 text-info-foreground shadow-md",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
