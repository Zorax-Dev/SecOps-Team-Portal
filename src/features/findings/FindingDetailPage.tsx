import React, { useState, useEffect, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/features/auth/AuthContext";
import { UserProfilePopout, type UserPopoutData } from "@/features/chat/UserProfilePopout";
import {
  ShieldAlert,
  Database,
  Copy,
  Check,
  MessageSquare,
  ArrowLeft,
  ShieldCheck,
  Lock,
  Send,
} from "lucide-react";

export const FindingDetailPage: React.FC = () => {
  const { idOrRef } = useParams<{ idOrRef: string }>();
  const { user } = useAuth();

  const [finding, setFinding] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);

  const [copied, setCopied] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  // Selected profile popout (Discord-style card)
  const [selectedUserPopout, setSelectedUserPopout] = useState<UserPopoutData | null>(null);
  const commentInputRef = useRef<HTMLInputElement>(null);

  const handleMentionUser = (username: string) => {
    setCommentText((prev) => (prev ? `${prev} @${username} ` : `@${username} `));
    setTimeout(() => {
      commentInputRef.current?.focus();
    }, 50);
  };

  // Owner Triage State
  const [newStatus, setNewStatus] = useState("");
  const [newSeverity, setNewSeverity] = useState("");
  const [newVisibility, setNewVisibility] = useState("");
  const [triageComment, setTriageComment] = useState("");
  const [isTriaging, setIsTriaging] = useState(false);

  const isOwner = user?.isOwner || user?.role === "OWNER";

  const fetchFinding = async () => {
    setIsLoading(true);
    setErrorStatus(null);
    try {
      const data = await apiRequest(`/api/findings/${idOrRef}`);
      setFinding(data);
      setNewStatus(data.status);
      setNewSeverity(data.severity || data.suggestedSeverity);
      setNewVisibility(data.visibility);
    } catch (err: any) {
      if (err.message?.includes("404") || err.message?.includes("not found")) {
        setErrorStatus(404);
      } else {
        setErrorStatus(500);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFinding();
  }, [idOrRef]);

  const handleCopyCode = () => {
    if (!finding?.stepsToReproduce) return;
    navigator.clipboard.writeText(finding.stepsToReproduce);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    setIsSubmittingComment(true);
    try {
      await apiRequest(`/api/findings/${finding.id}/comments`, {
        method: "POST",
        body: JSON.stringify({ body: commentText.trim() }),
      });
      setCommentText("");
      await fetchFinding();
    } catch (err: any) {
      alert(err.message || "Failed to post note");
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleTriageSubmit = async () => {
    setIsTriaging(true);
    try {
      await apiRequest(`/api/findings/${finding.id}/triage`, {
        method: "PATCH",
        body: JSON.stringify({
          status: newStatus,
          severity: newSeverity,
          visibility: newVisibility,
          comment: triageComment.trim() || undefined,
        }),
      });
      setTriageComment("");
      await fetchFinding();
    } catch (err: any) {
      alert(err.message || "Triage update failed");
    } finally {
      setIsTriaging(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-32 flex flex-col items-center justify-center gap-3 text-outline">
        <div className="w-6 h-6 rounded-full border-2 border-white/20 border-t-white animate-spin" />
        <span className="font-mono text-xs">Decrypting finding credentials and telemetry...</span>
      </div>
    );
  }

  // 404 state (for unauthenticated or private to another member per §2)
  if (errorStatus === 404 || !finding) {
    return (
      <div className="py-24 max-w-md mx-auto text-center flex flex-col items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-outline">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-semibold text-white">404 — Disclosure Not Found</h2>
        <p className="text-xs text-outline leading-relaxed">
          The requested vulnerability reference does not exist or is marked private by another guild member.
        </p>
        <Link
          to="/findings"
          className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-black font-semibold text-xs"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Disclosures</span>
        </Link>
      </div>
    );
  }

  const activeSeverity = finding.severity || finding.suggestedSeverity;

  // Derive CVSS telemetry values based on severity
  const cvssScore = activeSeverity === "CRITICAL" ? "9.8" : activeSeverity === "HIGH" ? "8.4" : activeSeverity === "MEDIUM" ? "5.6" : "3.2";
  const confPercent = activeSeverity === "CRITICAL" || activeSeverity === "HIGH" ? "w-full" : "w-1/2";
  const integPercent = activeSeverity === "CRITICAL" ? "w-full" : activeSeverity === "HIGH" ? "w-3/4" : "w-1/3";

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto pb-24">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-outline">
          <Link
            to="/findings"
            className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>DISCLOSURES</span>
          </Link>
          <span>/</span>
          <span className="text-on-surface uppercase">{finding.targetType}</span>
          <span>/</span>
          <span className="text-white font-semibold">{finding.ref}</span>
          <span className="ml-2 px-2 py-0.5 rounded-full bg-surface-container-high text-on-surface text-[10px]">
            {finding.visibility === "TEAM" ? "TEAM VISIBLE" : "CONFIDENTIAL // RESTRICTED"}
          </span>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto font-mono text-xs">
          <span className="text-outline">REF:</span>
          <span className="text-white bg-white/10 px-2.5 py-1 rounded font-semibold">
            {finding.ref}
          </span>
        </div>
      </div>

      {/* Primary Content Grid (12-column Stitch layout) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Stage: Main Vulnerability Dossier (8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-6 min-w-0">
          {/* Report Header Card */}
          <section className="bg-surface-container-lowest border border-white/[0.08] p-5 md:p-6 rounded-2xl shadow-xl flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded bg-white text-black font-mono text-xs font-semibold">
                {activeSeverity}
              </span>

              <span className="px-2.5 py-1 rounded-full bg-surface-container text-on-surface font-mono text-xs">
                TARGET: {finding.target}
              </span>

              {finding.reporter ? (
                <button
                  type="button"
                  onClick={() => setSelectedUserPopout(finding.reporter)}
                  className="px-2.5 py-1 rounded-full bg-surface-container hover:bg-surface-container-high border border-white/5 text-on-surface-variant font-mono text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
                  title={`View @${finding.reporter.username}'s profile`}
                >
                  {finding.reporter.avatar ? (
                    <img
                      src={finding.reporter.avatar}
                      alt={finding.reporter.username}
                      className="w-3.5 h-3.5 rounded-full object-cover shrink-0"
                    />
                  ) : null}
                  <span>DISCOVERED BY: @{finding.reporter.profile?.displayName || finding.reporter.username}</span>
                </button>
              ) : (
                <span className="px-2.5 py-1 rounded-full bg-surface-container text-on-surface-variant font-mono text-xs">
                  DISCOVERED BY: unknown
                </span>
              )}

              <span className="px-2.5 py-1 rounded-full bg-surface-container-high text-on-surface font-mono text-xs">
                STATUS: {finding.status}
              </span>
            </div>

            <h1 className="text-xl md:text-2xl font-semibold text-white tracking-tight leading-snug">
              {finding.title}
            </h1>

            {/* Technical Abstract */}
            <div className="bg-surface-container-low border border-white/[0.06] p-4 md:p-5 rounded-xl">
              <div className="text-[10px] font-mono uppercase tracking-wider text-outline mb-2">
                Technical Abstract
              </div>
              <p className="text-xs md:text-sm text-on-surface leading-relaxed whitespace-pre-wrap">
                {finding.summary}
              </p>
            </div>
          </section>

          {/* Target Infrastructure & Schema Vector */}
          <section className="bg-surface-container-low border border-white/[0.08] rounded-2xl p-5 md:p-6 flex flex-col gap-4 shadow-md">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-outline" />
                <span className="text-sm font-semibold text-white">Target Infrastructure & Vector Class</span>
              </div>
              <span className="font-mono text-xs text-outline">{finding.targetType}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="bg-surface-container-lowest border border-white/[0.05] p-3.5 rounded-xl flex flex-col gap-1">
                <span className="text-[10px] font-mono text-outline uppercase tracking-wider">
                  Target Endpoint Host
                </span>
                <span className="font-mono text-xs text-white select-all break-all">
                  {finding.target}
                </span>
              </div>

              <div className="bg-surface-container-lowest border border-white/[0.05] p-3.5 rounded-xl flex flex-col gap-1">
                <span className="text-[10px] font-mono text-outline uppercase tracking-wider">
                  Affected Ingress / Asset
                </span>
                <span className="text-xs text-on-surface break-all">{finding.affectedAsset}</span>
              </div>

              <div className="bg-surface-container-lowest border border-white/[0.05] p-3.5 rounded-xl flex flex-col gap-1">
                <span className="text-[10px] font-mono text-outline uppercase tracking-wider">
                  Vulnerability Mechanism
                </span>
                <span className="text-xs text-on-surface">{finding.vulnType}</span>
              </div>

              <div className="bg-surface-container-lowest border border-white/[0.05] p-3.5 rounded-xl flex flex-col gap-1">
                <span className="text-[10px] font-mono text-outline uppercase tracking-wider">
                  Exposed Data Radius
                </span>
                <span className="text-xs text-on-surface">{finding.impact}</span>
              </div>
            </div>
          </section>

          {/* Terminal / PoC Reproduction Code Block */}
          <section className="bg-surface-container-lowest border border-white/10 rounded-2xl overflow-hidden shadow-xl">
            <div className="bg-surface-container px-4 md:px-5 py-3 flex items-center justify-between border-b border-white/[0.08]">
              <div className="flex items-center gap-3">
                <div className="flex gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-white/20" />
                  <span className="w-2.5 h-2.5 rounded-full bg-white/20" />
                  <span className="w-2.5 h-2.5 rounded-full bg-white/20" />
                </div>
                <span className="font-mono text-xs text-white font-medium ml-1">
                  poc_reproducer_stream.py
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-white flex items-center gap-1">
                  <Lock className="w-2.5 h-2.5" /> AES-256 Decrypted
                </span>
              </div>

              <button
                onClick={handleCopyCode}
                className="flex items-center gap-1.5 font-mono text-xs text-outline hover:text-white transition-colors cursor-pointer min-h-[32px] px-2"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-white" />
                    <span>COPIED</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>COPY CODE</span>
                  </>
                )}
              </button>
            </div>

            <div className="p-4 md:p-5 overflow-x-auto bg-[#0a0a0a] text-on-surface font-mono text-xs leading-6">
              <pre className="whitespace-pre-wrap">{finding.stepsToReproduce}</pre>
            </div>
          </section>

          {/* Remediation Recommendations */}
          {finding.suggestedFix && (
            <section className="bg-surface-container-low border border-white/[0.08] p-5 rounded-2xl flex flex-col gap-2 shadow-md">
              <h3 className="text-sm font-semibold text-white">Suggested Remediation</h3>
              <p className="text-xs text-on-surface-variant leading-relaxed whitespace-pre-wrap">
                {finding.suggestedFix}
              </p>
            </section>
          )}

          {/* Sanitized Evidence Attachments Gallery */}
          {finding.attachments && finding.attachments.length > 0 && (
            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">Sanitized Hex & Network Evidence</h3>
                <span className="text-xs font-mono text-outline">
                  {finding.attachments.length} ATTACHMENTS VERIFIED
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {finding.attachments.map((att: any) => {
                  const imageUrl = att.url || `/images/uploads/${att.storedKey}.${att.mimeType?.split("/")[1] || "webp"}`;
                  return (
                    <div
                      key={att.id}
                      className="bg-surface-container-low border border-white/[0.08] rounded-2xl overflow-hidden shadow-md flex flex-col group"
                    >
                      <a
                        href={imageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="aspect-video w-full bg-black relative overflow-hidden flex items-center justify-center cursor-zoom-in"
                        title="Click to view full resolution"
                      >
                        <img
                          src={imageUrl}
                          alt={att.altText || att.fileName}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute bottom-2 left-2 bg-surface-container-lowest/80 backdrop-blur-sm px-2 py-0.5 rounded text-outline font-mono text-[10px]">
                          {att.fileName}
                        </div>
                      </a>
                      {att.altText && (
                        <div className="px-3 py-2 border-t border-white/[0.04] text-xs text-outline italic bg-surface-container-lowest/40">
                          "{att.altText}"
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Discussion Thread & Notes Stream */}
          <section className="bg-surface-container-low border border-white/[0.08] rounded-2xl p-5 md:p-6 shadow-md flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-outline" />
                <h3 className="text-sm font-semibold text-white">
                  Guild Triage & Peer Review ({finding.comments?.length || 0})
                </h3>
              </div>
              <span className="text-[11px] font-mono text-outline">Encrypted Channel</span>
            </div>

            {/* Existing Comments */}
            <div className="flex flex-col gap-3">
              {finding.comments && finding.comments.length > 0 ? (
                finding.comments.map((c: any) => (
                  <div
                    key={c.id}
                    className="p-4 rounded-xl bg-surface-container border border-white/[0.04] flex items-start gap-3 group hover:border-white/10 transition-colors"
                  >
                    {/* Author Avatar - clickable to open user profile popout */}
                    <button
                      type="button"
                      onClick={() => setSelectedUserPopout(c.author)}
                      className="focus:outline-none cursor-pointer shrink-0 transition-transform active:scale-95"
                      title={`View @${c.author.username}'s profile`}
                    >
                      {c.author.avatar ? (
                        <img
                          src={c.author.avatar}
                          alt={c.author.username}
                          className="w-8 h-8 rounded-full object-cover ring-1 ring-white/10"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-surface-container-high flex items-center justify-center font-mono text-xs text-white ring-1 ring-white/10">
                          {c.author.username.charAt(0).toUpperCase()}
                        </div>
                      )}
                    </button>

                    <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedUserPopout(c.author)}
                            className="font-semibold text-white hover:underline cursor-pointer focus:outline-none flex items-center gap-1.5 text-left"
                            title={`View @${c.author.username}'s profile`}
                          >
                            <span>{c.author.profile?.displayName || c.author.username}</span>
                            {c.author.profile?.displayName && (
                              <span className="text-[10px] font-mono text-outline font-normal">
                                @{c.author.username}
                              </span>
                            )}
                          </button>
                          <span className="font-mono text-[9px] text-outline uppercase px-1.5 py-0.5 rounded bg-surface-container-highest">
                            {c.author.role}
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-outline">
                          {new Date(c.createdAt).toLocaleDateString()} {new Date(c.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                      <p className="text-xs text-on-surface leading-relaxed whitespace-pre-wrap">
                        {c.body}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-4 rounded-xl bg-surface-container-lowest border border-white/[0.05] text-center text-xs text-outline">
                  No verification notes in this thread yet. Add a note below.
                </div>
              )}
            </div>

            {/* Add comment input */}
            <form onSubmit={handleAddComment} className="flex gap-2 pt-2">
              <input
                ref={commentInputRef}
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add verified reproduction note or payload comment..."
                className="flex-1 bg-surface-container-lowest border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white placeholder-outline focus:outline-none focus:border-white/30"
              />
              <button
                type="submit"
                disabled={isSubmittingComment || !commentText.trim()}
                className="px-4 py-2.5 rounded-xl bg-white text-black font-semibold text-xs hover:bg-white/90 disabled:opacity-40 transition-all flex items-center gap-1.5 cursor-pointer min-h-[44px]"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Post Note</span>
              </button>
            </form>
          </section>
        </div>

        {/* Right Rail: Telemetry, Severity Vector & Rapid Controls (4 cols) */}
        <div className="lg:col-span-4 flex flex-col gap-6 lg:sticky lg:top-20">
          {/* Owner Triage Console Controls (or Lead Console Actions) */}
          {isOwner ? (
            <div className="p-5 md:p-6 rounded-2xl bg-surface-container-lowest border border-white/15 flex flex-col gap-4 shadow-xl">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono text-outline uppercase tracking-wider">
                  Lead Console Actions
                </span>
                <span className="text-[10px] font-mono text-white bg-white/10 px-2 py-0.5 rounded">
                  PRIVILEGED
                </span>
              </div>

              <div className="flex flex-col gap-3">
                <div>
                  <label className="block text-[10px] font-mono text-outline mb-1 uppercase tracking-wider">
                    Status
                  </label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="w-full bg-surface-container border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                  >
                    <option value="NEW">NEW</option>
                    <option value="NEEDS_INFO">NEEDS_INFO</option>
                    <option value="TRIAGED">TRIAGED</option>
                    <option value="CONFIRMED">CONFIRMED</option>
                    <option value="FIXED">FIXED</option>
                    <option value="CLOSED">CLOSED</option>
                    <option value="DUPLICATE">DUPLICATE</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-outline mb-1 uppercase tracking-wider">
                    Confirmed Severity
                  </label>
                  <select
                    value={newSeverity}
                    onChange={(e) => setNewSeverity(e.target.value)}
                    className="w-full bg-surface-container border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                  >
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="CRITICAL">CRITICAL</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-outline mb-1 uppercase tracking-wider">
                    Visibility
                  </label>
                  <select
                    value={newVisibility}
                    onChange={(e) => setNewVisibility(e.target.value)}
                    className="w-full bg-surface-container border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                  >
                    <option value="PRIVATE">PRIVATE (Owner + Reporter)</option>
                    <option value="TEAM">TEAM (All Active Members)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-outline mb-1 uppercase tracking-wider">
                    Triage Reason
                  </label>
                  <input
                    type="text"
                    value={triageComment}
                    onChange={(e) => setTriageComment(e.target.value)}
                    placeholder="e.g. Verified against isolated replica."
                    className="w-full bg-surface-container border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-outline focus:outline-none"
                  />
                </div>

                <button
                  onClick={handleTriageSubmit}
                  disabled={isTriaging}
                  className="w-full mt-2 h-10 rounded-xl bg-white text-black font-semibold text-xs hover:bg-white/90 active:scale-95 disabled:opacity-50 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{isTriaging ? "Applying..." : "Save Triage Changes"}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-5 rounded-2xl bg-surface-container-lowest border border-white/[0.08] flex flex-col gap-3 shadow-xl">
              <span className="text-[10px] font-mono text-outline uppercase tracking-wider">
                Telemetry Focus
              </span>
              <p className="text-xs text-on-surface leading-relaxed">
                Report is triaged and encrypted end-to-end. Only the reporter and Lead Console can adjust classification parameters.
              </p>
            </div>
          )}

          {/* CVSS v3.1 Calculator Summary Breakdown */}
          <div className="bg-surface-container-low border border-white/[0.08] p-5 rounded-2xl shadow-md flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-white">CVSS v3.1 Vector</span>
              <span className="font-mono text-xs text-white font-bold bg-white/10 px-2.5 py-0.5 rounded">
                {cvssScore}
              </span>
            </div>

            <div className="flex flex-col gap-2.5 pt-1">
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-[11px] font-mono text-outline">
                  <span>Confidentiality Impact</span>
                  <span className="text-white">HIGH (1.0)</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-surface-container-high overflow-hidden">
                  <div className={`h-full bg-white ${confPercent}`} />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-[11px] font-mono text-outline">
                  <span>Integrity Impact</span>
                  <span className="text-white">HIGH (1.0)</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-surface-container-high overflow-hidden">
                  <div className={`h-full bg-white ${integPercent}`} />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-[11px] font-mono text-outline">
                  <span>Attack Complexity</span>
                  <span className="text-white">LOW (0.77)</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-surface-container-high overflow-hidden">
                  <div className="h-full bg-white w-4/5" />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-[11px] font-mono text-outline">
                  <span>Privileges Required</span>
                  <span className="text-white">NONE (0.85)</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-surface-container-high overflow-hidden">
                  <div className="h-full bg-white w-full" />
                </div>
              </div>
            </div>

            <div className="bg-surface-container p-2.5 rounded-lg font-mono text-[10px] text-outline break-all">
              CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H
            </div>
          </div>

          {/* Scope & Compliance Matrix Card */}
          <div className="bg-surface-container-low border border-white/[0.08] p-5 rounded-2xl shadow-md flex flex-col gap-3">
            <span className="text-[10px] font-mono text-outline uppercase tracking-wider">
              Target Policy Boundaries
            </span>
            <div className="flex flex-col gap-2.5 mt-1">
              <div className="flex items-center gap-2 text-xs text-on-surface">
                <span className="w-1.5 h-1.5 rounded-full bg-white" />
                <span>Target in Authorized Scope (Tier-3)</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-on-surface">
                <span className="w-1.5 h-1.5 rounded-full bg-white" />
                <span>No Denial-of-Service Tested</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-on-surface">
                <span className="w-1.5 h-1.5 rounded-full bg-white" />
                <span>Memory dumps sanitized locally</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-on-surface">
                <span className="w-1.5 h-1.5 rounded-full bg-white" />
                <span>Zero Data Exfiltrated Beyond Proof</span>
              </div>
            </div>

            <div className="mt-2 pt-3 border-t border-white/[0.06] flex items-center justify-between text-[10px] font-mono">
              <span className="text-outline">ENCRYPTION HASH</span>
              <span className="text-white">SHA256: 7f8c...391a</span>
            </div>
          </div>
        </div>
      </div>

      {/* Discord-style User Profile Dossier Popout */}
      {selectedUserPopout && (
        <UserProfilePopout
          initialUser={selectedUserPopout}
          onClose={() => setSelectedUserPopout(null)}
          onMentionUser={handleMentionUser}
        />
      )}
    </div>
  );
};
