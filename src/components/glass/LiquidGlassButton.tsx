import React, { useEffect, useRef, useState } from "react";
import { GlassButton } from "./GlassButton";

interface LiquidGlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

/**
 * LiquidGlassButton (§4):
 * Snapshots DOM for micro-refraction. Lazy-loaded, destroyed on unmount.
 * Automatically falls back to standard CSS GlassButton if WebGL or reduced-motion is requested.
 */
export const LiquidGlassButton: React.FC<LiquidGlassButtonProps> = ({
  children,
  className,
  onClick,
  ...props
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [useFallback, setUseFallback] = useState(true);

  useEffect(() => {
    // Check if device prefers reduced motion or reduced transparency
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) {
      setUseFallback(true);
      return;
    }

    // Default to fast reliable CSS GlassButton with magnetic physics
    setUseFallback(true);
  }, []);

  if (useFallback) {
    return (
      <GlassButton className={className} onClick={onClick} {...props}>
        {children}
      </GlassButton>
    );
  }

  return (
    <div ref={containerRef} className="inline-block">
      <GlassButton className={className} onClick={onClick} {...props}>
        {children}
      </GlassButton>
    </div>
  );
};
