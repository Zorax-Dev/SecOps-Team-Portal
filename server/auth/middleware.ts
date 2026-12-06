import type { Request, Response, NextFunction } from "express";
import { validateRequestSession } from "./session.js";
import type { User, Profile } from "@prisma/client";

declare global {
  namespace Express {
    interface Request {
      user?: (User & { profile?: Profile | null }) | null;
      sessionToken?: string;
    }
  }
}

/**
 * Middleware that loads current session user if present
 */
export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const session = await validateRequestSession(req);
    if (session) {
      req.user = session.user;
    } else {
      req.user = null;
    }
  } catch (err) {
    req.user = null;
  }
  next();
}

/**
 * Middleware that requires a logged-in user
 */
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: "Authentication required" });
  }
  next();
}

/**
 * Middleware that requires an ACTIVE member or OWNER
 */
export function requireActive(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: "Authentication required" });
  }
  if (req.user.status !== "ACTIVE" && !req.user.isOwner && req.user.role !== "OWNER") {
    return res.status(403).json({ error: "Account status is pending or suspended", status: req.user.status });
  }
  next();
}

/**
 * Middleware that requires the OWNER
 */
export function requireOwner(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: "Authentication required" });
  }
  if (!req.user.isOwner && req.user.role !== "OWNER") {
    return res.status(403).json({ error: "Owner authorization required" });
  }
  next();
}
