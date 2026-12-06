import type { Request, Response } from "express";
import { prisma } from "../data/db.js";
import { generateSessionToken, hashToken } from "../services/crypto.js";
import { env } from "../env.js";

const IDLE_TIMEOUT_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const ABSOLUTE_TIMEOUT_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export function getCookieName(req: Request): string {
  const isSecure = req.secure || req.headers["x-forwarded-proto"] === "https";
  return env.NODE_ENV === "production" && isSecure ? "__Host-session" : "team_session";
}

/**
 * Creates a new session in DB and sets cookie
 */
export async function createSession(userId: string, req: Request, res: Response) {
  const token = generateSessionToken();
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + IDLE_TIMEOUT_MS);
  const ip = (req.headers["x-forwarded-for"] as string) || req.socket.remoteAddress || null;
  const userAgent = req.headers["user-agent"] || null;

  await prisma.session.create({
    data: {
      userId,
      tokenHash,
      ip,
      userAgent,
      expiresAt,
    },
  });

  const cookieName = getCookieName(req);
  res.cookie(cookieName, token, {
    httpOnly: true,
    secure: env.NODE_ENV === "production" && (req.secure || req.headers["x-forwarded-proto"] === "https"),
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });

  return token;
}

/**
 * Validates request session cookie, handles idle renewal
 */
export async function validateRequestSession(req: Request) {
  const cookieName = getCookieName(req);
  const token = req.cookies?.[cookieName];
  if (!token || typeof token !== "string") {
    return null;
  }

  const tokenHash = hashToken(token);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        include: {
          profile: true,
        },
      },
    },
  });

  if (!session) {
    return null;
  }

  const now = new Date();
  // Check absolute timeout (30 days from creation)
  const absoluteExpiry = new Date(session.createdAt.getTime() + ABSOLUTE_TIMEOUT_MS);
  if (now > session.expiresAt || now > absoluteExpiry) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }

  // If user is suspended, rejected, or soft deleted, reject session
  if (session.user.status === "SUSPENDED" || session.user.status === "REJECTED" || session.user.deletedAt) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }

  // Refresh idle expiration if past half-idle period
  if (session.expiresAt.getTime() - now.getTime() < IDLE_TIMEOUT_MS / 2) {
    await prisma.session.update({
      where: { id: session.id },
      data: { expiresAt: new Date(Date.now() + IDLE_TIMEOUT_MS) },
    }).catch(() => {});
  }

  return session;
}

/**
 * Revokes the current session and clears cookie
 */
export async function revokeSession(req: Request, res: Response) {
  const cookieName = getCookieName(req);
  const token = req.cookies?.[cookieName];
  if (token) {
    const tokenHash = hashToken(token);
    await prisma.session.deleteMany({ where: { tokenHash } }).catch(() => {});
  }

  res.clearCookie(cookieName, {
    httpOnly: true,
    secure: env.NODE_ENV === "production" && (req.secure || req.headers["x-forwarded-proto"] === "https"),
    sameSite: "lax",
    path: "/",
  });
}

/**
 * Revokes all sessions for a user (e.g. Logout Everywhere or Account Suspension)
 */
export async function revokeAllUserSessions(userId: string) {
  await prisma.session.deleteMany({ where: { userId } }).catch(() => {});
}
