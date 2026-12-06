import React from "react";
import { useAuth } from "./AuthContext";
import { ShieldAlert, LogOut } from "lucide-react";

export const SuspendedPage: React.FC = () => {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-black text-on-surface flex flex-col justify-center items-center px-4 relative overflow-hidden">
      <div className="relative w-full max-w-[440px] mx-auto z-10">
        <div className="bg-surface-container-lowest border border-white/[0.08] rounded-2xl p-8 sm:p-10 shadow-2xl flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 mb-6">
            <ShieldAlert className="w-7 h-7" />
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container-low border border-white/[0.08] mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
            <span className="font-mono text-xs uppercase tracking-wider text-red-300 font-medium">
              Access Suspended
            </span>
          </div>

          <h1 className="text-xl font-semibold text-white tracking-tight mb-2">
            Guild Access Revoked
          </h1>

          <p className="text-xs text-outline mb-6 leading-relaxed">
            Your membership credentials for <span className="text-white">@{user?.username}</span> have been suspended or rejected by the Guild Owner. All active sessions have been terminated.
          </p>

          <button
            onClick={() => logout()}
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-white text-black text-xs font-semibold hover:bg-white/90 transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Return to Landing</span>
          </button>
        </div>
      </div>
    </div>
  );
};
