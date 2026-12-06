import React, { useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "glass" | "solid" | "ghost";
  size?: "sm" | "md" | "lg";
  children: React.ReactNode;
}

export const GlassButton: React.FC<GlassButtonProps> = ({
  variant = "glass",
  size = "md",
  className,
  children,
  onClick,
  ...props
}) => {
  const btnRef = useRef<HTMLButtonElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  // Subtle magnetic hover feel from emil-design-eng
  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    setOffset({ x: x * 0.15, y: y * 0.15 });
  };

  const handleMouseLeave = () => {
    setOffset({ x: 0, y: 0 });
  };

  const sizeClasses = {
    sm: "h-8 px-3 text-[11px]",
    md: "h-11 px-6 text-label-md",
    lg: "h-12 px-8 text-sm",
  }[size];

  const variantClasses = {
    glass:
      "bg-surface-container-high/90 hover:bg-surface-bright text-primary border border-white/10 shadow-[0_0_24px_-4px_rgba(255,255,255,0.06)] hover:shadow-[0_0_32px_0px_rgba(255,255,255,0.15)]",
    solid:
      "bg-primary text-black hover:bg-white/90 font-medium",
    ghost:
      "bg-transparent text-outline hover:text-primary hover:bg-white/[0.06] border border-transparent",
  }[variant];

  return (
    <button
      ref={btnRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        transition: offset.x === 0 ? "transform 350ms cubic-bezier(0.16, 1, 0.3, 1)" : "none",
      }}
      className={cn(
        "group relative inline-flex items-center justify-center gap-2.5 rounded-full font-sans transition-all duration-200 select-none cursor-pointer active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none",
        sizeClasses,
        variantClasses,
        className
      )}
      onClick={onClick}
      {...props}
    >
      {children}
    </button>
  );
};
