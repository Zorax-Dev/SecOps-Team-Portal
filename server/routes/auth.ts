import { Router } from "express";
import type { Request, Response } from "express";
import { startDiscordAuth, handleDiscordCallback } from "../auth/discord.js";
import { revokeSession, revokeAllUserSessions } from "../auth/session.js";
import { requireAuth } from "../auth/middleware.js";
import { createAuditLog } from "../data/audit.js";
import { prisma } from "../data/db.js";

export const authRouter = Router();

// Public active contributors endpoint for landing page (AGENTS.md §4: real data, no filler)
authRouter.get("/contributors", async (_req: Request, res: Response) => {
  try {
    const [total, activeUsers] = await Promise.all([
      prisma.user.count({
        where: { deletedAt: null, status: "ACTIVE" },
      }),
      prisma.user.findMany({
        where: { deletedAt: null, status: "ACTIVE" },
        select: {
          id: true,
          username: true,
          avatar: true,
        },
        orderBy: { createdAt: "asc" },
        take: 5,
      }),
    ]);

    return res.json({
      total,
      contributors: activeUsers,
    });
  } catch (error) {
    return res.status(500).json({ error: "Failed to fetch contributors" });
  }
});

// Discord OAuth initiation
authRouter.get("/discord", startDiscordAuth);

// Discord OAuth callback
authRouter.get("/callback", handleDiscordCallback);

// Current user profile & status endpoint
authRouter.get("/me", async (req: Request, res: Response) => {
  if (!req.user) {
    return res.json({ user: null });
  }

  return res.json({
    user: {
      id: req.user.id,
      discordId: req.user.discordId,
      username: req.user.username,
      discriminator: req.user.discriminator,
      avatar: req.user.avatar,
      role: req.user.role,
      status: req.user.status,
      isOwner: req.user.isOwner,
      profile: req.user.profile,
    },
  });
});

// Logout current session
authRouter.post("/logout", async (req: Request, res: Response) => {
  if (req.user) {
    await createAuditLog({
      actorId: req.user.id,
      action: "USER_LOGOUT",
      resource: "Session",
      ip: (req.headers["x-forwarded-for"] as string) || req.socket.remoteAddress,
    });
  }
  await revokeSession(req, res);
  return res.json({ ok: true });
});

// Logout everywhere (revokes all active sessions)
authRouter.post("/logout-everywhere", requireAuth, async (req: Request, res: Response) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });

  await revokeAllUserSessions(req.user.id);
  await revokeSession(req, res);

  await createAuditLog({
    actorId: req.user.id,
    action: "USER_LOGOUT_ALL",
    resource: "Session",
    ip: (req.headers["x-forwarded-for"] as string) || req.socket.remoteAddress,
  });

  return res.json({ ok: true });
});
