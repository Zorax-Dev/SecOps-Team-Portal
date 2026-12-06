import React, { useState, useEffect } from "react";
import { GlassButton } from "@/components/glass/GlassButton";
import { useEffects } from "./EffectsContext";

interface Contributor {
  id: string;
  username: string;
  avatar: string | null;
}

interface ConsoleDoorTransitionProps {
  username?: string;
  userRole?: string;
  contributorData?: {
    total: number;
    contributors: Contributor[];
  };
  onComplete?: () => void;
}

/**
 * Reusable visual clone of the Landing Page that renders inside each door panel.
 * Perfectly mirrors the layout, typography, and styling so the split is seamless.
 */
const LandingVisualDoorContent: React.FC<{
  username?: string;
  userRole?: string;
  contributorData?: {
    total: number;
    contributors: Contributor[];
  };
}> = ({ username = "member", userRole = "MEMBER", contributorData }) => {
  const contributors = contributorData?.contributors ?? [];
  const totalContributors = contributorData?.total ?? contributors.length;

  return (
    <div className="relative w-full h-full min-h-screen bg-black text-on-surface overflow-hidden flex flex-col justify-between selection:bg-white selection:text-black">
      {/* Ambient center atmosphere glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[720px] h-[720px] rounded-full bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.09)_0%,rgba(255,255,255,0.02)_45%,transparent_75%)] blur-3xl" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[400px] h-[400px] rounded-full bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.06)_0%,transparent_60%)] blur-2xl" />
      </div>

      {/* Top Floating Navigation Pill */}
      <header className="relative z-20 w-full flex justify-center items-center px-4 py-6 max-w-6xl mx-auto">
        <nav className="flex items-center gap-2 sm:gap-3 bg-surface-container-low/80 backdrop-blur-xl px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full border border-white/10 shadow-2xl">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-white/10 flex items-center justify-center font-mono text-[11px] text-white">
              ✦
            </div>
            <span className="font-mono text-[10px] sm:text-[11px] tracking-[0.16em] uppercase text-white font-medium whitespace-nowrap">
              ATELIER <span className="text-outline">/</span> PRIVATE
            </span>
          </div>
          <span className="w-px h-3 bg-white/20 shrink-0" />
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-white/80 animate-pulse shrink-0" />
            <span className="font-mono text-[9px] sm:text-[10px] uppercase tracking-wider text-outline whitespace-nowrap">
              MEMBERS ONLY
            </span>
          </div>
        </nav>
      </header>

      {/* Main Center Presentation */}
      <main className="relative z-10 w-full max-w-4xl mx-auto flex flex-col items-center text-center px-4 my-auto pt-4 pb-10">
        <h1 className="text-[2rem] leading-[2.25rem] sm:text-3xl md:text-display-lg text-white font-semibold tracking-[-0.035em] md:leading-[1.08] max-w-3xl">
          A closed studio for those who <em className="font-serif italic font-light pr-1">make</em> things.
        </h1>

        <p className="text-sm sm:text-base md:text-lg text-secondary max-w-xl mt-4 sm:mt-6 mb-8 sm:mb-10 leading-relaxed font-light">
          Curated third-party vulnerability disclosures, real-time collaboration, and archival dialogue. Access by invite or owner endorsement only.
        </p>

        <div className="flex flex-col items-center gap-4">
          <div className="text-xs text-outline font-mono">
            Signed in as <span className="text-white">@{username}</span> ({userRole})
          </div>

          <GlassButton
            size="lg"
            className="w-64 font-medium min-h-[44px]"
          >
            Enter Atelier Console
          </GlassButton>

          {/* Contributors Session Status Stack */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 py-1">
            <div className="flex -space-x-2 overflow-hidden items-center shrink-0">
              {contributors.map((c) =>
                c.avatar ? (
                  <img
                    key={c.id}
                    src={c.avatar}
                    alt={c.username}
                    className="inline-block h-6 w-6 rounded-full object-cover border border-black ring-1 ring-white/10 shrink-0"
                  />
                ) : (
                  <div
                    key={c.id}
                    className="inline-block h-6 w-6 rounded-full bg-surface-container border border-black ring-1 ring-white/10 flex items-center justify-center font-mono text-[9px] text-white shrink-0"
                  >
                    {c.username.slice(0, 1).toUpperCase()}
                  </div>
                )
              )}
              {totalContributors > contributors.length && (
                <div className="h-6 w-6 rounded-full bg-surface-container flex items-center justify-center text-[10px] font-mono text-outline border border-black ring-1 ring-white/10 shrink-0">
                  +{totalContributors - contributors.length}
                </div>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-white/70 animate-pulse shrink-0" />
              <span className="font-mono text-[11px] sm:text-xs text-outline tracking-tight whitespace-nowrap">
                {totalContributors} active {totalContributors === 1 ? "contributor" : "contributors"} in session
              </span>
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Marquee */}
      <div className="relative z-10 w-full overflow-hidden mt-auto pt-8 pb-4 select-none border-t border-white/[0.05]">
        <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-black to-transparent z-10" />
        <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-black to-transparent z-10" />

        <div className="flex whitespace-nowrap items-center text-outline/50 font-mono text-xs tracking-[0.22em] uppercase">
          <div className="flex items-center gap-8 px-4 flex-shrink-0">
            <span>SYSTEM ARCHITECTURE</span>
            <span className="text-outline/30">•</span>
            <span>DATABASE INGRESS</span>
            <span className="text-outline/30">•</span>
            <span>AUTHENTICATION PROTOCOLS</span>
            <span className="text-outline/30">•</span>
            <span>EXTERNAL TRIAGE</span>
            <span className="text-outline/30">•</span>
            <span>HARDWARE INTERFACES</span>
            <span className="text-outline/30">•</span>
            <span>VOLUME 04 / 2025</span>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * ConsoleDoorTransition
 * Splits the existing website into 2 vertical halves from the exact center (50vw).
 * The left half slides to the left (-100%), and the right half slides to the right (+100%),
 * like heavy architectural/vault doors parting to reveal the Atelier Console underneath.
 */
export const ConsoleDoorTransition: React.FC<ConsoleDoorTransitionProps> = ({
  username,
  userRole,
  contributorData,
  onComplete,
}) => {
  const { mode } = useEffects();
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [isFinished, setIsFinished] = useState(false);

  useEffect(() => {
    // Only skip if effects are explicitly turned off
    if (mode === "off") {
      setIsFinished(true);
      onComplete?.();
      return;
    }

    // Small delay ensures the browser has rendered the initial translate(0) state
    const timerStart = setTimeout(() => {
      setDoorsOpen(true);
    }, 60);

    // Unmount after smooth slow slide completion (1400ms duration + buffer)
    const timerEnd = setTimeout(() => {
      setIsFinished(true);
      onComplete?.();
    }, 1550);

    return () => {
      clearTimeout(timerStart);
      clearTimeout(timerEnd);
    };
  }, [onComplete]);

  if (isFinished) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[9999] pointer-events-none overflow-hidden select-none"
      style={{ perspective: "1400px" }}
    >
      {/* LEFT DOOR: covers 0 to 50vw, opens outward in 3D and slides to -105% */}
      <div
        className="fixed inset-y-0 left-0 w-1/2 overflow-hidden pointer-events-none will-change-transform border-r border-white/[0.08] shadow-[14px_0_40px_rgba(0,0,0,0.9)]"
        style={{
          transformOrigin: "left center",
          transition: "transform 1400ms cubic-bezier(0.16, 1, 0.3, 1), opacity 1400ms cubic-bezier(0.16, 1, 0.3, 1)",
          transform: doorsOpen
            ? "rotateY(-18deg) translateX(-105%) scale(1.04)"
            : "rotateY(0deg) translateX(0) scale(1)",
          opacity: doorsOpen ? 0.15 : 1,
        }}
      >
        <div className="absolute top-0 left-0 w-[100vw] h-full bg-black">
          <LandingVisualDoorContent
            username={username}
            userRole={userRole}
            contributorData={contributorData}
          />
        </div>
      </div>

      {/* RIGHT DOOR: covers 50vw to 100vw, opens outward in 3D and slides to +105% */}
      <div
        className="fixed inset-y-0 right-0 w-1/2 overflow-hidden pointer-events-none will-change-transform border-l border-white/[0.08] shadow-[-14px_0_40px_rgba(0,0,0,0.9)]"
        style={{
          transformOrigin: "right center",
          transition: "transform 1400ms cubic-bezier(0.16, 1, 0.3, 1), opacity 1400ms cubic-bezier(0.16, 1, 0.3, 1)",
          transform: doorsOpen
            ? "rotateY(18deg) translateX(105%) scale(1.04)"
            : "rotateY(0deg) translateX(0) scale(1)",
          opacity: doorsOpen ? 0.15 : 1,
        }}
      >
        <div className="absolute top-0 right-0 w-[100vw] h-full bg-black">
          <LandingVisualDoorContent
            username={username}
            userRole={userRole}
            contributorData={contributorData}
          />
        </div>
      </div>
    </div>
  );
};
