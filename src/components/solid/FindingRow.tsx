import React from "react";
import { Link } from "react-router-dom";
import { Database, MessageSquare, ArrowRight, Globe, Server, Terminal, Lock, Users } from "lucide-react";

export interface FindingSummary {
  id: string;
  ref: string;
  title: string;
  target: string;
  targetType: string;
  affectedAsset: string;
  vulnType: string;
  suggestedSeverity: string;
  severity: string | null;
  status: string;
  visibility: string;
  summary: string;
  tags?: string[];
  reporter: {
    id: string;
    username: string;
    avatar: string | null;
  };
  createdAt: string;
  commentsCount?: number;
}

export const FindingRow: React.FC<{ finding: FindingSummary }> = ({ finding }) => {
  const activeSeverity = finding.severity || finding.suggestedSeverity;

  const severityStyles: Record<string, { bg: string; text: string; dot: string }> = {
    CRITICAL: {
      bg: "bg-white/10 text-white",
      text: "CRITICAL",
      dot: "bg-white",
    },
    HIGH: {
      bg: "bg-white/[0.08] text-white/90",
      text: "HIGH",
      dot: "bg-white/80",
    },
    MEDIUM: {
      bg: "bg-white/[0.06] text-white/70",
      text: "MEDIUM",
      dot: "bg-white/60",
    },
    LOW: {
      bg: "bg-white/[0.04] text-white/50",
      text: "LOW",
      dot: "bg-white/40",
    },
  };

  const currentSev = severityStyles[activeSeverity] || severityStyles.MEDIUM;

  const getTargetIcon = (type: string) => {
    switch (type) {
      case "DATABASE":
        return <Database className="w-3.5 h-3.5 text-outline" />;
      case "API":
      case "WEB_APP":
        return <Globe className="w-3.5 h-3.5 text-outline" />;
      case "SERVER":
        return <Server className="w-3.5 h-3.5 text-outline" />;
      default:
        return <Terminal className="w-3.5 h-3.5 text-outline" />;
    }
  };

  // Formatted date
  const timeAgo = (dateStr: string) => {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    if (diffHours < 1) return "Just now";
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  return (
    <Link
      to={`/findings/${finding.ref}`}
      className="group relative flex flex-col md:flex-row md:items-center justify-between p-4 md:p-5 rounded-xl bg-surface-container-lowest hover:bg-surface-container-low border border-white/[0.08] hover:border-white/20 transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] gap-4 cursor-pointer focus-visible:ring-2 focus-visible:ring-white/20 active:scale-[0.99]"
    >
      <div className="flex flex-col gap-1.5 flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          {/* Severity Badge */}
          <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono tracking-tight ${currentSev.bg}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${currentSev.dot}`} />
            {currentSev.text}
          </span>

          {/* Reference Identifier */}
          <span className="font-mono text-xs text-outline">{finding.ref}</span>
          <span className="text-outline/40">•</span>

          {/* Status Label */}
          <span className="text-xs uppercase tracking-wider text-secondary font-medium">
            {finding.status.replace("_", " ")}
          </span>

          {/* Visibility badge */}
          {finding.visibility === "TEAM" ? (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-mono text-emerald-400">
              <Users className="w-3 h-3" />
              TEAM
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/[0.05] border border-white/10 text-[10px] font-mono text-outline">
              <Lock className="w-3 h-3 text-outline" />
              PRIVATE
            </span>
          )}
        </div>

        {/* Title */}
        <h3 className="text-headline-sm font-medium text-primary tracking-tight group-hover:text-white transition-colors">
          {finding.title}
        </h3>

        {/* Metadata sub-row */}
        <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-on-surface-variant mt-0.5">
          <div className="flex items-center gap-1.5 text-secondary">
            {getTargetIcon(finding.targetType)}
            <span className="truncate max-w-[260px]">{finding.target}</span>
          </div>

          <div className="flex items-center gap-1.5">
            {finding.reporter.avatar ? (
              <img
                src={finding.reporter.avatar}
                alt={finding.reporter.username}
                className="w-4 h-4 rounded-full object-cover"
              />
            ) : (
              <div className="w-4 h-4 rounded-full bg-surface-container-high flex items-center justify-center font-mono text-[9px] text-primary">
                {finding.reporter.username.charAt(0).toUpperCase()}
              </div>
            )}
            <span>@{finding.reporter.username}</span>
          </div>

          {finding.commentsCount !== undefined && (
            <div className="flex items-center gap-1 text-outline">
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{finding.commentsCount} notes</span>
            </div>
          )}

          <span className="text-outline">{timeAgo(finding.createdAt)}</span>
        </div>
      </div>

      {/* Right Tags & Arrow */}
      <div className="flex items-center justify-between md:justify-end gap-3 shrink-0 border-t md:border-t-0 border-white/[0.06] pt-2 md:pt-0">
        {finding.tags && finding.tags.length > 0 && (
          <div className="flex items-center gap-1.5">
            {finding.tags.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="font-mono text-[10px] text-outline bg-surface-container-high px-2 py-0.5 rounded"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-outline group-hover:text-primary group-hover:translate-x-0.5 transition-all">
          <ArrowRight className="w-4 h-4" />
        </div>
      </div>
    </Link>
  );
};
