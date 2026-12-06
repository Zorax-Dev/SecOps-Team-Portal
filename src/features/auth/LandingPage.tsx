import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { CrystalCanvas } from "@/three/CrystalCanvas";
import { GlassButton } from "@/components/glass/GlassButton";
import { Shield } from "lucide-react";

interface Contributor {
  id: string;
  username: string;
  avatar: string | null;
}

export const LandingPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isVerifying, setIsVerifying] = useState(false);
  const [testModalOpen, setTestModalOpen] = useState(false);
  const [contributorData, setContributorData] = useState<{
    total: number;
    contributors: Contributor[];
  }>({
    total: 0,
    contributors: [],
  });

  useEffect(() => {
    let isMounted = true;
    fetch("/api/auth/contributors")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load contributors");
        return res.json();
      })
      .then((data) => {
        if (isMounted && data && typeof data.total === "number") {
          setContributorData({
            total: data.total,
            contributors: Array.isArray(data.contributors) ? data.contributors : [],
          });
        }
      })
      .catch((err) => {
        console.warn("Could not load contributors:", err);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleDiscordClick = () => {
    setIsVerifying(true);
    window.location.href = "/api/auth/discord";
  };

  const handleTestLogin = (role: string) => {
    window.location.href = `/__test/login?role=${role}`;
  };

  const handleEnterConsole = () => {
    const target = user?.isOwner || user?.role === "OWNER" ? "/owner" : "/findings";
    navigate(target, {
      state: {
        enterConsoleDoors: true,
        username: user?.username,
        userRole: user?.role,
        contributorData,
      },
    });
  };

  return (
    <div className="relative min-h-screen bg-black text-on-surface overflow-x-hidden flex flex-col justify-between selection:bg-white selection:text-black">
      {/* 3D Crystal & Particles Background */}
      <CrystalCanvas />

      {/* Top Floating Navigation Pill (Centered matching Stitch) */}
      <header className="relative z-20 w-full flex justify-center items-center px-4 py-6 max-w-6xl mx-auto">
        <nav className="flex items-center gap-2 sm:gap-3 bg-surface-container-low/80 backdrop-blur-xl px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full border border-white/10 shadow-2xl transition-colors duration-250 hover:bg-surface-container/90">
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
        {/* Core Display Statement */}
        <h1 className="text-[2rem] leading-[2.25rem] sm:text-3xl md:text-display-lg text-white font-semibold tracking-[-0.035em] md:leading-[1.08] max-w-3xl">
          A closed studio for those who <em className="font-serif italic font-light pr-1">make</em> things.
        </h1>

        {/* Sub-narrative */}
        <p className="text-sm sm:text-base md:text-lg text-secondary max-w-xl mt-4 sm:mt-6 mb-8 sm:mb-10 leading-relaxed font-light">
          Curated third-party vulnerability disclosures, real-time collaboration, and archival dialogue. Access by invite or owner endorsement only.
        </p>

        {/* Primary CTA */}
        {user ? (
          <div className="flex flex-col items-center gap-4">
            <div className="text-xs text-outline font-mono">
              Signed in as <span className="text-white">@{user.username}</span> ({user.role})
            </div>
            <GlassButton
              size="lg"
              className="w-64 font-medium min-h-[44px] cursor-pointer"
              onClick={handleEnterConsole}
            >
              Enter Atelier Console
            </GlassButton>

            {/* Contributors Session Status Stack */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 py-1">
              <div className="flex -space-x-2 overflow-hidden items-center shrink-0">
                {contributorData.contributors.map((c) =>
                  c.avatar ? (
                    <img
                      key={c.id}
                      src={c.avatar}
                      alt={c.username}
                      title={`@${c.username}`}
                      className="inline-block h-6 w-6 rounded-full object-cover border border-black ring-1 ring-white/10 shrink-0"
                    />
                  ) : (
                    <div
                      key={c.id}
                      title={`@${c.username}`}
                      className="inline-block h-6 w-6 rounded-full bg-surface-container border border-black ring-1 ring-white/10 flex items-center justify-center font-mono text-[9px] text-white shrink-0"
                    >
                      {c.username.slice(0, 1).toUpperCase()}
                    </div>
                  )
                )}
                {contributorData.total > contributorData.contributors.length && (
                  <div className="h-6 w-6 rounded-full bg-surface-container flex items-center justify-center text-[10px] font-mono text-outline border border-black ring-1 ring-white/10 shrink-0">
                    +{contributorData.total - contributorData.contributors.length}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-white/70 animate-pulse shrink-0" />
                <span className="font-mono text-[11px] sm:text-xs text-outline tracking-tight whitespace-nowrap">
                  {contributorData.total} active {contributorData.total === 1 ? "contributor" : "contributors"} in session
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-5 w-full max-w-sm">
            <GlassButton
              size="lg"
              onClick={handleDiscordClick}
              disabled={isVerifying}
              className="w-full flex items-center justify-center gap-3 min-h-[44px] shadow-[0_0_24px_-4px_rgba(255,255,255,0.06)] hover:shadow-[0_0_32px_0px_rgba(255,255,255,0.15)] active:scale-[0.98]"
            >
              <svg className="w-4 h-4 text-white shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" viewBox="0 0 24 24">
                <path d="M18.8 5.4a15.7 15.7 0 0 0-4-1.2.3.3 0 0 0-.3.1 10.9 10.9 0 0 0-.5 1 14.5 14.5 0 0 0-4 0 10.9 10.9 0 0 0-.5-1 .3.3 0 0 0-.3-.1 15.7 15.7 0 0 0-4 1.2.3.3 0 0 0-.1.2C3.1 8.3 2.5 14.4 3 19.3a.3.3 0 0 0 .1.2 15.8 15.8 0 0 0 4.8 2.4.3.3 0 0 0 .3-.1c.4-.5.7-1.1 1-1.7a.3.3 0 0 0-.2-.4 10.4 10.4 0 0 1-1.5-.7.3.3 0 0 1 0-.5c.1-.1.2-.2.3-.3a11.3 11.3 0 0 0 8.8 0c.1.1.2.2.3.3a.3.3 0 0 1 0 .5c-.5.3-1 .5-1.5.7a.3.3 0 0 0-.2.4c.3.6.7 1.2 1.1 1.7a.3.3 0 0 0 .3.1 15.8 15.8 0 0 0 4.8-2.4.3.3 0 0 0 .1-.2c.6-5.5-.9-11.4-2.1-13.9a.3.3 0 0 0-.1-.2zM8.5 15.5c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2zm7 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2z" />
              </svg>
              <span>{isVerifying ? "Verifying handshake..." : "Continue with Discord"}</span>
            </GlassButton>

            {/* Contributors Session Status Stack */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 py-1">
              <div className="flex -space-x-2 overflow-hidden items-center shrink-0">
                {contributorData.contributors.map((c) =>
                  c.avatar ? (
                    <img
                      key={c.id}
                      src={c.avatar}
                      alt={c.username}
                      title={`@${c.username}`}
                      className="inline-block h-6 w-6 rounded-full object-cover border border-black ring-1 ring-white/10 shrink-0"
                    />
                  ) : (
                    <div
                      key={c.id}
                      title={`@${c.username}`}
                      className="inline-block h-6 w-6 rounded-full bg-surface-container border border-black ring-1 ring-white/10 flex items-center justify-center font-mono text-[9px] text-white shrink-0"
                    >
                      {c.username.slice(0, 1).toUpperCase()}
                    </div>
                  )
                )}
                {contributorData.total > contributorData.contributors.length && (
                  <div className="h-6 w-6 rounded-full bg-surface-container flex items-center justify-center text-[10px] font-mono text-outline border border-black ring-1 ring-white/10 shrink-0">
                    +{contributorData.total - contributorData.contributors.length}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-white/70 animate-pulse shrink-0" />
                <span className="font-mono text-[11px] sm:text-xs text-outline tracking-tight whitespace-nowrap">
                  {contributorData.total} active {contributorData.total === 1 ? "contributor" : "contributors"} in session
                </span>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Slow-Scrolling Marquee Row */}
      <div className="relative z-10 w-full overflow-hidden mt-auto pt-8 pb-4 select-none border-t border-white/[0.05]">
        <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-black to-transparent z-10" />
        <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-black to-transparent z-10" />

        <div className="flex whitespace-nowrap items-center text-outline/50 hover:text-outline transition-colors duration-500 font-mono text-xs tracking-[0.22em] uppercase">
          <div className="flex items-center gap-8 px-4 flex-shrink-0 animate-marquee">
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
            <span className="text-outline/30">•</span>
          </div>
          <div aria-hidden="true" className="flex items-center gap-8 px-4 flex-shrink-0 animate-marquee">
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
            <span className="text-outline/30">•</span>
          </div>
        </div>
      </div>

      {/* Role Testing Modal (AGENTS.md §8 Matrix) */}
      {testModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setTestModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-surface-container-low border border-white/10 rounded-2xl p-6 glass-chrome flex flex-col gap-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-white/[0.08]">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-white" />
                <h3 className="text-sm font-semibold text-white">Select Test Session Role (§8)</h3>
              </div>
              <button
                onClick={() => setTestModalOpen(false)}
                className="text-outline hover:text-white text-xs font-mono"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-outline leading-relaxed">
              Automated testing and QA matrix login endpoint (`/__test/login`). Instant session cookie setup for each fixture role.
            </p>

            <div className="flex flex-col gap-2">
              <button
                onClick={() => handleTestLogin("owner")}
                className="flex items-center justify-between p-3 rounded-xl bg-surface-container hover:bg-surface-container-high border border-white/[0.06] hover:border-white/20 transition-all text-left"
              >
                <div>
                  <div className="text-xs font-medium text-white">Owner (@guild_owner)</div>
                  <div className="text-[10px] font-mono text-outline">Triage queue, approve/suspend members, audit log</div>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white text-black font-semibold">OWNER</span>
              </button>

              <button
                onClick={() => handleTestLogin("memberA")}
                className="flex items-center justify-between p-3 rounded-xl bg-surface-container hover:bg-surface-container-high border border-white/[0.06] hover:border-white/20 transition-all text-left"
              >
                <div>
                  <div className="text-xs font-medium text-white">Member A (@elena_r)</div>
                  <div className="text-[10px] font-mono text-outline">Owns private FND-0001 + FND-0003</div>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-white">MEMBER A</span>
              </button>

              <button
                onClick={() => handleTestLogin("memberB")}
                className="flex items-center justify-between p-3 rounded-xl bg-surface-container hover:bg-surface-container-high border border-white/[0.06] hover:border-white/20 transition-all text-left"
              >
                <div>
                  <div className="text-xs font-medium text-white">Member B (@marcus_c)</div>
                  <div className="text-[10px] font-mono text-outline">Owns private FND-0002 (Gets 404 on FND-0001)</div>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-white">MEMBER B</span>
              </button>

              <button
                onClick={() => handleTestLogin("pending")}
                className="flex items-center justify-between p-3 rounded-xl bg-surface-container hover:bg-surface-container-high border border-white/[0.06] hover:border-white/20 transition-all text-left"
              >
                <div>
                  <div className="text-xs font-medium text-white">Pending User (@vance_studio)</div>
                  <div className="text-[10px] font-mono text-outline">Waiting for owner approval screen</div>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-outline">PENDING</span>
              </button>

              <button
                onClick={() => handleTestLogin("suspended")}
                className="flex items-center justify-between p-3 rounded-xl bg-surface-container hover:bg-surface-container-high border border-white/[0.06] hover:border-white/20 transition-all text-left"
              >
                <div>
                  <div className="text-xs font-medium text-white">Suspended User (@rogue_actor)</div>
                  <div className="text-[10px] font-mono text-outline">Access revoked state</div>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-500/20 text-red-300">SUSPENDED</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
