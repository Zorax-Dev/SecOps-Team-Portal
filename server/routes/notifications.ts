import { Router } from "express";
import type { Request, Response } from "express";
import { prisma } from "../data/db.js";
import { requireActive } from "../auth/middleware.js";

export const notificationsRouter = Router();

// GET /api/notifications
notificationsRouter.get("/", requireActive, async (req: Request, res: Response) => {
  const notifications = await prisma.notification.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: "desc" },
    take: 30,
  });
  return res.json({ notifications });
});

// POST /api/notifications/:id/read
notificationsRouter.post("/:id/read", requireActive, async (req: Request, res: Response) => {
  const id = req.params.id as string;
  await prisma.notification.updateMany({
    where: { id, userId: req.user!.id },
    data: { isRead: true },
  });
  return res.json({ ok: true });
});

// POST /api/notifications/read-all
notificationsRouter.post("/read-all", requireActive, async (req: Request, res: Response) => {
  await prisma.notification.updateMany({
    where: { userId: req.user!.id, isRead: false },
    data: { isRead: true },
  });
  return res.json({ ok: true });
});
