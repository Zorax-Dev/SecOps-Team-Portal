import { Router } from "express";
import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../data/db.js";
import { requireActive, requireOwner } from "../auth/middleware.js";
import { inspectSecrets } from "../services/crypto.js";

export const chatRouter = Router();

const createChannelSchema = z.object({
  name: z.string().min(2).max(50).regex(/^[a-z0-9-]+$/, "Channel name must be lowercase alphanumeric and hyphens"),
  topic: z.string().max(200).optional(),
});

const postMessageSchema = z.object({
  content: z.string().min(1).max(3000),
  attachmentUrl: z.string().optional(),
});

// GET /api/chat/channels - list all channels
chatRouter.get("/channels", requireActive, async (_req: Request, res: Response) => {
  const channels = await prisma.channel.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: "asc" },
  });
  return res.json({ channels });
});

// POST /api/chat/channels - owner creates channel
chatRouter.post("/channels", requireOwner, async (req: Request, res: Response) => {
  const parsed = createChannelSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid channel name format", details: parsed.error.format() });
  }

  const existing = await prisma.channel.findUnique({ where: { slug: parsed.data.name } });
  if (existing) {
    return res.status(409).json({ error: "Channel already exists" });
  }

  const channel = await prisma.channel.create({
    data: {
      slug: parsed.data.name,
      name: parsed.data.name,
      topic: parsed.data.topic || "",
    },
  });

  return res.status(201).json({ channel });
});

// GET /api/chat/channels/:slug/messages - fetch messages
chatRouter.get("/channels/:slug/messages", requireActive, async (req: Request, res: Response) => {
  const slug = req.params.slug as string;
  const channel = await prisma.channel.findFirst({
    where: { OR: [{ slug }, { id: slug }] },
  });
  if (!channel) return res.status(404).json({ error: "Channel not found" });

  const messages = await prisma.message.findMany({
    where: { channelId: channel.id, deletedAt: null },
    include: {
      author: {
        select: {
          id: true,
          username: true,
          avatar: true,
          role: true,
          createdAt: true,
          profile: {
            select: {
              displayName: true,
              bio: true,
              timezone: true,
              links: true,
            },
          },
        },
      },
      reactions: {
        include: { user: { select: { id: true, username: true } } },
      },
    },
    orderBy: { createdAt: "asc" },
    take: 100,
  });

  return res.json({ messages });
});

// POST /api/chat/channels/:slug/messages - send message
chatRouter.post("/channels/:slug/messages", requireActive, async (req: Request, res: Response) => {
  const slug = req.params.slug as string;
  const channel = await prisma.channel.findFirst({
    where: { OR: [{ slug }, { id: slug }] },
  });
  if (!channel || channel.isArchived) return res.status(404).json({ error: "Channel not found or archived" });

  const parsed = postMessageSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Validation failed" });

  const inspection = inspectSecrets(parsed.data.content);
  if (!inspection.ok) return res.status(422).json({ error: inspection.reason });

  const message = await prisma.message.create({
    data: {
      channelId: channel.id,
      authorId: req.user!.id,
      content: parsed.data.content,
      attachmentUrl: parsed.data.attachmentUrl || null,
    },
    include: {
      author: {
        select: {
          id: true,
          username: true,
          avatar: true,
          role: true,
          createdAt: true,
          profile: {
            select: {
              displayName: true,
              bio: true,
              timezone: true,
              links: true,
            },
          },
        },
      },
      reactions: true,
    },
  });

  return res.status(201).json({ message });
});

// DELETE /api/chat/messages/:id - soft delete message (author or owner)
chatRouter.delete("/messages/:id", requireActive, async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const msg = await prisma.message.findUnique({ where: { id } });
  if (!msg) return res.status(404).json({ error: "Message not found" });

  if (msg.authorId !== req.user!.id && !req.user!.isOwner && req.user!.role !== "OWNER") {
    return res.status(403).json({ error: "Unauthorized" });
  }

  await prisma.message.update({
    where: { id },
    data: { deletedAt: new Date() },
  });

  return res.json({ ok: true });
});

// POST /api/chat/messages/:id/react - add/remove reaction
chatRouter.post("/messages/:id/react", requireActive, async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const { emoji } = req.body;
  if (!emoji || typeof emoji !== "string") return res.status(400).json({ error: "Missing emoji" });

  const existing = await prisma.reaction.findUnique({
    where: {
      messageId_userId_emoji: {
        messageId: id,
        userId: req.user!.id,
        emoji,
      },
    },
  });

  if (existing) {
    await prisma.reaction.delete({ where: { id: existing.id } });
    return res.json({ action: "removed", emoji });
  } else {
    await prisma.reaction.create({
      data: {
        messageId: id,
        userId: req.user!.id,
        emoji,
      },
    });
    return res.json({ action: "added", emoji });
  }
});
