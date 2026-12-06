import React, { useState, useEffect, useRef } from "react";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/features/auth/AuthContext";
import { io, Socket } from "socket.io-client";
import {
  Hash,
  Plus,
  Terminal,
  Trash2,
  ArrowUp,
  Paperclip,
  Code,
} from "lucide-react";
import { UserProfilePopout, type UserPopoutData } from "./UserProfilePopout";

export const ChatPage: React.FC = () => {
  const { user } = useAuth();
  const [channels, setChannels] = useState<any[]>([]);
  const [activeChannel, setActiveChannel] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [inputText, setInputText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [onlineMembers, setOnlineMembers] = useState<any[]>([]);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [newChannelModal, setNewChannelModal] = useState(false);
  const [newChannelName, setNewChannelName] = useState("");
  const [newChannelTopic, setNewChannelTopic] = useState("");
  const [selectedUserPopout, setSelectedUserPopout] = useState<UserPopoutData | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isOwner = user?.isOwner || user?.role === "OWNER";

  const handleOpenUserProfile = (userData: UserPopoutData) => {
    setSelectedUserPopout(userData);
  };

  const handleMentionUser = (targetUsername: string) => {
    setInputText((prev) => (prev ? `${prev} @${targetUsername} ` : `@${targetUsername} `));
  };

  // 1. Fetch channel list
  const fetchChannels = async () => {
    try {
      const res = await apiRequest("/api/chat/channels");
      setChannels(res.channels || []);
      if (!activeChannel && res.channels && res.channels.length > 0) {
        setActiveChannel(res.channels[0]);
      }
    } catch (err) {
      console.error("Channels fetch error:", err);
    }
  };

  useEffect(() => {
    fetchChannels();
  }, []);

  // 2. Fetch active channel messages
  const fetchMessages = async (slug: string) => {
    try {
      const res = await apiRequest(`/api/chat/channels/${slug}/messages`);
      setMessages(res.messages || []);
      scrollToBottom();
    } catch (err) {
      console.error("Messages fetch error:", err);
    }
  };

  useEffect(() => {
    if (!activeChannel) return;
    fetchMessages(activeChannel.slug);

    if (socketRef.current) {
      socketRef.current.emit("channel:join", activeChannel.slug);
    }

    return () => {
      if (socketRef.current && activeChannel) {
        socketRef.current.emit("channel:leave", activeChannel.slug);
      }
    };
  }, [activeChannel]);

  // 3. Socket.io setup
  useEffect(() => {
    const socket = io({ withCredentials: true });
    socketRef.current = socket;

    socket.on("presence:update", (users: any[]) => {
      setOnlineMembers(users || []);
    });

    socket.on("channel:user_typing", ({ channelSlug, username, isTyping }: any) => {
      if (activeChannel && channelSlug === activeChannel.slug) {
        setTypingUsers((prev) => {
          if (isTyping) {
            return prev.includes(username) ? prev : [...prev, username];
          } else {
            return prev.filter((u) => u !== username);
          }
        });
      }
    });

    socket.on("chat:new_message", (msg: any) => {
      if (activeChannel && msg.channelId === activeChannel.id) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
        scrollToBottom();
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [activeChannel]);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !activeChannel) return;

    const content = inputText.trim();
    setInputText("");
    setIsSending(true);

    try {
      const res = await apiRequest(`/api/chat/channels/${activeChannel.slug}/messages`, {
        method: "POST",
        body: JSON.stringify({ content }),
      });

      if (socketRef.current) {
        socketRef.current.emit("chat:message", {
          ...res.message,
          channelSlug: activeChannel.slug,
        });
      }

      setMessages((prev) => [...prev, res.message]);
      scrollToBottom();
    } catch (err: any) {
      alert(err.message || "Failed to post message");
    } finally {
      setIsSending(false);
    }
  };

  const handleDeleteMessage = async (id: string) => {
    try {
      await apiRequest(`/api/chat/messages/${id}`, { method: "DELETE" });
      setMessages((prev) => prev.filter((m) => m.id !== id));
    } catch (err: any) {
      alert(err.message || "Failed to delete");
    }
  };

  const handleCreateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChannelName.trim()) return;

    try {
      const res = await apiRequest("/api/chat/channels", {
        method: "POST",
        body: JSON.stringify({
          name: newChannelName.toLowerCase().trim(),
          topic: newChannelTopic.trim(),
        }),
      });
      setNewChannelModal(false);
      setNewChannelName("");
      setNewChannelTopic("");
      await fetchChannels();
      setActiveChannel(res.channel);
    } catch (err: any) {
      alert(err.message || "Failed to create channel");
    }
  };

  return (
    <div className="h-[calc(100vh-8rem)] max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 pb-4">
      {/* Left Column: Channels & Online Presence (Google Stitch Layout) */}
      <div className="hidden lg:flex lg:col-span-3 flex-col justify-between bg-surface-container-lowest border border-white/[0.08] rounded-2xl p-4 shadow-xl">
        <div className="flex flex-col gap-5 overflow-y-auto">
          {/* Channels Header */}
          <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
            <span className="text-[11px] font-mono text-outline uppercase tracking-wider">
              Guild Channels
            </span>
            {isOwner && (
              <button
                onClick={() => setNewChannelModal(true)}
                title="Create Channel"
                className="w-5 h-5 rounded flex items-center justify-center text-outline hover:text-white hover:bg-white/10"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Channels List */}
          <div className="flex flex-col gap-1">
            {channels.map((ch) => {
              const isActive = activeChannel?.id === ch.id;
              return (
                <button
                  key={ch.id}
                  onClick={() => setActiveChannel(ch)}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs transition-colors text-left ${
                    isActive
                      ? "bg-surface-container-high text-white font-medium"
                      : "text-outline hover:text-white hover:bg-surface-container"
                  }`}
                >
                  <Hash className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{ch.name}</span>
                </button>
              );
            })}
          </div>

          {/* Online Presence Section */}
          <div className="flex flex-col gap-2 pt-4 border-t border-white/[0.06]">
            <span className="text-[11px] font-mono text-outline uppercase tracking-wider">
              Contributors In Session ({onlineMembers.length})
            </span>

            <div className="flex flex-col gap-1.5">
              {onlineMembers.map((m) => (
                <button
                  key={m.userId}
                  type="button"
                  onClick={() =>
                    handleOpenUserProfile({
                      id: m.userId,
                      username: m.username,
                      avatar: m.avatar,
                      role: m.role,
                    })
                  }
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-surface-container text-xs cursor-pointer text-left transition-colors"
                  title={`View @${m.username}'s profile`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0 animate-pulse" />
                    <span className="text-white truncate">@{m.username}</span>
                  </div>
                  <span className="font-mono text-[9px] text-outline uppercase">
                    {m.role}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Sync Telemetry Badge */}
        <div className="p-3 rounded-xl bg-surface-container-low border border-white/[0.05] flex items-center justify-between text-[11px] font-mono mt-4">
          <div className="flex items-center gap-1.5 text-outline">
            <Terminal className="w-3.5 h-3.5" />
            <span>realtime-sync</span>
          </div>
          <span className="text-white">ONLINE</span>
        </div>
      </div>

      {/* Right Column: Chat Stream & Composer (MANDATORY Solid Matte #0A0A0A per §4) */}
      <div className="lg:col-span-9 flex flex-col justify-between bg-[#0A0A0A] border border-white/[0.08] rounded-2xl shadow-xl overflow-hidden relative min-h-[500px]">
        {/* Channel Stage Header */}
        <div className="px-4 md:px-5 py-3 border-b border-white/[0.08] bg-[#0A0A0A] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Hash className="w-5 h-5 text-outline shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-white truncate">
                  {activeChannel?.name || "general"}
                </h2>
                <span className="px-1.5 py-0.5 rounded bg-surface-container font-mono text-[9px] text-outline shrink-0">
                  ROOM
                </span>
              </div>
              <p className="text-[11px] text-outline truncate max-w-xs md:max-w-md hidden sm:block">
                {activeChannel?.topic || "Guild real-time dialogue and coordination"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container text-[11px] font-mono text-white">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              <span>{onlineMembers.length} active</span>
            </div>
          </div>
        </div>

        {/* Mobile Channel Selector Pills (visible on screens < lg) */}
        <div className="lg:hidden flex items-center gap-1.5 px-3 py-2 border-b border-white/[0.06] bg-[#0A0A0A] overflow-x-auto scrollbar-none">
          {channels.map((ch) => (
            <button
              key={ch.id}
              onClick={() => setActiveChannel(ch)}
              className={`px-3 py-1.5 rounded-full text-xs font-mono shrink-0 flex items-center gap-1 min-h-[36px] transition-colors ${
                activeChannel?.id === ch.id
                  ? "bg-white text-black font-semibold"
                  : "bg-surface-container text-outline hover:text-white"
              }`}
            >
              <Hash className="w-3 h-3" />
              <span>{ch.name}</span>
            </button>
          ))}
          {isOwner && (
            <button
              onClick={() => setNewChannelModal(true)}
              className="px-2.5 py-1.5 rounded-full bg-surface-container text-outline hover:text-white shrink-0 min-h-[36px] flex items-center gap-1 text-xs"
              title="New Channel"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New</span>
            </button>
          )}
        </div>

        {/* Messages Stream */}
        <div className="flex-1 p-4 md:p-5 overflow-y-auto flex flex-col gap-4">
          {messages.length === 0 ? (
            <div className="my-auto text-center text-xs text-outline py-12">
              No transmission records in this channel yet. Send the first message below.
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.authorId === user?.id;
              const canDelete = isMine || isOwner;

              return (
                <div key={msg.id} className="flex items-start gap-3 group">
                  <button
                    type="button"
                    onClick={() => handleOpenUserProfile(msg.author)}
                    className="cursor-pointer focus:outline-none shrink-0"
                    title={`View @${msg.author.username}'s profile`}
                  >
                    {msg.author.avatar ? (
                      <img
                        src={msg.author.avatar}
                        alt={msg.author.username}
                        className="w-8 h-8 rounded-full object-cover shrink-0 border border-white/10 hover:ring-2 hover:ring-white/40 transition-all"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center font-mono text-xs text-white shrink-0 hover:ring-2 hover:ring-white/40 transition-all">
                        {msg.author.username.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </button>

                  <div className="flex flex-col gap-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenUserProfile(msg.author)}
                        className="text-xs font-semibold text-white hover:underline cursor-pointer focus:outline-none flex items-center gap-1.5 text-left"
                        title={`View @${msg.author.username}'s profile`}
                      >
                        <span>{msg.author.profile?.displayName || msg.author.username}</span>
                        {msg.author.profile?.displayName && (
                          <span className="text-[10px] font-mono text-outline font-normal">
                            @{msg.author.username}
                          </span>
                        )}
                      </button>
                      <span className="font-mono text-[10px] text-outline">
                        {new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>

                      {canDelete && (
                        <button
                          onClick={() => handleDeleteMessage(msg.id)}
                          className="opacity-0 group-hover:opacity-100 text-outline hover:text-red-400 p-0.5 transition-opacity"
                          title="Delete message"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    <div className="text-xs text-on-surface leading-relaxed whitespace-pre-wrap">
                      {msg.content}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Typing indicator */}
        {typingUsers.length > 0 && (
          <div className="px-5 py-1 text-[11px] font-mono text-outline">
            {typingUsers.join(", ")} is typing...
          </div>
        )}

        {/* Stitch Dispatch Composer */}
        <div className="p-3 md:p-4 border-t border-white/[0.08] bg-[#0A0A0A]">
          <form
            onSubmit={handleSendMessage}
            className="rounded-2xl bg-[#111111] border border-white/[0.08] p-2.5 flex flex-col gap-2 focus-within:border-white/20 transition-colors"
          >
            <textarea
              rows={2}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage(e);
                }
              }}
              placeholder={`Send transmission to #${activeChannel?.name || "general"}...`}
              className="w-full bg-transparent resize-none border-none outline-none font-sans text-xs text-on-surface placeholder:text-outline/70 px-2 pt-1"
            />
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-1 text-outline">
                <button
                  type="button"
                  className="w-8 h-8 rounded-lg flex items-center justify-center hover:text-white hover:bg-white/5 transition-colors"
                  title="Attach asset (redacted only)"
                >
                  <Paperclip className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  className="w-8 h-8 rounded-lg flex items-center justify-center hover:text-white hover:bg-white/5 transition-colors"
                  title="Insert code block"
                >
                  <Code className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="hidden sm:inline font-mono text-[10px] text-outline">⏎ to send</span>
                <button
                  type="submit"
                  disabled={isSending || !inputText.trim()}
                  className="px-3.5 py-1.5 rounded-lg bg-white text-black font-semibold text-xs flex items-center gap-1.5 hover:bg-white/90 active:scale-95 disabled:opacity-40 transition-all cursor-pointer min-h-[36px]"
                >
                  <span>Transmit</span>
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* New Channel Modal (Owner only) */}
      {newChannelModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setNewChannelModal(false)}
        >
          <div
            className="w-full max-w-sm bg-surface-container-low border border-white/10 rounded-2xl p-6 glass-chrome flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-semibold text-white">Create Realtime Channel</h3>
            <form onSubmit={handleCreateChannel} className="flex flex-col gap-3">
              <div>
                <label className="block text-[10px] font-mono text-outline mb-1 uppercase tracking-wider">
                  Channel Slug (lowercase & hyphens)
                </label>
                <input
                  type="text"
                  required
                  value={newChannelName}
                  onChange={(e) => setNewChannelName(e.target.value)}
                  placeholder="e.g. vuln-intel"
                  className="w-full bg-surface-container-lowest border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-outline mb-1 uppercase tracking-wider">
                  Channel Topic / Description
                </label>
                <input
                  type="text"
                  value={newChannelTopic}
                  onChange={(e) => setNewChannelTopic(e.target.value)}
                  placeholder="e.g. Distributed database research"
                  className="w-full bg-surface-container-lowest border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewChannelModal(false)}
                  className="px-3 py-1.5 text-xs text-outline hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-full bg-white text-black text-xs font-semibold hover:bg-white/90"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
