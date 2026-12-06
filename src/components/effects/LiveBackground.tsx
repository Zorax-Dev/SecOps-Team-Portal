import React, { useState, useEffect } from "react";
import { useEffects } from "./EffectsContext";

export const LiveBackground: React.FC = () => {
  const { mode } = useEffects();
  const [tabHidden, setTabHidden] = useState(false);

  useEffect(() => {
    const handleVisibility = () => {
      setTabHidden(document.hidden);
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  if (mode === "off") {
    return (
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-[#000000]"
        aria-hidden="true"
      />
    );
  }

  const isReduced = mode === "reduced" || tabHidden;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#000000]"
      aria-hidden="true"
    >
      {/* Soft Ambient White Blob 1 (Top Right) */}
      <div
        className={`pointer-events-none absolute -top-40 -right-40 w-[600px] h-[600px] rounded-full bg-white/[0.04] blur-[140px] ${
          isReduced ? "" : "blob-drift-1"
        }`}
      />

      {/* Soft Ambient White Blob 2 (Bottom Left) */}
      <div
        className={`pointer-events-none absolute -bottom-40 -left-40 w-[550px] h-[550px] rounded-full bg-white/[0.03] blur-[130px] ${
          isReduced ? "" : "blob-drift-2"
        }`}
      />

      {/* Top Center Diffused Radial Glow */}
      <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-gradient-to-b from-white/[0.05] via-transparent to-transparent blur-2xl" />

      {/* Micro-dot Film Grain Matrix */}
      <div className="pointer-events-none fixed inset-0 opacity-[0.025] mix-blend-screen grain-overlay" />
    </div>
  );
};

