import { Discord, generateState, generateCodeVerifier } from "arctic";
import type { Request, Response } from "express";
import { env } from "../env.js";
import { prisma } from "../data/db.js";
import { createSession } from "./session.js";
import { verifyGuildMembership } from "../services/discord-bot.js";
import { createAuditLog } from "../data/audit.js";

export const discordOAuth = new Discord(
  env.DISCORD_CLIENT_ID,
  env.DISCORD_CLIENT_SECRET,
  env.DISCORD_REDIRECT_URI
);

const STATE_COOKIE = "discord_oauth_state";
const VERIFIER_COOKIE = "discord_oauth_verifier";

/**
 * Initiates Discord OAuth2 flow with PKCE
 */
export function startDiscordAuth(req: Request, res: Response) {
  const state = generateState();
  const codeVerifier = generateCodeVerifier();
  const url = discordOAuth.createAuthorizationURL(state, codeVerifier, [
    "identify",
    "guilds.members.read",
  ]);

  const isSecure = req.secure || req.headers["x-forwarded-proto"] === "https";

  res.cookie(STATE_COOKIE, state, {
    httpOnly: true,
    secure: env.NODE_ENV === "production" && isSecure,
    sameSite: "lax",
    path: "/",
    maxAge: 10 * 60 * 1000, // 10 minutes
  });

  res.cookie(VERIFIER_COOKIE, codeVerifier, {
    httpOnly: true,
    secure: env.NODE_ENV === "production" && isSecure,
    sameSite: "lax",
    path: "/",
    maxAge: 10 * 60 * 1000, // 10 minutes
  });

  return res.redirect(url.toString());
}

/**
 * Handles callback from Discord OAuth2
 */
export async function handleDiscordCallback(req: Request, res: Response) {
  const code = req.query.code as string | undefined;
  const state = req.query.state as string | undefined;
  const storedState = req.cookies?.[STATE_COOKIE];
  const storedVerifier = req.cookies?.[VERIFIER_COOKIE];

  // Clean up state cookies
  res.clearCookie(STATE_COOKIE, { path: "/" });
  res.clearCookie(VERIFIER_COOKIE, { path: "/" });

  if (!code || !state || !storedState || !storedVerifier || state !== storedState) {
    return res.status(400).redirect("/?error=invalid_oauth_state");
  }

  try {
    const tokens = await discordOAuth.validateAuthorizationCode(code, storedVerifier);
    const accessToken = tokens.accessToken();

    // Fetch user details from Discord API
    const userRes = await fetch("https://discord.com/api/v10/users/@me", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!userRes.ok) {
      return res.status(400).redirect("/?error=discord_user_fetch_failed");
    }

    const discordUser = await userRes.json();
    const discordId = discordUser.id as string;
    const username = discordUser.username as string;
    const discriminator = discordUser.discriminator || "0";
    const avatar = discordUser.avatar
      ? `https://cdn.discordapp.com/avatars/${discordId}/${discordUser.avatar}.png`
      : `https://cdn.discordapp.com/embed/avatars/${parseInt(discordId) % 5}.png`;

    // Verify guild membership via Bot Token
    const guildCheck = await verifyGuildMembership(discordId);
    if (!guildCheck.inGuild && !guildCheck.isOwnerMatch) {
      return res.status(403).redirect("/?error=not_in_guild");
    }

    const isOwner = guildCheck.isOwnerMatch || discordId === env.OWNER_DISCORD_ID;
    const allowedRoles = env.ALLOWED_ROLE_IDS.split(",").map((r) => r.trim()).filter(Boolean);
    const hasAutoApproveRole =
      allowedRoles.length > 0 &&
      guildCheck.roles.some((r) => allowedRoles.includes(r));

    let user = await prisma.user.findUnique({
      where: { discordId },
      include: { profile: true },
    });

    if (!user) {
      const initialStatus = isOwner ? "ACTIVE" : hasAutoApproveRole ? "ACTIVE" : "PENDING";
      const initialRole = isOwner ? "OWNER" : "MEMBER";

      user = await prisma.user.create({
        data: {
          discordId,
          username,
          discriminator,
          avatar,
          role: initialRole,
          status: initialStatus,
          isOwner,
          profile: {
            create: {
              timezone: "UTC",
              links: "[]",
              privacySettings: JSON.stringify({ showEmail: false, publicProfile: true }),
            },
          },
        },
        include: { profile: true },
      });

      await createAuditLog({
        actorId: user.id,
        action: "USER_REGISTER",
        resource: "User",
        resourceId: user.id,
        ip: (req.headers["x-forwarded-for"] as string) || req.socket.remoteAddress,
        details: { username, discordId, status: initialStatus, role: initialRole },
      });
    } else {
      // Update avatar or username changes
      const updates: Record<string, unknown> = { username, discriminator, avatar };
      if (isOwner && !user.isOwner) {
        updates.isOwner = true;
        updates.role = "OWNER";
        updates.status = "ACTIVE";
      }

      user = await prisma.user.update({
        where: { id: user.id },
        data: updates,
        include: { profile: true },
      });
    }

    if (user.status === "SUSPENDED" || user.status === "REJECTED") {
      return res.redirect("/suspended");
    }

    await createSession(user.id, req, res);

    if (user.status === "PENDING") {
      return res.redirect("/pending");
    }

    return res.redirect(user.role === "OWNER" ? "/owner" : "/findings");
  } catch (error) {
    console.error("Discord OAuth callback error:", error);
    return res.status(500).redirect("/?error=auth_internal_error");
  }
}
