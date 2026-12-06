import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/features/auth/AuthContext";
import { Search, ShieldAlert, Plus, MessageSquare, ShieldCheck, User, LogOut, X } from "lucide-react";

export const CommandPalette: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  useEffect(() => {
    inputRef.current?.focus();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const items = [
    {
      id: "report",
      label: "Report New Finding",
      category: "Actions",
      icon: <Plus className="w-4 h-4" />,
      run: () => {
        navigate("/findings/new");
        onClose();
      },
    },
    {
      id: "findings",
      label: "Browse Findings & Disclosures",
      category: "Navigation",
      icon: <ShieldAlert className="w-4 h-4" />,
      run: () => {
        navigate("/findings");
        onClose();
      },
    },
    {
      id: "chat",
      label: "Open Realtime Chat",
      category: "Navigation",
      icon: <MessageSquare className="w-4 h-4" />,
      run: () => {
        navigate("/chat");
        onClose();
      },
    },
    {
      id: "profile",
      label: "View My Profile",
      category: "Account",
      icon: <User className="w-4 h-4" />,
      run: () => {
        navigate(`/u/${user?.username}`);
        onClose();
      },
    },
  ];

  if (user?.isOwner || user?.role === "OWNER") {
    items.push({
      id: "owner",
      label: "Owner Triage & Approval Console",
      category: "Management",
      icon: <ShieldCheck className="w-4 h-4" />,
      run: () => {
        navigate("/owner");
        onClose();
      },
    });
  }

  items.push({
    id: "logout",
    label: "Log Out of Session",
    category: "Account",
    icon: <LogOut className="w-4 h-4" />,
    run: () => {
      onClose();
      logout();
    },
  });

  const filtered = items.filter((item) =>
    item.label.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-surface-container-low border border-white/10 rounded-2xl shadow-2xl overflow-hidden glass-chrome flex flex-col animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center px-4 py-3 border-b border-white/[0.08] gap-3">
          <Search className="w-4 h-4 text-outline" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command or search..."
            className="flex-1 bg-transparent text-sm text-white placeholder-outline focus:outline-none"
          />
          <button
            onClick={onClose}
            className="w-6 h-6 rounded flex items-center justify-center text-outline hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-2 max-h-80 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-outline">No commands found.</div>
          ) : (
            filtered.map((item) => (
              <button
                key={item.id}
                onClick={item.run}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs text-left text-on-surface hover:text-white hover:bg-white/[0.08] transition-colors group"
              >
                <span className="text-outline group-hover:text-white">{item.icon}</span>
                <span className="flex-1 font-medium">{item.label}</span>
                <span className="text-[10px] uppercase font-mono text-outline/60">
                  {item.category}
                </span>
              </button>
            ))
          )}
        </div>

        <div className="px-4 py-2 bg-surface-container-lowest/80 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-outline font-mono">
          <span>Navigation Quick Palette</span>
          <span>Esc to exit</span>
        </div>
      </div>
    </div>
  );
};
