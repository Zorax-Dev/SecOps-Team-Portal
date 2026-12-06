import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/features/auth/AuthContext";
import { Clock, Edit2, Plus, Trash2, ExternalLink, Link as LinkIcon } from "lucide-react";

interface ProfileLink {
  title: string;
  url: string;
}

export const ProfilePage: React.FC = () => {
  const { username } = useParams<{ username: string }>();
  const { user: currentUser } = useAuth();

  const [profileData, setProfileData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editDisplayName, setEditDisplayName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editTimezone, setEditTimezone] = useState("");
  const [editLinks, setEditLinks] = useState<ProfileLink[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const isMe = currentUser?.username === username;

  const fetchProfile = async () => {
    setIsLoading(true);
    try {
      const data = await apiRequest(`/api/users/${username}`);
      setProfileData(data.user);
      setEditDisplayName(data.user.profile?.displayName || "");
      setEditBio(data.user.profile?.bio || "");
      setEditTimezone(data.user.profile?.timezone || "UTC");

      let linksArray: ProfileLink[] = [];
      if (data.user.profile?.links) {
        try {
          const parsed =
            typeof data.user.profile.links === "string"
              ? JSON.parse(data.user.profile.links)
              : data.user.profile.links;
          if (Array.isArray(parsed)) {
            linksArray = parsed.map((l: any) => ({
              title: String(l.title || ""),
              url: String(l.url || ""),
            }));
          }
        } catch (e) {
          console.warn("Could not parse profile links:", e);
        }
      }
      setEditLinks(linksArray);
    } catch (err) {
      console.error("Failed to fetch profile:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [username]);

  const handleAddLink = () => {
    if (editLinks.length >= 5) return;
    setEditLinks((prev) => [...prev, { title: "", url: "" }]);
  };

  const handleUpdateLink = (index: number, field: "title" | "url", value: string) => {
    setEditLinks((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const handleRemoveLink = (index: number) => {
    setEditLinks((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveProfile = async () => {
    setIsSaving(true);
    try {
      // Sanitize and ensure HTTPS (AGENTS.md §7)
      const sanitizedLinks = editLinks
        .map((l) => {
          const title = l.title.trim();
          let url = l.url.trim();
          if (!title || !url) return null;
          if (!/^https?:\/\//i.test(url)) {
            url = `https://${url}`;
          } else if (url.startsWith("http://")) {
            url = `https://${url.slice(7)}`;
          }
          return {
            title: title.slice(0, 50),
            url,
          };
        })
        .filter((l): l is ProfileLink => l !== null)
        .slice(0, 5);

      await apiRequest("/api/users/me", {
        method: "PATCH",
        body: JSON.stringify({
          displayName: editDisplayName,
          bio: editBio,
          timezone: editTimezone,
          links: sanitizedLinks,
        }),
      });
      setIsEditing(false);
      await fetchProfile();
    } catch (err: any) {
      alert(err.message || "Failed to update profile");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3 text-outline">
        <div className="w-6 h-6 rounded-full border-2 border-white/20 border-t-white animate-spin" />
        <span className="font-mono text-xs">Querying Member Dossier...</span>
      </div>
    );
  }

  if (!profileData) {
    return (
      <div className="py-20 text-center text-xs text-outline">
        Member profile not found.
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-8 pb-20">
      {/* Profile Header Accent Card (Glass permitted on profile card accent per §4) */}
      <div className="p-6 md:p-8 rounded-2xl glass-chrome border border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          {profileData.avatar ? (
            <img
              src={profileData.avatar}
              alt={profileData.username}
              className="w-16 h-16 rounded-2xl object-cover border border-white/20 shadow-xl"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center font-mono text-xl text-white border border-white/20 shadow-xl">
              {profileData.username.charAt(0).toUpperCase()}
            </div>
          )}

          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight">
                {profileData.profile?.displayName || profileData.username}
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-white text-black font-mono text-[10px] font-semibold">
                {profileData.role}
              </span>
            </div>

            <div className="text-xs font-mono text-outline">
              @{profileData.username}
            </div>

            <div className="flex items-center gap-3 text-xs text-outline font-mono mt-0.5">
              <span>Joined {new Date(profileData.createdAt).toLocaleDateString()}</span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {profileData.profile?.timezone || "UTC"}
              </span>
            </div>
          </div>
        </div>

        {isMe && !isEditing && (
          <button
            onClick={() => setIsEditing(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/[0.08] hover:bg-white/[0.15] border border-white/10 text-xs text-white transition-all self-start sm:self-auto cursor-pointer min-h-[44px]"
          >
            <Edit2 className="w-3.5 h-3.5" />
            <span>Edit Profile</span>
          </button>
        )}
      </div>

      {/* Edit Form or Bio Showcase */}
      {isEditing ? (
        <div className="p-6 rounded-2xl bg-surface-container-low border border-white/[0.08] flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Edit Dossier Information</h3>
            <button
              onClick={() => setIsEditing(false)}
              className="text-xs text-outline hover:text-white"
            >
              Cancel
            </button>
          </div>

          <div>
            <label className="block text-xs font-mono text-outline mb-1 uppercase tracking-wider">
              Display Name
            </label>
            <input
              type="text"
              value={editDisplayName}
              onChange={(e) => setEditDisplayName(e.target.value)}
              placeholder="e.g. SAVAGE or your preferred alias"
              maxLength={50}
              className="w-full bg-surface-container-lowest border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-white/30"
            />
          </div>

          <div>
            <label className="block text-xs font-mono text-outline mb-1 uppercase tracking-wider">
              Bio / Research Focus
            </label>
            <textarea
              rows={3}
              value={editBio}
              onChange={(e) => setEditBio(e.target.value)}
              placeholder="Describe your research specialization..."
              className="w-full bg-surface-container-lowest border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-white/30"
            />
          </div>

          <div>
            <label className="block text-xs font-mono text-outline mb-1 uppercase tracking-wider">
              Timezone
            </label>
            <input
              type="text"
              value={editTimezone}
              onChange={(e) => setEditTimezone(e.target.value)}
              placeholder="e.g. Europe/London or America/New_York"
              className="w-full bg-surface-container-lowest border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-white/30"
            />
          </div>

          {/* Affiliated Links Manager */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-mono text-outline uppercase tracking-wider">
                Affiliated Links ({editLinks.length}/5)
              </label>
              {editLinks.length < 5 && (
                <button
                  type="button"
                  onClick={handleAddLink}
                  className="flex items-center gap-1 text-xs text-white hover:text-white/80 font-mono transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Link</span>
                </button>
              )}
            </div>

            {editLinks.length === 0 ? (
              <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-white/[0.05] text-center text-xs text-outline font-mono">
                No links configured. Click "+ Add Link" to connect your repositories, handles, or portfolio.
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {editLinks.map((link, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2.5 rounded-xl bg-surface-container-lowest border border-white/10"
                  >
                    <input
                      type="text"
                      value={link.title}
                      onChange={(e) => handleUpdateLink(idx, "title", e.target.value)}
                      placeholder="Title (e.g. GitHub, Myself)"
                      maxLength={50}
                      className="w-full sm:w-1/3 bg-surface-container-low border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-white/30"
                    />
                    <input
                      type="text"
                      value={link.url}
                      onChange={(e) => handleUpdateLink(idx, "url", e.target.value)}
                      placeholder="https://..."
                      className="flex-1 bg-surface-container-low border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-white/30 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveLink(idx)}
                      className="p-1.5 text-outline hover:text-red-400 rounded-lg transition-colors self-end sm:self-center cursor-pointer"
                      title="Remove link"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={handleSaveProfile}
              disabled={isSaving}
              className="px-5 py-2 rounded-full bg-white text-black text-xs font-semibold hover:bg-white/90 active:scale-95 transition-all cursor-pointer min-h-[44px] flex items-center"
            >
              {isSaving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="p-6 rounded-2xl bg-surface-container-low border border-white/[0.08] flex flex-col gap-2">
            <span className="text-[11px] font-mono text-outline uppercase tracking-wider">
              Research Statement & Bio
            </span>
            <p className="text-xs text-on-surface leading-relaxed">
              {profileData.profile?.bio || "No public bio provided."}
            </p>
          </div>

          {/* Affiliated Links Showcase */}
          {(() => {
            let linksList: { title: string; url: string }[] = [];
            if (profileData.profile?.links) {
              try {
                const parsed =
                  typeof profileData.profile.links === "string"
                    ? JSON.parse(profileData.profile.links)
                    : profileData.profile.links;
                if (Array.isArray(parsed)) linksList = parsed;
              } catch {}
            }
            if (linksList.length === 0) return null;

            return (
              <div className="p-6 rounded-2xl bg-surface-container-low border border-white/[0.08] flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <LinkIcon className="w-3.5 h-3.5 text-outline" />
                  <span className="text-[11px] font-mono text-outline uppercase tracking-wider">
                    Affiliated Links & Profiles
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {linksList.map((link, idx) => (
                    <a
                      key={idx}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container hover:bg-surface-container-high border border-white/[0.08] hover:border-white/20 text-xs font-mono text-white transition-all group"
                    >
                      <span className="text-outline group-hover:text-white transition-colors">
                        {link.title}:
                      </span>
                      <span className="text-white underline decoration-white/30 underline-offset-2">
                        {link.url.replace(/^https?:\/\//i, "")}
                      </span>
                      <ExternalLink className="w-3 h-3 text-outline group-hover:text-white shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <div className="bg-surface-container-low border border-white/[0.08] p-4 rounded-xl">
          <span className="text-[10px] font-mono text-outline uppercase tracking-wider">
            Findings Submitted
          </span>
          <div className="text-2xl font-bold text-white mt-1">
            {profileData.stats?.submitted || 0}
          </div>
        </div>

        <div className="bg-surface-container-low border border-white/[0.08] p-4 rounded-xl">
          <span className="text-[10px] font-mono text-outline uppercase tracking-wider">
            Confirmed Exploit Vectors
          </span>
          <div className="text-2xl font-bold text-white mt-1">
            {profileData.stats?.confirmed || 0}
          </div>
        </div>

        <div className="bg-surface-container-low border border-white/[0.08] p-4 rounded-xl col-span-2 sm:col-span-1">
          <span className="text-[10px] font-mono text-outline uppercase tracking-wider">
            Authorization Level
          </span>
          <div className="text-sm font-mono text-white mt-2 uppercase font-semibold">
            {profileData.role === "OWNER" ? "Sovereign Owner" : "Active Member"}
          </div>
        </div>
      </div>

      {/* Recent Disclosures Section (own + TEAM only per §3) */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">
            Accessible Disclosures by @{profileData.username}
          </h3>
          <span className="text-[11px] font-mono text-outline">
            {profileData.recentFindings?.length || 0} disclosures
          </span>
        </div>

        <div className="flex flex-col gap-2">
          {profileData.recentFindings && profileData.recentFindings.length > 0 ? (
            profileData.recentFindings.map((f: any) => (
              <Link
                key={f.id}
                to={`/findings/${f.ref}`}
                className="p-3.5 rounded-xl bg-surface-container-low hover:bg-surface-container border border-white/[0.06] flex items-center justify-between text-xs transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-outline">{f.ref}</span>
                  <span className="font-medium text-white truncate max-w-sm">{f.title}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-white/10 text-white font-mono text-[10px]">
                    {f.severity || f.suggestedSeverity}
                  </span>
                  <span className="text-[10px] font-mono uppercase text-outline">
                    {f.status}
                  </span>
                </div>
              </Link>
            ))
          ) : (
            <div className="p-6 rounded-xl bg-surface-container-lowest border border-white/[0.05] text-center text-xs text-outline font-mono">
              No public or team disclosures available for this member.
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
