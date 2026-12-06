import React from "react";
import { useEffects, type EffectsMode } from "../effects/EffectsContext";
import { Sparkles, Activity, EyeOff } from "lucide-react";

export const EffectsToggle: React.FC = () => {
  const { mode, setMode } = useEffects();

  const options: { id: EffectsMode; label: string; icon: React.ReactNode }[] = [
    { id: "full", label: "Full", icon: <Sparkles className="w-3 h-3" /> },
    { id: "reduced", label: "Reduced", icon: <Activity className="w-3 h-3" /> },
    { id: "off", label: "Off", icon: <EyeOff className="w-3 h-3" /> },
  ];

  return (
    <div
      className="inline-flex items-center gap-1 p-1 rounded-full bg-surface-container-low border border-white/10 text-xs"
      role="radiogroup"
      aria-label="Visual effects mode"
    >
      {options.map((opt) => {
        const isActive = mode === opt.id;
        return (
          <button
            key={opt.id}
            role="radio"
            aria-checked={isActive}
            onClick={() => setMode(opt.id)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full transition-all duration-200 font-mono text-[11px] ${
              isActive
                ? "bg-white text-black font-medium shadow-sm"
                : "text-outline hover:text-on-surface"
            }`}
          >
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
};
