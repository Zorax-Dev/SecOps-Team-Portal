import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "@/lib/api";
import { FindingRow, type FindingSummary } from "@/components/solid/FindingRow";
import { Search, Plus, Filter, ShieldAlert } from "lucide-react";

export const FindingsFeedPage: React.FC = () => {
  const [findings, setFindings] = useState<FindingSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedVector, setSelectedVector] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const vectorFilters = [
    { id: "all", label: "All Vectors" },
    { id: "DATABASE", label: "External DBs", vulnType: "EXPOSED_DATABASE" },
    { id: "AUTH_BYPASS", label: "Auth Bypass", vulnType: "AUTH_BYPASS" },
    { id: "SQL_INJECTION", label: "SQLi / Injection", vulnType: "SQL_INJECTION" },
    { id: "DATA_EXPOSURE", label: "Data Exposure", vulnType: "DATA_EXPOSURE" },
    { id: "MISCONFIGURATION", label: "Misconfiguration", vulnType: "MISCONFIGURATION" },
  ];

  const fetchFindings = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);

      const activeVector = vectorFilters.find((v) => v.id === selectedVector);
      if (activeVector && activeVector.vulnType) {
        params.set("vulnType", activeVector.vulnType);
      }

      const res = await apiRequest<{ data: FindingSummary[] }>(
        `/api/findings?${params.toString()}`
      );
      setFindings(res.data);
    } catch (err) {
      console.error("Failed to load findings:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchFindings();
    }, 200);
    return () => clearTimeout(timer);
  }, [search, selectedVector, statusFilter]);

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto pb-16">
      {/* Macro Section: Header & Telemetry matching Stitch Spec */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-white/[0.08]">
        <div className="flex flex-col gap-1.5 max-w-xl">
          <div className="flex items-center gap-2 text-outline font-mono text-xs uppercase tracking-wider">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            <span>Guild Terminal // Audit Feed</span>
            <span className="text-white/20">/</span>
            <span>Classified Restricted</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
            Vulnerability & Bug Disclosures
          </h1>
          <p className="text-xs sm:text-sm text-outline leading-relaxed">
            Documented exploits, zero-days, and security defects identified in external targets.
          </p>
        </div>

        {/* Quick Telemetry & Action Trigger */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
          <div className="flex items-center gap-4 sm:gap-6 px-4 py-2 bg-surface-container-lowest border border-white/[0.08] rounded-xl">
            <div className="flex flex-col">
              <span className="font-mono text-[10px] text-outline uppercase tracking-wider">Active Logs</span>
              <span className="font-semibold text-white text-base sm:text-lg">{String(findings.length).padStart(2, "0")}</span>
            </div>
            <div className="w-px h-6 bg-white/10" />
            <div className="flex flex-col">
              <span className="font-mono text-[10px] text-white/80 uppercase tracking-wider">Crit Delta</span>
              <span className="font-semibold text-white text-base sm:text-lg">
                {String(findings.filter((f) => (f.severity || f.suggestedSeverity) === "CRITICAL").length).padStart(2, "0")}
              </span>
            </div>
            <div className="w-px h-6 bg-white/10" />
            <div className="flex flex-col">
              <span className="font-mono text-[10px] text-outline uppercase tracking-wider">Targets</span>
              <span className="font-semibold text-secondary text-base sm:text-lg">
                {String(new Set(findings.map((f) => f.target)).size).padStart(2, "0")}
              </span>
            </div>
          </div>

          <Link
            to="/findings/new"
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-white text-black font-medium text-xs tracking-tight shadow-md hover:bg-white/90 active:scale-[0.98] transition-all min-h-[44px]"
            id="open-disclosure-modal"
          >
            <Plus className="w-4 h-4" />
            <span>Submit New Disclosure</span>
          </Link>
        </div>
      </section>

      {/* Filter & Parameter Controls */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          {/* Search Input Surface */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search target system, CVE, researcher, severity..."
              className="w-full h-10 bg-surface-container-lowest border border-white/[0.08] rounded-xl pl-10 pr-12 text-xs text-white placeholder-outline focus:outline-none focus:border-white/30 transition-all focus-visible:ring-2 focus-visible:ring-white/20"
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2 hidden sm:flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/[0.06] text-outline font-mono text-[10px]">
              <span>⌘</span><span>K</span>
            </div>
          </div>

          {/* Status Sort Action */}
          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0 w-full sm:w-auto">
            <div className="flex items-center gap-2 px-3 h-10 rounded-xl bg-surface-container-lowest border border-white/[0.08] text-xs text-outline w-full sm:w-auto">
              <Filter className="w-3.5 h-3.5" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-transparent text-xs text-white focus:outline-none cursor-pointer flex-1"
                aria-label="Filter findings by status"
              >
                <option value="all" className="bg-[#121212] text-white">All Statuses</option>
                <option value="NEW" className="bg-[#121212] text-white">Status: New</option>
                <option value="TRIAGED" className="bg-[#121212] text-white">Status: Triaged</option>
                <option value="CONFIRMED" className="bg-[#121212] text-white">Status: Confirmed</option>
                <option value="FIXED" className="bg-[#121212] text-white">Status: Fixed</option>
                <option value="CLOSED" className="bg-[#121212] text-white">Status: Closed</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Filter Chips (Google Stitch Horizontal Vector Bar) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {vectorFilters.map((vector) => {
            const isSelected = selectedVector === vector.id;
            return (
              <button
                key={vector.id}
                onClick={() => setSelectedVector(vector.id)}
                className={`px-3.5 py-1.5 rounded-full text-[11px] font-mono tracking-wider uppercase transition-all whitespace-nowrap cursor-pointer min-h-[36px] flex items-center justify-center focus-visible:ring-2 focus-visible:ring-white/20 active:scale-95 ${
                  isSelected
                    ? "bg-white text-black font-semibold shadow-sm"
                    : "bg-surface-container-lowest hover:bg-surface-container text-outline hover:text-white border border-white/[0.06]"
                }`}
              >
                {vector.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Disclosures Stack */}
      <section className="flex flex-col gap-2.5">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-outline">
            <div className="w-6 h-6 rounded-full border-2 border-white/20 border-t-white animate-spin" />
            <span className="font-mono text-xs">Querying secure node telemetry...</span>
          </div>
        ) : findings.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-center border border-dashed border-white/10 rounded-2xl bg-surface-container-lowest p-8">
            <ShieldAlert className="w-10 h-10 text-outline/50 mb-1" />
            <h4 className="text-sm font-medium text-white">No Disclosures Found</h4>
            <p className="text-xs text-outline max-w-sm">
              No reported vulnerabilities match your current search criteria or vector filters.
            </p>
            <Link
              to="/findings/new"
              className="mt-3 px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-mono transition-all"
            >
              + Report First Finding
            </Link>
          </div>
        ) : (
          findings.map((f) => <FindingRow key={f.id} finding={f} />)
        )}
      </section>
    </div>
  );
};
