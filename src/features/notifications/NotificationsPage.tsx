import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "@/lib/api";
import { Bell, Check, ExternalLink } from "lucide-react";

export const NotificationsPage: React.FC = () => {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchNotifications = async () => {
    setIsLoading(true);
    try {
      const data = await apiRequest("/api/notifications");
      setNotifications(data.notifications || []);
    } catch (err) {
      console.error("Notifications fetch error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const markAllRead = async () => {
    try {
      await apiRequest("/api/notifications/read-all", { method: "POST" });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      console.error("Mark read error:", err);
    }
  };

  const markRead = async (id: string) => {
    try {
      await apiRequest(`/api/notifications/${id}/read`, { method: "POST" });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
    } catch (err) {}
  };

  if (isLoading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3 text-outline">
        <div className="w-6 h-6 rounded-full border-2 border-white/20 border-t-white animate-spin" />
        <span className="font-mono text-xs">Retrieving dispatch notifications...</span>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-6 pb-20">
      <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Bell className="w-4 h-4 text-white" />
            <span className="font-mono text-xs uppercase tracking-wider text-outline">
              Dispatch Stream
            </span>
          </div>
          <h1 className="text-2xl font-semibold text-white tracking-tight">Notifications</h1>
        </div>

        {notifications.some((n) => !n.isRead) && (
          <button
            onClick={markAllRead}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container hover:bg-surface-container-high border border-white/10 text-xs font-mono text-outline hover:text-white transition-all cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      <div className="flex flex-col gap-2.5">
        {notifications.length === 0 ? (
          <div className="p-10 rounded-2xl bg-surface-container-lowest border border-white/[0.05] text-center text-xs text-outline font-mono">
            No dispatch alerts or notifications.
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => markRead(n.id)}
              className={`p-4 rounded-xl border transition-all flex items-start justify-between gap-4 ${
                n.isRead
                  ? "bg-surface-container-lowest border-white/[0.04] text-outline"
                  : "bg-surface-container-low border-white/10 text-white shadow-sm"
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <span
                  className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                    n.isRead ? "bg-outline/30" : "bg-white"
                  }`}
                />
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="text-xs font-semibold">{n.title}</span>
                  <p className="text-xs text-on-surface-variant leading-relaxed">{n.message}</p>
                  <span className="font-mono text-[10px] text-outline mt-1">
                    {new Date(n.createdAt).toLocaleString()}
                  </span>
                </div>
              </div>

              {n.link && (
                <Link
                  to={n.link}
                  className="px-2.5 py-1 rounded bg-surface-container hover:bg-surface-container-high text-xs text-white shrink-0 flex items-center gap-1 font-mono"
                >
                  <span>Open</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
