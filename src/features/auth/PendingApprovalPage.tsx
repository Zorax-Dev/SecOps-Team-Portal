import React from "react";
import { useAuth } from "./AuthContext";
import { Hourglass, LogOut, User } from "lucide-react";

export const PendingApprovalPage: React.FC = () => {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-black text-on-surface flex flex-col justify-center items-center px-4 relative overflow-hidden">
      {/* Drifting ambient aura */}
      <div className="pointer-events-none fixed -top-40 -right-40 w-[600px] h-[600px] rounded-full bg-white/[0.04] blur-[140px]" />
      <div className="pointer-events-none fixed -bottom-40 -left-40 w-[500px] h-[500px] rounded-full bg-white/[0.02] blur-[120px]" />

      <div className="relative w-full max-w-[460px] mx-auto z-10">
        {/* Verification Surface */}
        <div className="relative bg-surface-container-lowest border border-white/[0.08] rounded-2xl p-8 sm:p-10 shadow-2xl flex flex-col items-center text-center">
          {/* Dynamic Pulse Ring & Glyph */}
          <div className="relative flex items-center justify-center w-16 h-16 mb-8">
            <svg
              className="absolute inset-0 w-full h-full -rotate-90 animate-[spin_12s_linear_infinite]"
              viewBox="0 0 64 64"
            >
              <circle
                className="text-surface-container-highest"
                cx="32"
                cy="32"
                fill="none"
                opacity="0.4"
                r="28"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <circle
                className="text-white"
                cx="32"
                cy="32"
                fill="none"
                r="28"
                stroke="currentColor"
                strokeDasharray="175"
                strokeDashoffset="120"
                strokeLinecap="round"
                strokeWidth="1.5"
              />
            </svg>
            <div className="absolute inset-2 rounded-full bg-surface-container-low flex items-center justify-center shadow-inner">
              <Hourglass className="w-5 h-5 text-white" />
            </div>
          </div>

          {/* State Tag */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container-low border border-white/[0.08] mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            <span className="font-mono text-xs uppercase tracking-wider text-secondary font-medium">
              Under Review
            </span>
          </div>

          {/* Title */}
          <h1 className="text-xl md:text-2xl font-semibold text-white tracking-tight mb-3">
            Waiting for the owner to approve your access
          </h1>

          {/* User ID Pill */}
          <div className="w-full bg-surface-container-low border border-white/[0.06] rounded-xl px-4 py-2.5 my-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-5 h-5 rounded-full bg-surface-container-high flex items-center justify-center text-outline">
                <User className="w-3.5 h-3.5" />
              </div>
              <span className="font-mono text-xs text-white truncate">
                @{user?.username || "authenticated_user"}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-outline font-mono text-xs">
              <span>Cohort Queue</span>
            </div>
          </div>

          {/* Copy */}
          <p className="text-xs text-outline mb-8 leading-relaxed max-w-[340px]">
            We review new admissions weekly to maintain signal density. You will receive a direct notification via Discord once approved.
          </p>

          {/* Signal Metrics */}
          <div className="w-full grid grid-cols-2 gap-2 mb-8 text-left">
            <div className="bg-surface-container-low border border-white/[0.05] rounded-lg p-3">
              <div className="text-[10px] text-outline uppercase tracking-wider mb-1 font-mono">
                Queue Cohort
              </div>
              <div className="font-mono text-xs text-white">#08-CREATIVE</div>
            </div>
            <div className="bg-surface-container-low border border-white/[0.05] rounded-lg p-3">
              <div className="text-[10px] text-outline uppercase tracking-wider mb-1 font-mono">
                Cadence
              </div>
              <div className="font-mono text-xs text-white">Every Thursday</div>
            </div>
          </div>

          {/* Logout Action with 44px tap target */}
          <div className="pt-2 flex flex-col items-center w-full">
            <button
              onClick={() => logout()}
              type="button"
              className="min-h-[44px] px-4 py-2 rounded-lg inline-flex items-center gap-2 text-xs text-outline hover:text-white transition-colors cursor-pointer group focus-visible:ring-2 focus-visible:ring-white/20"
            >
              <span className="underline underline-offset-4 group-hover:text-white">
                Disconnect & Log out
              </span>
              <LogOut className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>

        {/* Monochromatic Meta Watermark */}
        <div className="mt-8 flex items-center justify-between px-3 text-outline/40 font-mono text-[10px] tracking-widest select-none">
          <span>GUILD: ARCHIVE-01</span>
          <span>SECURE_HANDSHAKE_OK</span>
        </div>
      </div>
    </div>
  );
};
