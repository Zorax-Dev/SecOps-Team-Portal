import { Router } from "express";
import type { Request, Response } from "express";
import { env } from "../env.js";
import { prisma } from "../data/db.js";
import { createSession } from "../auth/session.js";

export const testLoginRouter = Router();

// Only register this router when NODE_ENV !== 'production' and AUTH_TEST_MODE is true
if (env.NODE_ENV !== "production" && env.AUTH_TEST_MODE) {
  testLoginRouter.get("/login", async (req: Request, res: Response) => {
    // Localhost IP verification
    const ip = req.ip || req.socket.remoteAddress || "";
    const isLocalhost =
      ip === "127.0.0.1" ||
      ip === "::1" ||
      ip === "::ffff:127.0.0.1" ||
      req.hostname === "localhost" ||
      req.hostname === "127.0.0.1";

    if (!isLocalhost) {
      return res.status(403).json({ error: "Test login allowed from localhost only" });
    }

    const roleQuery = (req.query.role as string) || "owner";

    // Lookup fixture users by role query
    let user;
    switch (roleQuery) {
      case "owner":
        user = await prisma.user.findFirst({
          where: { isOwner: true },
        });
        break;
      case "memberA":
        user = await prisma.user.findFirst({
          where: { username: "elena_r" },
        });
        if (user && (user.status !== "ACTIVE" || user.deletedAt)) {
          user = await prisma.user.update({
            where: { id: user.id },
            data: { status: "ACTIVE", deletedAt: null },
          });
        }
        break;
      case "memberB":
        user = await prisma.user.findFirst({
          where: { username: "marcus_c" },
        });
        if (user && (user.status !== "ACTIVE" || user.deletedAt)) {
          user = await prisma.user.update({
            where: { id: user.id },
            data: { status: "ACTIVE", deletedAt: null },
          });
        }
        break;
      case "pending":
        user = await prisma.user.findFirst({
          where: { status: "PENDING" },
        });
        break;
      case "suspended":
        user = await prisma.user.findFirst({
          where: { status: "SUSPENDED" },
        });
        break;
      default:
        return res.status(400).json({ error: `Unknown role: ${roleQuery}` });
    }

    if (!user) {
      return res.status(404).json({
        error: `Fixture user for role '${roleQuery}' not found. Run 'pnpm seed' first.`,
      });
    }

    await createSession(user.id, req, res);

    const redirectPath =
      user.status === "PENDING"
        ? "/pending"
        : user.status === "SUSPENDED"
        ? "/suspended"
        : user.isOwner
        ? "/owner"
        : "/findings";

    // If request asks for json
    if (req.headers.accept?.includes("application/json")) {
      return res.json({
        ok: true,
        user: { id: user.id, username: user.username, role: user.role, status: user.status },
        redirect: redirectPath,
      });
    }

    return res.redirect(redirectPath);
  });
}
