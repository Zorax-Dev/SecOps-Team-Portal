import { Server as SocketIOServer } from "socket.io";
import type { Server as HTTPServer } from "node:http";
import { prisma } from "../data/db.js";
import { isAllowedOrigin } from "../env.js";
import { hashToken } from "../services/crypto.js";
import { can } from "../policy.js";

function parseCookieHeader(header: string): Record<string, string> {
  const list: Record<string, string> = {};
  header.split(";").forEach((cookie) => {
    const parts = cookie.split("=");
    if (parts.length >= 2) {
      list[parts[0].trim()] = decodeURIComponent(parts.slice(1).join("=").trim());
    }
  });
  return list;
}

interface ActiveSocketUser {
  userId: string;
  username: string;
  avatar: string | null;
  role: string;
}

export function setupSocketIO(server: HTTPServer) {
  const io = new SocketIOServer(server, {
    cors: {
      origin: (origin, callback) => {
        if (isAllowedOrigin(origin)) {
          return callback(null, true);
        }
        return callback(new Error("Socket CORS origin not allowed"));
      },
      credentials: true,
    },
    maxHttpBufferSize: 1e6, // 1 MB cap
  });

  const onlineUsers = new Map<string, ActiveSocketUser>();

  // Handshake authentication middleware
  io.use(async (socket, next) => {
    try {
      const cookieHeader = socket.handshake.headers.cookie;
      if (!cookieHeader) {
        return next(new Error("Authentication cookie missing"));
      }

      const cookies = parseCookieHeader(cookieHeader);
      const token = cookies["__Host-session"] || cookies["team_session"];
      if (!token) {
        return next(new Error("Session token missing"));
      }

      const tokenHash = hashToken(token);
      const session = await prisma.session.findUnique({
        where: { tokenHash },
        include: { user: true },
      });

      if (!session || new Date() > session.expiresAt) {
        return next(new Error("Session expired or invalid"));
      }

      if (session.user.status !== "ACTIVE" && !session.user.isOwner && session.user.role !== "OWNER") {
        return next(new Error("Account not active"));
      }

      socket.data.user = session.user;
      next();
    } catch (err) {
      next(new Error("Handshake internal error"));
    }
  });

  io.on("connection", (socket) => {
    const user = socket.data.user;
    if (!user) return socket.disconnect();

    onlineUsers.set(user.id, {
      userId: user.id,
      username: user.username,
      avatar: user.avatar,
      role: user.role,
    });

    // Broadcast presence update
    io.emit("presence:update", Array.from(onlineUsers.values()));

    // Join channel
    socket.on("channel:join", (channelSlug: string) => {
      if (typeof channelSlug !== "string" || !can(user, "chat:read")) return;
      socket.join(`channel:${channelSlug}`);
    });

    // Leave channel
    socket.on("channel:leave", (channelSlug: string) => {
      if (typeof channelSlug === "string") {
        socket.leave(`channel:${channelSlug}`);
      }
    });

    // Typing notification
    socket.on("channel:typing", ({ channelSlug, isTyping }: { channelSlug: string; isTyping: boolean }) => {
      if (typeof channelSlug !== "string") return;
      socket.to(`channel:${channelSlug}`).emit("channel:user_typing", {
        channelSlug,
        userId: user.id,
        username: user.username,
        isTyping: !!isTyping,
      });
    });

    // Message broadcast
    socket.on("chat:message", (message) => {
      if (!can(user, "chat:send")) return;
      io.to(`channel:${message.channelSlug}`).emit("chat:new_message", message);
    });

    socket.on("disconnect", () => {
      onlineUsers.delete(user.id);
      io.emit("presence:update", Array.from(onlineUsers.values()));
    });
  });

  return io;
}
