import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/features/auth/AuthContext";
import {
  ShieldAlert,
  MessageSquare,
  User,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  LogOut,
} from "lucide-react";
import { useSidebarState } from "./useSidebarState";

export interface SidebarProps {
  isExpanded?: boolean;
  onToggle?: () => void;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isExpanded: controlledExpanded,
  onToggle: controlledToggle,
  isOpenMobile,
  onCloseMobile,
}) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const internalState = useSidebarState();

  const isExpanded = controlledExpanded !== undefined ? controlledExpanded : internalState.isExpanded;
  const toggleSidebar = controlledToggle !== undefined ? controlledToggle : internalState.toggle;

  if (!user) return null;

  const isOwner = user.isOwner || user.role === "OWNER";

  const navItems = [
    {
      to: "/findings",
      label: "Findings",
      icon: <ShieldAlert className="w-4 h-4 shrink-0" />,
      active: location.pathname.startsWith("/findings"),
    },
    {
      to: "/chat",
      label: "Chat",
      icon: <MessageSquare className="w-4 h-4 shrink-0" />,
      active: location.pathname.startsWith("/chat"),
      hasDot: true, // unread indicator dot
    },
    {
      to: `/u/${user.username}`,
      label: "Profile",
      icon: <User className="w-4 h-4 shrink-0" />,
      active: location.pathname.startsWith(`/u/${user.username}`),
    },
  ];

  if (isOwner) {
    navItems.push({
      to: "/owner",
      label: "Owner",
      icon: <ShieldCheck className="w-4 h-4 shrink-0" />,
      active: location.pathname.startsWith("/owner"),
    });
  }

  const renderContent = (isDrawer = false) => {
    const expanded = isDrawer || isExpanded;

    return (
      <div
        className={`h-full flex flex-col justify-between p-3 glass-chrome rounded-2xl border border-white/10 select-none transition-[width] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          expanded ? "w-[220px]" : "w-[64px]"
        }`}
      >
        {/* Top Header & Logo */}
        <div className="flex flex-col gap-4">
          <div
            className={`flex items-center ${
              expanded ? "justify-between px-1.5 pt-1" : "flex-col gap-2 pt-1"
            }`}
          >
            <Link
              to="/findings"
              className="flex items-center gap-2.5 overflow-hidden group focus-visible:ring-2 focus-visible:ring-white/20 rounded-lg p-0.5"
              title="Atelier / Private"
            >
              <div className="w-7 h-7 rounded-lg bg-white/10 border border-white/10 flex items-center justify-center font-mono text-xs text-white shrink-0 group-hover:bg-white/20 transition-colors">
                ✦
              </div>
              {expanded && (
                <span className="font-mono text-xs uppercase tracking-[0.16em] text-white truncate font-medium whitespace-nowrap transition-opacity duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]">
                  ATELIER
                </span>
              )}
            </Link>

            {/* Desktop Toggle Button */}
            {!isDrawer && (
              <button
                onClick={toggleSidebar}
                aria-expanded={isExpanded}
                aria-label={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
                className="hidden md:flex w-7 h-7 rounded-md items-center justify-center text-outline hover:text-white hover:bg-white/[0.08] transition-colors focus-visible:ring-2 focus-visible:ring-white/20 active:scale-95 shrink-0"
              >
                {isExpanded ? (
                  <ChevronLeft className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
            )}
          </div>

          {/* Navigation list */}
          <nav className="flex flex-col gap-1.5" aria-label="Main Navigation">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={onCloseMobile}
                title={!expanded ? item.label : undefined}
                className={`relative flex items-center h-10 px-3 rounded-xl text-xs font-medium transition-colors duration-150 group focus-visible:ring-2 focus-visible:ring-white/20 ${
                  item.active
                    ? "bg-white text-black shadow-md font-semibold"
                    : "text-outline hover:text-white hover:bg-white/[0.06]"
                } ${!expanded ? "justify-center px-0 w-10 mx-auto" : "gap-3"}`}
              >
                <span className={item.active ? "text-black" : "text-outline group-hover:text-white"}>
                  {item.icon}
                </span>

                {expanded && (
                  <span className="truncate whitespace-nowrap transition-opacity duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]">
                    {item.label}
                  </span>
                )}

                {/* Unread indicator dot */}
                {"hasDot" in item && item.hasDot && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      item.active ? "bg-black" : "bg-white"
                    } ${expanded ? "ml-auto" : "absolute top-2 right-2"}`}
                  />
                )}
              </Link>
            ))}
          </nav>
        </div>

        {/* Bottom Profile & Logout */}
        <div className="flex flex-col gap-3 pt-3 border-t border-white/[0.08]">
          <div
            className={`flex items-center gap-2.5 ${
              !expanded ? "justify-center" : "px-1 justify-between"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.username}
                  className="w-8 h-8 rounded-full object-cover shrink-0 border border-white/20"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center font-mono text-xs text-white shrink-0 border border-white/10">
                  {user.username.charAt(0).toUpperCase()}
                </div>
              )}

              {expanded && (
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="text-xs font-medium text-white truncate whitespace-nowrap">
                    @{user.username}
                  </span>
                  <span className="font-mono text-[10px] text-outline uppercase tracking-wider whitespace-nowrap">
                    {user.role}
                  </span>
                </div>
              )}
            </div>

            {/* Log out button strictly rendered ONLY when expanded or inside mobile drawer (§4) */}
            {expanded && (
              <button
                onClick={() => logout()}
                title="Log out"
                aria-label="Log out"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-outline hover:text-white hover:bg-white/[0.08] transition-colors shrink-0 focus-visible:ring-2 focus-visible:ring-white/20 active:scale-95"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Floating Sidebar: 12px from edge */}
      <aside className="hidden md:block fixed left-3 top-3 bottom-3 z-40">
        {renderContent(false)}
      </aside>

      {/* Mobile Drawer (visible only < 768px when opened) */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 md:hidden flex" role="dialog" aria-modal="true" aria-label="Mobile navigation">
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[240px] h-full p-3 flex flex-col">
            {renderContent(true)}
          </div>
        </div>
      )}
    </>
  );
};

