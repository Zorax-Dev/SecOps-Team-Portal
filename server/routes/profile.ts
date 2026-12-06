import { Router } from "express";
import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../data/db.js";
import { requireActive } from "../auth/middleware.js";

export const profileRouter = Router();

const updateProfileSchema = z.object({
  displayName: z.string().trim().max(50).optional(),
  bio: z.string().max(500).optional(),
  timezone: z.string().max(50).optional(),
  links: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(50),
        url: z
          .string()
          .trim()
          .url()
          .refine((u) => u.startsWith("https://"), {
            message: "Link URL must use https://",
          }),
      })
    )
    .max(5)
    .optional(),
  privacySettings: z.record(z.boolean()).optional(),
});

// GET /api/users/:username - view profile
profileRouter.get("/:username", requireActive, async (req: Request, res: Response) => {
  const username = req.params.username as string;
  const viewer = req.user!;
  const isOwner = viewer.isOwner || viewer.role === "OWNER";

  const user = await prisma.user.findFirst({
    where: { username, deletedAt: null },
    include: {
      profile: true,
      _count: {
        select: {
          findings: { where: { deletedAt: null } },
        },
      },
    },
  });

  if (!user) {
    return res.status(404).json({ error: "User profile not found" });
  }

  // Findings visibility: viewer sees their own + TEAM findings, owner sees all
  const findingsWhere: Record<string, unknown> = {
    reporterId: user.id,
    deletedAt: null,
  };

  if (!isOwner && viewer.id !== user.id) {
    findingsWhere.visibility = "TEAM";
  }

  const [confirmedCount, recentFindings] = await Promise.all([
    prisma.finding.count({
      where: { reporterId: user.id, status: { in: ["CONFIRMED", "FIXED"] }, deletedAt: null },
    }),
    prisma.finding.findMany({
      where: findingsWhere,
      take: 10,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        ref: true,
        title: true,
        vulnType: true,
        severity: true,
        suggestedSeverity: true,
        status: true,
        visibility: true,
        createdAt: true,
      },
    }),
  ]);

  return res.json({
    user: {
      id: user.id,
      username: user.username,
      avatar: user.avatar,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt,
      profile: user.profile,
      stats: {
        submitted: user._count.findings,
        confirmed: confirmedCount,
      },
      recentFindings,
    },
  });
});

// PATCH /api/users/me - update my profile
profileRouter.patch("/me", requireActive, async (req: Request, res: Response) => {
  const user = req.user!;
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Validation failed", details: parsed.error.format() });
  }

  const data = parsed.data;
  const updateData: Record<string, unknown> = {};

  if (data.displayName !== undefined) updateData.displayName = data.displayName;
  if (data.bio !== undefined) updateData.bio = data.bio;
  if (data.timezone !== undefined) updateData.timezone = data.timezone;
  if (data.links !== undefined) updateData.links = JSON.stringify(data.links);
  if (data.privacySettings !== undefined) updateData.privacySettings = JSON.stringify(data.privacySettings);

  const updatedProfile = await prisma.profile.upsert({
    where: { userId: user.id },
    update: updateData,
    create: {
      userId: user.id,
      displayName: data.displayName || "",
      bio: data.bio || "",
      timezone: data.timezone || "UTC",
      links: JSON.stringify(data.links || []),
      privacySettings: JSON.stringify(data.privacySettings || {}),
    },
  });

  return res.json({ profile: updatedProfile });
});
