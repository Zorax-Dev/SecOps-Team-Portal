import React, { useState, useEffect } from "react";
import { Outlet, Navigate, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/features/auth/AuthContext";
import { Sidebar } from "./Sidebar";
import { LiveBackground } from "@/components/effects/LiveBackground";
import { ConsoleDoorTransition } from "@/components/effects/ConsoleDoorTransition";
import { Menu, Search, Bell } from "lucide-react";
import { CommandPalette } from "@/components/glass/CommandPalette";

import { useSidebarState } from "./useSidebarState";

export const AppShell: React.FC = () => {
  const { user, isLoading } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { isExpanded, toggle } = useSidebarState();

  const transitionState = location.state as {
    enterConsoleDoors?: boolean;
    username?: string;
    userRole?: string;
    contributorData?: {
      total: number;
      contributors: any[];
    };
  } | null;

  const [showDoorTransition, setShowDoorTransition] = useState<boolean>(() => {
    return Boolean(transitionState?.enterConsoleDoors);
  });
  const [consoleEntering, setConsoleEntering] = useState<boolean>(() => {
    return Boolean(transitionState?.enterConsoleDoors);
  });
  const [consoleEntered, setConsoleEntered] = useState<boolean>(false);

  useEffect(() => {
    if (consoleEntering) {
      const t = setTimeout(() => {
        setConsoleEntered(true);
      }, 60);
      return () => clearTimeout(t);
    }
  }, [consoleEntering]);

  const handleDoorComplete = () => {
    setShowDoorTransition(false);
    setConsoleEntering(false);
    // Clear the location state so refreshing or browser back won't re-trigger it
    window.history.replaceState({}, document.title);
  };

  // Ctrl/Cmd + K shortcut for Command Palette
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-6 h-6 rounded-full border-2 border-white/20 border-t-white animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (user.status === "PENDING") {
    return <Navigate to="/pending" replace />;
  }

  if (user.status === "SUSPENDED" || user.status === "REJECTED") {
    return <Navigate to="/suspended" replace />;
  }

  return (
    <>
      {/* Console Door Opening Transition when arriving via "Enter Atelier Console" */}
      {showDoorTransition && (
        <ConsoleDoorTransition
          username={transitionState?.username || user?.username}
          userRole={transitionState?.userRole || user?.role}
          contributorData={transitionState?.contributorData}
          onComplete={handleDoorComplete}
        />
      )}

      <div
        className="min-h-screen bg-black text-on-surface relative flex flex-col font-sans"
        style={
          consoleEntering
            ? {
                transition:
                  "transform 1400ms cubic-bezier(0.16, 1, 0.3, 1), filter 1400ms cubic-bezier(0.16, 1, 0.3, 1)",
                transform: consoleEntered ? "scale(1)" : "scale(0.96)",
                filter: consoleEntered ? "brightness(1)" : "brightness(0.9)",
                transformOrigin: "center center",
              }
            : undefined
        }
      >
        <LiveBackground />

      {/* Persistent floating sidebar (mounted ONLY after authentication per §4) */}
      <Sidebar
        isExpanded={isExpanded}
        onToggle={toggle}
        isOpenMobile={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Area: dynamically and smoothly offsets by sidebar width without layout overlap */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-[padding] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] relative z-10 ${
          isExpanded ? "md:pl-[244px]" : "md:pl-[88px]"
        }`}
      >
        {/* Top Header: Matching Stitch Design Spec */}
        <header className="h-16 px-4 md:px-8 flex items-center justify-between border-b border-white/[0.06] bg-black/60 backdrop-blur-md sticky top-0 z-30">
          <div className="flex items-center gap-3">
            {/* Mobile menu hamburger with 44px tap target */}
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center text-outline hover:text-white hover:bg-white/[0.08] active:scale-95 transition-all"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Atelier Brand / Sovereign Terminal Monogram */}
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-xs uppercase tracking-wider text-outline select-none">
                Sovereign Terminal
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Quick search button (Cmd+K) */}
            <button
              onClick={() => setPaletteOpen(true)}
              className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-surface-container-low border border-white/10 text-xs text-outline hover:text-white hover:border-white/20 transition-all w-48 md:w-56 focus-visible:ring-2 focus-visible:ring-white/20"
              aria-label="Open search palette"
            >
              <Search className="w-3.5 h-3.5 text-outline" />
              <span className="truncate">Search vectors...</span>
              <kbd className="ml-auto font-mono text-[10px] bg-white/[0.08] px-1.5 py-0.5 rounded text-secondary">
                ⌘K
              </kbd>
            </button>

            {/* In-app notifications indicator */}
            <button
              onClick={() => navigate("/notifications")}
              className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-outline hover:text-white hover:bg-white/[0.08] transition-colors relative focus-visible:ring-2 focus-visible:ring-white/20"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              <span className="w-1.5 h-1.5 rounded-full bg-white absolute top-3.5 right-3.5" />
            </button>
          </div>
        </header>

        {/* Page Content Stage */}
        <main className="flex-1 p-4 md:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Command Palette Overlay */}
      {paletteOpen && (
        <CommandPalette onClose={() => setPaletteOpen(false)} />
      )}
    </div>
    </>
  );
};
