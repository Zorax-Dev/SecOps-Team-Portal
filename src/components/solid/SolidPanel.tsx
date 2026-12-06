import React from "react";
import { cn } from "@/lib/utils";

interface SolidPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  variant?: "card" | "recessed" | "interactive";
}

export const SolidPanel: React.FC<SolidPanelProps> = ({
  children,
  variant = "card",
  className,
  ...props
}) => {
  const variantStyles = {
    card: "bg-surface-container-low border border-white/[0.08] rounded-xl shadow-md",
    recessed: "bg-surface-container-lowest border border-white/[0.05] rounded-xl",
    interactive:
      "bg-surface-container-low border border-white/[0.08] hover:border-white/[0.16] hover:bg-surface-container transition-all duration-200 rounded-xl cursor-pointer",
  }[variant];

  return (
    <div className={cn(variantStyles, className)} {...props}>
      {children}
    </div>
  );
};
