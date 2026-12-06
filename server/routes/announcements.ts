import { Router } from "express";
import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../data/db.js";
import { requireActive, requireOwner } from "../auth/middleware.js";

export const announcementsRouter = Router();

const createAnnouncementSchema = z.object({
  title: z.string().min(3).max(150),
  content: z.string().min(5).max(5000),
  pinned: z.boolean().optional(),
});

// GET /api/announcements
announcementsRouter.get("/", requireActive, async (_req: Request, res: Response) => {
  const announcements = await prisma.announcement.findMany({
    where: { deletedAt: null },
    include: {
      author: { select: { username: true, avatar: true, role: true } },
    },
    orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
  });
  return res.json({ announcements });
});

// POST /api/announcements (Owner only)
announcementsRouter.post("/", requireOwner, async (req: Request, res: Response) => {
  const parsed = createAnnouncementSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Validation failed" });

  const announcement = await prisma.announcement.create({
    data: {
      authorId: req.user!.id,
      title: parsed.data.title,
      content: parsed.data.content,
      pinned: parsed.data.pinned ?? false,
    },
  });

  return res.status(201).json({ announcement });
});
