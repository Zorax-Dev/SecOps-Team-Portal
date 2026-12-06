import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "@/lib/api";
import {
  ShieldCheck,
  AlertTriangle,
  Upload,
  X,
  Lock,
  Users,
  Tag,
  Trash2,
  Check,
} from "lucide-react";

const DRAFT_KEY = "atelier_finding_draft";

interface UploadedAttachment {
  id: string;
  storedKey: string;
  url: string;
  fileName: string;
  fileSize?: number;
  altText?: string;
}

const COMMON_TAGS = [
  "postgres",
  "mysql",
  "redis",
  "unauth",
  "rce",
  "idor",
  "auth-bypass",
  "data-exposure",
  "misconfig",
  "graphql",
  "sqli",
];

export const SubmitFindingPage: React.FC = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          title: parsed.title || "",
          target: parsed.target || "",
          targetType: parsed.targetType || "DATABASE",
          affectedAsset: parsed.affectedAsset || "",
          vulnType: parsed.vulnType || "EXPOSED_DATABASE",
          suggestedSeverity: parsed.suggestedSeverity || "HIGH",
          visibility: parsed.visibility === "TEAM" ? "TEAM" : "PRIVATE",
          summary: parsed.summary || "",
          stepsToReproduce: parsed.stepsToReproduce || "",
          impact: parsed.impact || "",
          suggestedFix: parsed.suggestedFix || "",
          tags: Array.isArray(parsed.tags) ? parsed.tags : [],
          authorizedConsent: Boolean(parsed.authorizedConsent),
        };
      }
    } catch {}
    return {
      title: "",
      target: "",
      targetType: "DATABASE",
      affectedAsset: "",
      vulnType: "EXPOSED_DATABASE",
      suggestedSeverity: "HIGH",
      visibility: "PRIVATE",
      summary: "",
      stepsToReproduce: "",
      impact: "",
      suggestedFix: "",
      tags: [] as string[],
      authorizedConsent: false,
    };
  });

  const [attachments, setAttachments] = useState<UploadedAttachment[]>(() => {
    try {
      const saved = localStorage.getItem(`${DRAFT_KEY}_attachments`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });

  const [tagInput, setTagInput] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [draftSaved, setDraftSaved] = useState(false);

  // Autosave draft locally
  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(formData));
      localStorage.setItem(`${DRAFT_KEY}_attachments`, JSON.stringify(attachments));
      setDraftSaved(true);
      const timer = setTimeout(() => setDraftSaved(false), 2000);
      return () => clearTimeout(timer);
    } catch {}
  }, [formData, attachments]);

  // Global clipboard paste listener for screenshot capture (AGENTS.md §3)
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (e.clipboardData && e.clipboardData.files.length > 0) {
        const imageFiles = Array.from(e.clipboardData.files).filter((f) =>
          f.type.startsWith("image/")
        );
        if (imageFiles.length > 0) {
          e.preventDefault();
          uploadFiles(imageFiles);
        }
      }
    };

    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [attachments]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    const val = type === "checkbox" ? (e.target as HTMLInputElement).checked : value;
    setFormData((prev) => ({ ...prev, [name]: val }));
  };

  const uploadFiles = async (files: File[] | FileList) => {
    const fileList = Array.from(files);
    if (fileList.length === 0) return;

    if (attachments.length + fileList.length > 6) {
      setErrorMsg("Maximum 6 screenshots allowed per vulnerability disclosure.");
      return;
    }

    const invalidType = fileList.find(
      (f) => !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(f.type)
    );
    if (invalidType) {
      setErrorMsg(
        `File "${invalidType.name}" is not supported. Only JPEG, PNG, WEBP, and GIF images are allowed. SVGs are rejected.`
      );
      return;
    }

    const oversized = fileList.find((f) => f.size > 5 * 1024 * 1024);
    if (oversized) {
      setErrorMsg(
        `File "${oversized.name}" exceeds the 5 MB maximum file size limit. Please compress or crop the screenshot.`
      );
      return;
    }

    setIsUploading(true);
    setErrorMsg(null);

    for (const file of fileList) {
      const form = new FormData();
      form.append("file", file);

      try {
        const res = await apiRequest<UploadedAttachment>("/api/findings/upload", {
          method: "POST",
          body: form,
        });
        setAttachments((prev) => [
          ...prev,
          {
            ...res,
            fileSize: file.size,
            altText: "",
          },
        ]);
      } catch (err: any) {
        setErrorMsg(err.message || "Failed to upload evidence screenshot");
        break;
      }
    }
    setIsUploading(false);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      uploadFiles(e.target.files);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      uploadFiles(e.dataTransfer.files);
    }
  };

  const removeAttachment = (storedKey: string) => {
    setAttachments((prev) => prev.filter((a) => a.storedKey !== storedKey));
  };

  const updateAttachmentAlt = (storedKey: string, altText: string) => {
    setAttachments((prev) =>
      prev.map((a) => (a.storedKey === storedKey ? { ...a, altText } : a))
    );
  };

  const addTag = (tagToAdd: string) => {
    const clean = tagToAdd.trim().toLowerCase().replace(/^#/, "");
    if (!clean) return;
    if (formData.tags.includes(clean)) return;
    if (formData.tags.length >= 10) {
      setErrorMsg("Maximum 10 tags allowed per finding.");
      return;
    }
    setFormData((prev) => ({ ...prev, tags: [...prev.tags, clean] }));
    setTagInput("");
  };

  const removeTag = (tagToRemove: string) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((t: string) => t !== tagToRemove),
    }));
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTag(tagInput);
    }
  };

  const handleClearDraft = () => {
    if (window.confirm("Discard draft? All unsaved inputs and uploaded screenshots will be reset.")) {
      localStorage.removeItem(DRAFT_KEY);
      localStorage.removeItem(`${DRAFT_KEY}_attachments`);
      setFormData({
        title: "",
        target: "",
        targetType: "DATABASE",
        affectedAsset: "",
        vulnType: "EXPOSED_DATABASE",
        suggestedSeverity: "HIGH",
        visibility: "PRIVATE",
        summary: "",
        stepsToReproduce: "",
        impact: "",
        suggestedFix: "",
        tags: [],
        authorizedConsent: false,
      });
      setAttachments([]);
      setErrorMsg(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.authorizedConsent) {
      setErrorMsg("You must confirm you only tested authorized systems before submitting.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await apiRequest<{ ok: boolean; finding: { ref: string } }>("/api/findings", {
        method: "POST",
        body: JSON.stringify({
          ...formData,
          visibility: formData.visibility,
          tags: formData.tags,
          attachmentKeys: attachments.map((a) => a.storedKey),
          attachments: attachments.map((a) => ({
            storedKey: a.storedKey,
            altText: a.altText || "",
          })),
        }),
      });

      // Clear draft on successful submission
      localStorage.removeItem(DRAFT_KEY);
      localStorage.removeItem(`${DRAFT_KEY}_attachments`);
      navigate(`/findings/${res.finding.ref}`);
    } catch (err: any) {
      setErrorMsg(err.message || "Disclosure submission failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto pb-24">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-white/[0.08] mb-6 gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Lock className="w-3.5 h-3.5 text-white" />
            <span className="font-mono text-xs uppercase tracking-wider text-outline">
              Encrypted Vulnerability Ingress
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-semibold text-white tracking-tight">
            Create Security Disclosure
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {draftSaved && (
            <span className="text-[11px] font-mono text-outline flex items-center gap-1.5 bg-white/[0.04] px-2.5 py-1 rounded-full border border-white/[0.06]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Draft autosaved
            </span>
          )}
          <button
            type="button"
            onClick={handleClearDraft}
            title="Discard current draft"
            className="text-[11px] font-mono text-outline hover:text-red-400 transition-colors flex items-center gap-1 px-2 py-1 rounded"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>
      </div>

      {/* Secret & PII Warning Notice (AGENTS.md §3 & §7) */}
      <div className="p-4 rounded-xl bg-surface-container-low border border-white/10 flex items-start gap-3 mb-8">
        <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs text-outline leading-relaxed">
          <strong className="text-white block mb-0.5">Mandatory Redaction Protocol:</strong>
          Never paste real passwords, cloud access keys, database dumps with personal data, or private tokens. All technical reproduction steps and impact analysis are encrypted at rest with AES-256-GCM.
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs mb-6 flex items-start gap-2.5 animate-fade-in">
          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong className="font-semibold block text-red-200 mb-0.5">Submission Error</strong>
            {errorMsg}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        {/* 01. Disclosure Scope & Visibility (PRIVATE vs TEAM) */}
        <div className="p-5 md:p-6 rounded-2xl bg-surface-container-low border border-white/[0.08] flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <span>01. Disclosure Scope & Access Visibility</span>
            </h2>
            <span className="text-[10px] font-mono uppercase tracking-wider text-outline">
              Access Control
            </span>
          </div>

          <p className="text-xs text-outline leading-relaxed">
            Configure who in the guild can inspect this finding, reproduction steps, and technical evidence.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-1">
            {/* Private Disclosure Card */}
            <div
              onClick={() => setFormData((prev) => ({ ...prev, visibility: "PRIVATE" }))}
              className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                formData.visibility === "PRIVATE"
                  ? "bg-white/[0.04] border-white/40 shadow-lg shadow-black/40 ring-1 ring-white/20"
                  : "bg-surface-container-lowest border-white/[0.08] hover:border-white/20 opacity-80 hover:opacity-100"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      formData.visibility === "PRIVATE"
                        ? "bg-white text-black"
                        : "bg-white/10 text-white"
                    }`}
                  >
                    <Lock className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-white">Private Disclosure</h3>
                    <span className="text-[10px] font-mono text-outline">
                      Reporter & Sovereign Owner only
                    </span>
                  </div>
                </div>
                <div
                  className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                    formData.visibility === "PRIVATE"
                      ? "border-white bg-white text-black"
                      : "border-white/20 bg-transparent"
                  }`}
                >
                  {formData.visibility === "PRIVATE" && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </div>
              </div>

              <p className="text-[11px] text-outline leading-relaxed">
                Strict 404 for all other guild members. Recommended for sensitive 0-days, unpatched databases, and critical vulnerabilities under triage.
              </p>

              <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-[10px] font-mono text-outline">
                <span>Visibility Level</span>
                <span className="text-white font-medium">CONFIDENTIAL</span>
              </div>
            </div>

            {/* Team Disclosure Card */}
            <div
              onClick={() => setFormData((prev) => ({ ...prev, visibility: "TEAM" }))}
              className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                formData.visibility === "TEAM"
                  ? "bg-emerald-500/[0.04] border-emerald-500/40 shadow-lg shadow-black/40 ring-1 ring-emerald-500/20"
                  : "bg-surface-container-lowest border-white/[0.08] hover:border-white/20 opacity-80 hover:opacity-100"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      formData.visibility === "TEAM"
                        ? "bg-emerald-400 text-black"
                        : "bg-white/10 text-white"
                    }`}
                  >
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-white">Team Disclosure</h3>
                    <span className="text-[10px] font-mono text-outline">
                      All Active Guild Members
                    </span>
                  </div>
                </div>
                <div
                  className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                    formData.visibility === "TEAM"
                      ? "border-emerald-400 bg-emerald-400 text-black"
                      : "border-white/20 bg-transparent"
                  }`}
                >
                  {formData.visibility === "TEAM" && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </div>
              </div>

              <p className="text-[11px] text-outline leading-relaxed">
                Published to the team findings feed. Enables peer verification, threat intelligence collaboration, and shared remediation notes.
              </p>

              <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-[10px] font-mono text-outline">
                <span>Visibility Level</span>
                <span className="text-emerald-400 font-medium">TEAM BROADCAST</span>
              </div>
            </div>
          </div>
        </div>

        {/* 02. Target System & Classification */}
        <div className="p-5 md:p-6 rounded-2xl bg-surface-container-low border border-white/[0.08] flex flex-col gap-5">
          <h2 className="text-sm font-semibold text-white">02. Vector Classification & Target</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono text-outline mb-1.5 uppercase tracking-wider">
                Target System / Host *
              </label>
              <input
                type="text"
                name="target"
                required
                value={formData.target}
                onChange={handleChange}
                placeholder="e.g. db-aurora-replica-04.partner-infra.net"
                className="w-full bg-surface-container-lowest border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-outline focus:outline-none focus:border-white/30"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-outline mb-1.5 uppercase tracking-wider">
                Target Architecture Class *
              </label>
              <select
                name="targetType"
                value={formData.targetType}
                onChange={handleChange}
                className="w-full bg-surface-container-lowest border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-white/30 cursor-pointer"
              >
                <option value="DATABASE">DATABASE (SQL, NoSQL, Cache)</option>
                <option value="WEB_APP">WEB_APP (Client, SaaS)</option>
                <option value="API">API (REST, GraphQL, gRPC)</option>
                <option value="SERVER">SERVER (Node, Container, OS)</option>
                <option value="OTHER">OTHER Infrastructure</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono text-outline mb-1.5 uppercase tracking-wider">
                Vulnerability Class *
              </label>
              <select
                name="vulnType"
                value={formData.vulnType}
                onChange={handleChange}
                className="w-full bg-surface-container-lowest border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-white/30 cursor-pointer"
              >
                <option value="EXPOSED_DATABASE">EXPOSED_DATABASE</option>
                <option value="SQL_INJECTION">SQL_INJECTION</option>
                <option value="AUTH_BYPASS">AUTH_BYPASS</option>
                <option value="IDOR">IDOR</option>
                <option value="DATA_EXPOSURE">DATA_EXPOSURE</option>
                <option value="MISCONFIGURATION">MISCONFIGURATION</option>
                <option value="XSS">XSS</option>
                <option value="LOGIC_BUG">LOGIC_BUG</option>
                <option value="OTHER">OTHER</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono text-outline mb-1.5 uppercase tracking-wider">
                Suggested Severity *
              </label>
              <select
                name="suggestedSeverity"
                value={formData.suggestedSeverity}
                onChange={handleChange}
                className="w-full bg-surface-container-lowest border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-white/30 cursor-pointer"
              >
                <option value="CRITICAL">CRITICAL (Remote, high data blast radius)</option>
                <option value="HIGH">HIGH (Severe defect, auth bypass)</option>
                <option value="MEDIUM">MEDIUM (Information leak, misconfig)</option>
                <option value="LOW">LOW (Informational anomaly)</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-mono text-outline mb-1.5 uppercase tracking-wider">
                Affected Asset / Port / Ingress *
              </label>
              <input
                type="text"
                name="affectedAsset"
                required
                value={formData.affectedAsset}
                onChange={handleChange}
                placeholder="e.g. TCP Port 5432 / walsender native protocol endpoint"
                className="w-full bg-surface-container-lowest border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-outline focus:outline-none focus:border-white/30"
              />
            </div>
          </div>
        </div>

        {/* 03. Vulnerability Narrative & PoC Details */}
        <div className="p-5 md:p-6 rounded-2xl bg-surface-container-low border border-white/[0.08] flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">
              03. Vulnerability Abstract & Proof-of-Concept
            </h2>
            <span className="text-[10px] font-mono text-outline flex items-center gap-1">
              <Lock className="w-3 h-3 text-emerald-400" />
              AES-256-GCM Encrypted
            </span>
          </div>

          <div>
            <label className="block text-xs font-mono text-outline mb-1.5 uppercase tracking-wider">
              Vulnerability Title *
            </label>
            <input
              type="text"
              name="title"
              required
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g. Unauthenticated read replica streaming in PostgreSQL cluster"
              className="w-full bg-surface-container-lowest border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-outline focus:outline-none focus:border-white/30"
            />
          </div>

          <div>
            <label className="block text-xs font-mono text-outline mb-1.5 uppercase tracking-wider">
              Technical Abstract / Summary *
            </label>
            <textarea
              name="summary"
              required
              rows={3}
              value={formData.summary}
              onChange={handleChange}
              placeholder="Provide a concise technical overview of the vulnerability and attack vector..."
              className="w-full bg-surface-container-lowest border border-white/10 rounded-xl p-3 text-xs text-white placeholder-outline focus:outline-none focus:border-white/30 leading-relaxed"
            />
          </div>

          <div>
            <label className="block text-xs font-mono text-outline mb-1.5 uppercase tracking-wider flex items-center justify-between">
              <span>Steps to Reproduce / Reproduction Script *</span>
              <span className="text-emerald-400 text-[10px] lowercase">encrypted field</span>
            </label>
            <textarea
              name="stepsToReproduce"
              required
              rows={6}
              value={formData.stepsToReproduce}
              onChange={handleChange}
              placeholder="1. Detailed reproduction steps or sanitized script..."
              className="w-full bg-surface-container-lowest border border-white/10 rounded-xl p-3 font-mono text-xs text-white placeholder-outline focus:outline-none focus:border-white/30 leading-relaxed"
            />
          </div>

          <div>
            <label className="block text-xs font-mono text-outline mb-1.5 uppercase tracking-wider flex items-center justify-between">
              <span>Impact & Exploit Radius *</span>
              <span className="text-emerald-400 text-[10px] lowercase">encrypted field</span>
            </label>
            <textarea
              name="impact"
              required
              rows={3}
              value={formData.impact}
              onChange={handleChange}
              placeholder="Describe the exposed data radius and operational consequence..."
              className="w-full bg-surface-container-lowest border border-white/10 rounded-xl p-3 text-xs text-white placeholder-outline focus:outline-none focus:border-white/30 leading-relaxed"
            />
          </div>

          <div>
            <label className="block text-xs font-mono text-outline mb-1.5 uppercase tracking-wider flex items-center justify-between">
              <span>Suggested Remediation / Fix (Optional)</span>
              <span className="text-emerald-400 text-[10px] lowercase">encrypted field</span>
            </label>
            <textarea
              name="suggestedFix"
              rows={3}
              value={formData.suggestedFix}
              onChange={handleChange}
              placeholder="Recommendations for remediation..."
              className="w-full bg-surface-container-lowest border border-white/10 rounded-xl p-3 text-xs text-white placeholder-outline focus:outline-none focus:border-white/30 leading-relaxed"
            />
          </div>

          {/* Tags management */}
          <div>
            <label className="block text-xs font-mono text-outline mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-outline" />
              <span>Categorization Tags (Optional, max 10)</span>
            </label>
            <div className="flex gap-2 mb-2.5">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
                placeholder="Type a tag and press Enter or comma..."
                className="flex-1 bg-surface-container-lowest border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder-outline focus:outline-none focus:border-white/30"
              />
              <button
                type="button"
                onClick={() => addTag(tagInput)}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-mono text-white transition-colors"
              >
                Add
              </button>
            </div>

            {formData.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-3">
                {formData.tags.map((t: string) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/10 text-xs font-mono text-white"
                  >
                    #{t}
                    <button
                      type="button"
                      onClick={() => removeTag(t)}
                      className="hover:text-red-400 ml-0.5 text-outline"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Quick suggested tags */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-outline">
              <span className="text-[10px] uppercase tracking-wider text-outline/60">Quick tags:</span>
              {COMMON_TAGS.filter((t) => !formData.tags.includes(t))
                .slice(0, 6)
                .map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => addTag(t)}
                    className="px-2 py-0.5 rounded bg-surface-container-lowest hover:bg-white/10 text-outline hover:text-white border border-white/[0.04] transition-colors"
                  >
                    +{t}
                  </button>
                ))}
            </div>
          </div>
        </div>

        {/* 04. Evidence & Sanitized Screenshots (Max 6) */}
        <div className="p-5 md:p-6 rounded-2xl bg-surface-container-low border border-white/[0.08] flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-white">
                04. Evidence & Sanitized Screenshots
              </h2>
              <span className="text-[10px] font-mono text-outline">
                (Paste from clipboard or drag & drop)
              </span>
            </div>
            <span
              className={`font-mono text-xs ${
                attachments.length >= 6 ? "text-amber-400" : "text-outline"
              }`}
            >
              {attachments.length}/6 uploaded
            </span>
          </div>

          {/* Drag & Drop Target Area */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsDragging(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsDragging(false);
            }}
            onDrop={handleDrop}
            className={`border border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center transition-all ${
              isDragging
                ? "border-white bg-white/[0.08] scale-[1.01]"
                : "border-white/20 bg-surface-container-lowest hover:border-white/40"
            }`}
          >
            <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center mb-3">
              <Upload className="w-5 h-5 text-white" />
            </div>

            <div className="text-xs text-white font-medium mb-1">
              {isUploading
                ? "Sanitizing, stripping EXIF, and converting to WebP..."
                : isDragging
                ? "Release files here to upload"
                : "Drag & drop screenshots or press Ctrl+V to paste"}
            </div>

            <p className="text-[11px] text-outline mb-4 max-w-md leading-relaxed">
              Supports JPEG, PNG, WEBP, and GIF up to 5 MB each. EXIF metadata is stripped automatically on ingest. SVGs are rejected for security.
            </p>

            <label className="px-5 py-2 rounded-full bg-white text-black hover:bg-white/90 active:scale-95 text-xs font-semibold cursor-pointer transition-all shadow-md">
              <span>Select Files from Disk</span>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleFileInputChange}
                disabled={isUploading || attachments.length >= 6}
                className="hidden"
              />
            </label>
          </div>

          {/* Uploaded Evidence Grid with Alt Text */}
          {attachments.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mt-2">
              {attachments.map((att, idx) => (
                <div
                  key={att.storedKey}
                  className="rounded-xl overflow-hidden border border-white/10 bg-surface-container-lowest flex flex-col shadow-sm group"
                >
                  <div className="relative aspect-video bg-black flex items-center justify-center overflow-hidden">
                    <img
                      src={att.url}
                      alt={att.altText || att.fileName}
                      className="w-full h-full object-cover"
                    />

                    <button
                      type="button"
                      onClick={() => removeAttachment(att.storedKey)}
                      title="Delete screenshot"
                      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/80 hover:bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all shadow"
                    >
                      <X className="w-4 h-4" />
                    </button>

                    <div className="absolute bottom-2 left-2 bg-black/80 backdrop-blur-sm px-2 py-0.5 rounded text-[10px] font-mono text-outline">
                      Screenshot #{idx + 1}
                    </div>
                  </div>

                  <div className="p-3 flex flex-col gap-2">
                    <div className="flex items-center justify-between text-[11px] font-mono text-outline">
                      <span className="truncate max-w-[150px] text-white/90">
                        {att.fileName}
                      </span>
                      {att.fileSize && (
                        <span>{Math.round(att.fileSize / 1024)} KB</span>
                      )}
                    </div>

                    <input
                      type="text"
                      value={att.altText || ""}
                      onChange={(e) => updateAttachmentAlt(att.storedKey, e.target.value)}
                      placeholder="Add caption / alt description..."
                      className="w-full bg-surface-container-low border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-[11px] text-white placeholder-outline focus:outline-none focus:border-white/30"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 05. Authorization Consent & Submission */}
        <div className="p-5 md:p-6 rounded-2xl bg-surface-container-low border border-white/[0.08] flex flex-col gap-5">
          <label className="flex items-start gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              name="authorizedConsent"
              required
              checked={formData.authorizedConsent}
              onChange={handleChange}
              className="mt-0.5 rounded border-white/20 bg-surface-container-lowest text-white focus:ring-0 cursor-pointer w-4 h-4"
            />
            <span className="text-xs text-secondary leading-relaxed">
              <strong className="text-white">Required Disclosure Certification:</strong> I certify that I only tested external third-party systems that I am legally authorized to audit, and that all submitted evidence contains zero live client secrets or personal data dumps.
            </span>
          </label>

          <div className="flex items-center justify-between pt-4 border-t border-white/[0.08]">
            <div className="text-[11px] font-mono text-outline">
              Target visibility:{" "}
              <span
                className={`font-semibold ${
                  formData.visibility === "TEAM" ? "text-emerald-400" : "text-white"
                }`}
              >
                {formData.visibility === "TEAM" ? "TEAM BROADCAST" : "PRIVATE (RESTRICTED)"}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate("/findings")}
                className="px-5 py-2.5 rounded-full text-xs font-mono text-outline hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !formData.authorizedConsent || isUploading}
                className="px-7 py-2.5 rounded-full bg-white text-black font-semibold text-xs hover:bg-white/90 active:scale-95 disabled:opacity-50 disabled:pointer-events-none transition-all shadow-md flex items-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-black/30 border-t-black animate-spin" />
                    <span>Encrypting & Submitting...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Submit Vulnerability Disclosure</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
