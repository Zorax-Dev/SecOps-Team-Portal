import React, { useState, useEffect } from "react";
import { apiRequest } from "@/lib/api";
import { BorderBeam } from "@/components/ui/border-beam";
import {
  Users,
  Clock,
  Download,
  Search,
  Check,
  X,
  FileText,
} from "lucide-react";

export const OwnerDashboardPage: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [pendingUsers, setPendingUsers] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [memberSearch, setMemberSearch] = useState("");
  const [memberFilter, setMemberFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [statsRes, pendingRes, membersRes, auditRes] = await Promise.all([
        apiRequest("/api/owner/stats"),
        apiRequest("/api/owner/pending"),
        apiRequest("/api/owner/members"),
        apiRequest("/api/owner/audit-logs"),
      ]);
      setStats(statsRes);
      setPendingUsers(pendingRes.pendingUsers || []);
      setMembers(membersRes.members || []);
      setAuditLogs(auditRes.logs || []);
    } catch (err) {
      console.error("Owner data fetch failed:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  interface PendingAction {
    id: string;
    action: string;
    username?: string;
    reason?: string;
  }

  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [isExecutingAction, setIsExecutingAction] = useState(false);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPendingAction(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const requestAction = (id: string, action: string, username?: string, reason?: string) => {
    setPendingAction({ id, action, username, reason });
  };

  const handleConfirmAction = async () => {
    if (!pendingAction) return;
    setIsExecutingAction(true);
    try {
      await apiRequest(`/api/owner/members/${pendingAction.id}/action`, {
        method: "POST",
        body: JSON.stringify({ action: pendingAction.action, reason: pendingAction.reason }),
      });
      setPendingAction(null);
      await fetchData();
    } catch (err: any) {
      alert(err.message || "Action failed");
    } finally {
      setIsExecutingAction(false);
    }
  };

  const handleExportFindings = () => {
    window.location.href = "/api/findings/export";
  };

  const handleExportMembers = () => {
    window.location.href = "/api/owner/export-members";
  };

  const filteredMembers = members.filter((m) => {
    const matchesSearch =
      m.username.toLowerCase().includes(memberSearch.toLowerCase()) ||
      m.discordId.includes(memberSearch);
    const matchesStatus = memberFilter === "all" || m.status === memberFilter;
    return matchesSearch && matchesStatus;
  });

  if (isLoading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3 text-outline">
        <div className="w-6 h-6 rounded-full border-2 border-white/20 border-t-white animate-spin" />
        <span className="font-mono text-xs">Loading Owner Telemetry & Moderation Console...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 max-w-6xl mx-auto pb-24">
      {/* Console Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/[0.08]">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            <span className="font-mono text-xs uppercase tracking-wider text-outline">
              Sovereign Owner Controls
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-semibold text-white tracking-tight">
            Vulnerability & Membership Console
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            onClick={handleExportFindings}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container hover:bg-surface-container-high border border-white/10 text-xs font-mono text-white transition-all min-h-[44px] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Findings CSV</span>
          </button>

          <button
            onClick={handleExportMembers}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container hover:bg-surface-container-high border border-white/10 text-xs font-mono text-white transition-all min-h-[44px] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Members CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Matrix from Google Stitch Design */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div className="bg-surface-container-low border border-white/[0.08] p-5 rounded-xl flex flex-col justify-between min-h-[140px] shadow-sm">
          <div className="flex items-start justify-between">
            <span className="text-[11px] font-mono text-outline uppercase tracking-wider">
              Total Reports
            </span>
            <FileText className="w-4 h-4 text-outline" />
          </div>
          <div>
            <div className="text-3xl font-semibold text-white leading-none">
              {stats?.totalFindings || 0}
            </div>
            <div className="text-[11px] font-mono text-outline mt-1.5">
              Across all third-party targets
            </div>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-surface-container-low border border-white/[0.08] p-5 rounded-xl flex flex-col justify-between min-h-[140px] shadow-sm">
          <div className="flex items-start justify-between">
            <span className="text-[11px] font-mono text-outline uppercase tracking-wider">
              Awaiting Triage
            </span>
            <Clock className="w-4 h-4 text-outline" />
          </div>
          <div>
            <div className="text-3xl font-semibold text-white leading-none">
              {stats?.pendingTriage || 0}
            </div>
            <div className="text-[11px] font-mono text-outline mt-1.5">
              Requires owner sign-off
            </div>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-surface-container-low border border-white/[0.08] p-5 rounded-xl flex flex-col justify-between min-h-[140px] shadow-sm">
          <div className="flex items-start justify-between">
            <span className="text-[11px] font-mono text-outline uppercase tracking-wider">
              Critical Vectors
            </span>
            <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
          </div>
          <div>
            <div className="text-3xl font-semibold text-white leading-none">
              {stats?.criticalFindings || 0}
            </div>
            <div className="text-[11px] font-mono text-outline mt-1.5">
              Immediate escalation priority
            </div>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-surface-container-low border border-white/[0.08] p-5 rounded-xl flex flex-col justify-between min-h-[140px] shadow-sm">
          <div className="flex items-start justify-between">
            <span className="text-[11px] font-mono text-outline uppercase tracking-wider">
              Active Members
            </span>
            <Users className="w-4 h-4 text-outline" />
          </div>
          <div>
            <div className="text-3xl font-semibold text-white leading-none">
              {stats?.activeMembers || 0}
            </div>
            <div className="text-[11px] font-mono text-outline mt-1.5">
              {stats?.pendingApprovals || 0} pending review
            </div>
          </div>
        </div>
      </div>

      {/* Section 01: Pending Approvals (First priority per AGENTS.md §3) */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-4 bg-white rounded-full" />
          <h2 className="text-base font-semibold text-white">Pending Member Approvals</h2>
          <span className="px-2 py-0.5 rounded-full bg-surface-container-high border border-white/10 text-white font-mono text-[11px]">
            {pendingUsers.length} Awaiting Action
          </span>
        </div>

        {pendingUsers.length === 0 ? (
          <div className="p-6 rounded-xl bg-surface-container-lowest border border-white/[0.05] text-xs text-outline text-center font-mono">
            No pending candidate admissions at this time.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pendingUsers.map((p) => (
              <div
                key={p.id}
                className="p-4 rounded-xl bg-surface-container-low border border-white/[0.08] flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {p.avatar ? (
                    <img
                      src={p.avatar}
                      alt={p.username}
                      className="w-8 h-8 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center font-mono text-xs text-white">
                      {p.username.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-semibold text-white truncate">
                      @{p.username}
                    </span>
                    <span className="text-[10px] font-mono text-outline truncate">
                      ID: {p.discordId}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => requestAction(p.id, "APPROVE", p.username)}
                    className="flex items-center gap-1 px-3.5 py-2 rounded-xl bg-white text-black text-xs font-semibold hover:bg-white/90 active:scale-95 transition-all cursor-pointer min-h-[40px]"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Approve</span>
                  </button>
                  <button
                    onClick={() => requestAction(p.id, "REJECT", p.username)}
                    className="flex items-center gap-1 px-3 py-2 rounded-xl bg-surface-container hover:bg-red-500/20 text-outline hover:text-red-300 text-xs active:scale-95 transition-all cursor-pointer min-h-[40px]"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 02: Members Moderation Table */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-4 bg-white rounded-full" />
            <h2 className="text-base font-semibold text-white">Guild Members Directory</h2>
            <span className="text-xs font-mono text-outline">({filteredMembers.length})</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-outline absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Search member..."
                className="bg-surface-container-low border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-outline focus:outline-none w-48"
              />
            </div>

            <select
              value={memberFilter}
              onChange={(e) => setMemberFilter(e.target.value)}
              className="bg-surface-container-low border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="PENDING">PENDING</option>
              <option value="SUSPENDED">SUSPENDED</option>
              <option value="REJECTED">REJECTED</option>
            </select>
          </div>
        </div>

        {/* Solid Table per AGENTS.md §4 (Glass strictly forbidden on tables) */}
        <div className="bg-surface-container-low border border-white/[0.08] rounded-xl overflow-hidden shadow-md">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-surface-container-lowest text-outline font-mono text-[10px] uppercase tracking-wider border-b border-white/[0.06]">
                  <th className="py-3 px-4">Member Identity</th>
                  <th className="py-3 px-3">Role</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Findings</th>
                  <th className="py-3 px-3">Joined</th>
                  <th className="py-3 px-4 text-right">Moderation Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {filteredMembers.map((m) => (
                  <tr key={m.id} className="hover:bg-surface-container/60 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        {m.avatar ? (
                          <img
                            src={m.avatar}
                            alt={m.username}
                            className="w-6 h-6 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center font-mono text-[10px] text-white">
                            {m.username.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="flex flex-col">
                          <span className="font-medium text-white">@{m.username}</span>
                          <span className="font-mono text-[9px] text-outline">{m.discordId}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-white">
                      {m.role}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded text-[10px] font-mono uppercase ${
                          m.status === "ACTIVE"
                            ? "bg-white/10 text-white"
                            : m.status === "PENDING"
                            ? "bg-white/5 text-outline"
                            : "bg-red-500/20 text-red-300"
                        }`}
                      >
                        {m.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-outline">
                      {m._count?.findings || 0}
                    </td>
                    <td className="py-3 px-3 font-mono text-outline text-[11px]">
                      {new Date(m.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {!m.isOwner ? (
                        <div className="inline-flex items-center gap-1.5">
                          {m.status === "SUSPENDED" ? (
                            <button
                              onClick={() => requestAction(m.id, "REINSTATE", m.username)}
                              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-mono transition-all min-h-[36px] flex items-center cursor-pointer"
                            >
                              Reinstate
                            </button>
                          ) : (
                            <button
                              onClick={() => requestAction(m.id, "SUSPEND", m.username)}
                              className="px-3 py-1.5 rounded-lg bg-surface-container hover:bg-red-500/20 text-outline hover:text-red-300 text-[11px] font-mono transition-all min-h-[36px] flex items-center cursor-pointer"
                            >
                              Suspend
                            </button>
                          )}
                          <button
                            onClick={() => requestAction(m.id, "REMOVE", m.username)}
                            className="px-3 py-1.5 rounded-lg bg-surface-container hover:bg-red-500/20 text-outline hover:text-red-400 text-[11px] font-mono transition-all min-h-[36px] flex items-center cursor-pointer"
                            title="Soft delete user"
                          >
                            Remove
                          </button>
                        </div>
                      ) : (
                        <span className="font-mono text-[10px] text-outline">Immune (Owner)</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 03: Read-Only Audit Log */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-4 bg-white rounded-full" />
          <h2 className="text-base font-semibold text-white">Immutable Security Audit Trail</h2>
          <span className="text-xs font-mono text-outline">({auditLogs.length} events)</span>
        </div>

        <div className="bg-surface-container-low border border-white/[0.08] rounded-xl overflow-hidden shadow-md">
          <div className="overflow-x-auto max-h-80">
            <table className="w-full text-left border-collapse text-xs font-mono">
              <thead>
                <tr className="bg-surface-container-lowest text-outline text-[10px] uppercase tracking-wider border-b border-white/[0.06] sticky top-0">
                  <th className="py-2.5 px-4">Timestamp</th>
                  <th className="py-2.5 px-3">Actor</th>
                  <th className="py-2.5 px-3">Action</th>
                  <th className="py-2.5 px-3">Resource</th>
                  <th className="py-2.5 px-4">IP / Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-surface-container/50">
                    <td className="py-2.5 px-4 text-outline text-[11px]">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-white">
                      {log.actor ? `@${log.actor.username}` : "SYSTEM"}
                    </td>
                    <td className="py-2.5 px-3 text-white font-semibold">
                      {log.action}
                    </td>
                    <td className="py-2.5 px-3 text-outline">
                      {log.resource} {log.resourceId ? `#${log.resourceId.slice(-6)}` : ""}
                    </td>
                    <td className="py-2.5 px-4 text-outline/80 text-[10px] truncate max-w-xs">
                      {log.ip || "internal"} {log.details ? `• ${log.details}` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Floating Bottom Confirmation Bar (Discord style with BorderBeam glow) */}
      {pendingAction && (
        <div
          className="fixed bottom-6 inset-x-0 z-50 flex justify-center pointer-events-none px-4 md:pl-[260px] md:pr-8 animate-in fade-in slide-in-from-bottom-5 duration-200"
          role="alertdialog"
          aria-modal="true"
          aria-label={`Confirm ${pendingAction.action}`}
        >
          <div className="w-full max-w-2xl pointer-events-auto">
            <BorderBeam
              color="#FFFFFF"
              glow={true}
              length={28}
              thickness={0.8}
              speed={4.5}
              className="rounded-2xl"
            >
              <div className="relative overflow-hidden rounded-2xl bg-[linear-gradient(180deg,rgba(22,22,28,0.78)_0%,rgba(10,10,14,0.88)_40%,rgba(3,3,5,0.96)_100%)] backdrop-blur-2xl backdrop-saturate-[190%] border border-white/[0.14] shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.4),inset_0_-1px_0.5px_rgba(255,255,255,0.06),0_20px_50px_rgba(0,0,0,0.95)] p-3.5 sm:p-4 flex items-center justify-between gap-4">
                {/* Glossy black glass specular top light sheen */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[45%] rounded-t-2xl bg-gradient-to-b from-white/[0.12] via-white/[0.02] to-transparent"
                />
                {/* Overhead curved glass reflection highlight */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 w-4/5 h-20 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.16)_0%,rgba(255,255,255,0.03)_45%,transparent_75%)] blur-[1px]"
                />
                {/* Subtle diagonal glass sheen */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-2xl bg-[linear-gradient(120deg,transparent_20%,rgba(255,255,255,0.03)_35%,rgba(255,255,255,0.08)_40%,transparent_52%)] opacity-70"
                />

                <div className="relative z-10 flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-5 h-5 rounded-full bg-[#f0b232] text-black flex items-center justify-center font-bold text-xs shrink-0 select-none shadow-[0_0_12px_rgba(240,178,50,0.5)]">
                    !
                  </div>
                  <p className="text-xs sm:text-sm font-medium text-white/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                    Are you sure you want to perform action{" "}
                    <span className="font-bold text-white underline decoration-white/40 underline-offset-2">
                      {pendingAction.action}
                    </span>
                    {pendingAction.username ? ` on @${pendingAction.username}` : ""}?
                  </p>
                </div>

                <div className="relative z-10 flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPendingAction(null)}
                    disabled={isExecutingAction}
                    className="px-3.5 py-1.5 text-xs font-semibold text-zinc-300 hover:text-white hover:bg-white/10 rounded-xl transition-all cursor-pointer disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmAction}
                    disabled={isExecutingAction}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-md min-h-[36px] flex items-center gap-1.5 disabled:opacity-50 ${
                      pendingAction.action === "REMOVE" ||
                      pendingAction.action === "SUSPEND" ||
                      pendingAction.action === "REJECT"
                        ? "bg-[#da373c] hover:bg-[#c02e34] text-white shadow-[0_0_15px_rgba(218,55,60,0.4)]"
                        : "bg-[#23a55a] hover:bg-[#1f934f] text-white shadow-[0_0_15px_rgba(35,165,90,0.4)]"
                    }`}
                  >
                    {isExecutingAction ? (
                      <>
                        <div className="w-3.5 h-3.5 rounded-full border-2 border-white/20 border-t-white animate-spin" />
                        <span>Processing...</span>
                      </>
                    ) : (
                      <span>Yes</span>
                    )}
                  </button>
                </div>
              </div>
            </BorderBeam>
          </div>
        </div>
      )}
    </div>
  );
};
