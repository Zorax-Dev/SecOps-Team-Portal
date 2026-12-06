import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { X, ExternalLink, Shield, Clock, MessageSquare, ArrowRight } from "lucide-react";
import { apiRequest } from "@/lib/api";

export interface UserPopoutData {
  id?: string;
  username: string;
  avatar?: string | null;
  role?: string;
  createdAt?: string;
  profile?: {
    displayName?: string | null;
    bio?: string | null;
    timezone?: string | null;
    links?: string | null;
  } | null;
}

interface UserProfilePopoutProps {
  initialUser: UserPopoutData;
  onClose: () => void;
  onMentionUser?: (username: string) => void;
}

export const UserProfilePopout: React.FC<UserProfilePopoutProps> = ({
  initialUser,
  onClose,
  onMentionUser,
}) => {
  const [fullData, setFullData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    apiRequest(`/api/users/${initialUser.username}`)
      .then((res) => {
        if (isMounted && res.user) {
          setFullData(res.user);
        }
      })
      .catch((err) => {
        console.warn("Could not fetch detailed profile:", err);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [initialUser.username]);

  // Handle ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const user = fullData || initialUser;
  const profile = fullData?.profile || initialUser.profile;
  const displayName = profile?.displayName || user.username;
  const role = user.role || "MEMBER";
  const avatar = user.avatar;

  // Parse links safely
  let linksList: { title: string; url: string }[] = [];
  if (profile?.links) {
    try {
      const parsed = typeof profile.links === "string" ? JSON.parse(profile.links) : profile.links;
      if (Array.isArray(parsed)) linksList = parsed;
    } catch {}
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Profile card for @${user.username}`}
    >
      <div
        className="relative w-full max-w-sm rounded-2xl bg-[#0C0C0C] border border-white/[0.12] shadow-[0_20px_50px_rgba(0,0,0,0.85)] overflow-hidden flex flex-col text-left"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Banner Area (Discord-style header with gradient + actions) */}
        <div className="h-24 w-full bg-gradient-to-r from-zinc-800 via-zinc-900 to-black relative border-b border-white/[0.06]">
          <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
            <Link
              to={`/u/${user.username}`}
              className="p-1.5 rounded-full bg-black/60 hover:bg-black/80 text-outline hover:text-white border border-white/10 transition-colors"
              title="Open full profile"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full bg-black/60 hover:bg-black/80 text-outline hover:text-white border border-white/10 transition-colors cursor-pointer"
              title="Close"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Avatar with overlap ring */}
          <div className="absolute -bottom-10 left-5">
            <div className="relative">
              {avatar ? (
                <img
                  src={avatar}
                  alt={user.username}
                  className="w-20 h-20 rounded-full object-cover border-4 border-[#0C0C0C] shadow-2xl bg-zinc-900"
                />
              ) : (
                <div className="w-20 h-20 rounded-full bg-surface-container flex items-center justify-center font-mono text-2xl text-white border-4 border-[#0C0C0C] shadow-2xl">
                  {user.username.charAt(0).toUpperCase()}
                </div>
              )}
              {/* Active Pulse Ring */}
              <div
                className="absolute bottom-1 right-1 w-5 h-5 rounded-full bg-[#0C0C0C] flex items-center justify-center"
                title="Active member"
              >
                <span className="w-3 h-3 rounded-full bg-white ring-2 ring-[#0C0C0C] animate-pulse" />
              </div>
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="pt-12 px-5 pb-5 flex flex-col gap-4">
          {/* Identity & Badges */}
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-white tracking-tight truncate">
                {displayName}
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-white text-black font-mono text-[9px] font-bold uppercase tracking-wider shrink-0">
                {role}
              </span>
            </div>
            <div className="text-xs font-mono text-outline flex items-center gap-1.5">
              <span>@{user.username}</span>
              <span>•</span>
              <span className="flex items-center gap-1 text-[11px]">
                <Shield className="w-3 h-3 text-white/70" />
                <span>Verified</span>
              </span>
            </div>
          </div>

          {/* Dossier Stats Row */}
          <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-surface-container-low border border-white/[0.06]">
            <div>
              <span className="block text-[9px] font-mono text-outline uppercase tracking-wider">
                Disclosures
              </span>
              <span className="text-xs font-mono font-semibold text-white">
                {isLoading ? "..." : fullData?.stats?.submitted ?? 0} submitted
              </span>
            </div>
            <div>
              <span className="block text-[9px] font-mono text-outline uppercase tracking-wider">
                Exploits Verified
              </span>
              <span className="text-xs font-mono font-semibold text-white">
                {isLoading ? "..." : fullData?.stats?.confirmed ?? 0} confirmed
              </span>
            </div>
          </div>

          {/* About / Bio */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-mono text-outline uppercase tracking-wider">
              About Member
            </span>
            <p className="text-xs text-white/90 leading-relaxed whitespace-pre-wrap bg-surface-container-lowest border border-white/[0.05] p-2.5 rounded-xl min-h-[48px]">
              {profile?.bio || (isLoading ? "Querying dossier..." : "No public bio provided.")}
            </p>
          </div>

          {/* Links (if present) */}
          {linksList.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] font-mono text-outline uppercase tracking-wider">
                Affiliated Links
              </span>
              <div className="flex flex-wrap gap-1.5">
                {linksList.map((l, i) => (
                  <a
                    key={i}
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-container hover:bg-surface-container-high border border-white/[0.08] text-[11px] font-mono text-white transition-colors"
                  >
                    <span>{l.title}</span>
                    <ExternalLink className="w-2.5 h-2.5 text-outline" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Timezone & Join Date */}
          <div className="flex items-center justify-between text-[10px] font-mono text-outline pt-1 border-t border-white/[0.06]">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {profile?.timezone || "UTC"}
            </span>
            {user.createdAt && (
              <span>Joined {new Date(user.createdAt).toLocaleDateString()}</span>
            )}
          </div>

          {/* Actions: Mention in Chat & View Full Profile */}
          <div className="flex items-center gap-2 pt-1">
            {onMentionUser && (
              <button
                type="button"
                onClick={() => {
                  onMentionUser(user.username);
                  onClose();
                }}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high border border-white/10 text-xs font-medium text-white transition-all cursor-pointer min-h-[40px]"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Mention @{user.username}</span>
              </button>
            )}

            <Link
              to={`/u/${user.username}`}
              className="flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-white text-black text-xs font-semibold hover:bg-white/90 transition-all min-h-[40px]"
            >
              <span>View Profile</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
