import React, { createContext, useContext, useState, useEffect } from "react";

export type EffectsMode = "full" | "reduced" | "off";

interface EffectsContextType {
  mode: EffectsMode;
  setMode: (mode: EffectsMode) => void;
}

const EffectsContext = createContext<EffectsContextType>({
  mode: "full",
  setMode: () => {},
});

export const EffectsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setModeState] = useState<EffectsMode>("full");

  const setMode = (newMode: EffectsMode) => {
    setModeState(newMode);
    try {
      localStorage.setItem("atelier_effects_mode", newMode);
    } catch {}
  };

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("effects-reduced", "effects-off");
    root.classList.add("effects-full");
    try {
      localStorage.setItem("atelier_effects_mode", "full");
    } catch {}
  }, []);

  return (
    <EffectsContext.Provider value={{ mode, setMode }}>
      {children}
    </EffectsContext.Provider>
  );
};

export const useEffects = () => useContext(EffectsContext);
