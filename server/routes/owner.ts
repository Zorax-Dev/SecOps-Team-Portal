import { Router } from "express";
import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../data/db.js";
import { requireOwner } from "../auth/middleware.js";
import { createAuditLog } from "../data/audit.js";
import { revokeAllUserSessions } from "../auth/session.js";

export const ownerRouter = Router();

const memberActionSchema = z.object({
  action: z.enum(["APPROVE", "REJECT", "SUSPEND", "REINSTATE", "REMOVE"]),
  reason: z.string().max(500).optional(),
});

// GET /api/owner/pending - members awaiting approval
ownerRouter.get("/pending", requireOwner, async (_req: Request, res: Response) => {
  const pendingUsers = await prisma.user.findMany({
    where: { status: "PENDING", deletedAt: null },
    include: { profile: true },
    orderBy: { createdAt: "asc" },
  });
  return res.json({ pendingUsers });
});

// GET /api/owner/members - all members with status filter
ownerRouter.get("/members", requireOwner, async (req: Request, res: Response) => {
  const { status, search } = req.query;

  const where: Record<string, unknown> = {
    deletedAt: null,
  };

  if (status && typeof status === "string") {
    where.status = status;
  }

  if (search && typeof search === "string" && search.trim()) {
    where.OR = [
      { username: { contains: search.trim() } },
      { discordId: { contains: search.trim() } },
    ];
  }

  const members = await prisma.user.findMany({
    where,
    include: {
      profile: true,
      _count: {
        select: { findings: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return res.json({ members });
});

// POST /api/owner/members/:id/action - approve, reject, suspend, reinstate, remove
ownerRouter.post("/members/:id/action", requireOwner, async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const parsed = memberActionSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid action payload" });

  const targetUser = await prisma.user.findUnique({ where: { id } });
  if (!targetUser) return res.status(404).json({ error: "User not found" });

  if (targetUser.isOwner) {
    return res.status(400).json({ error: "Cannot modify Owner account status" });
  }

  const { action, reason } = parsed.data;
  let newStatus = targetUser.status;

  switch (action) {
    case "APPROVE":
    case "REINSTATE":
      newStatus = "ACTIVE";
      break;
    case "REJECT":
      newStatus = "REJECTED";
      await revokeAllUserSessions(id);
      break;
    case "SUSPEND":
      newStatus = "SUSPENDED";
      await revokeAllUserSessions(id);
      break;
    case "REMOVE":
      newStatus = "REJECTED";
      await prisma.user.update({
        where: { id },
        data: { deletedAt: new Date() },
      });
      await revokeAllUserSessions(id);
      break;
  }

  const updatedUser = await prisma.user.update({
    where: { id },
    data: { status: newStatus },
  });

  await createAuditLog({
    actorId: req.user!.id,
    action: `MEMBER_${action}`,
    resource: "User",
    resourceId: id,
    ip: (req.headers["x-forwarded-for"] as string) || req.socket.remoteAddress,
    details: { previousStatus: targetUser.status, newStatus, reason: reason || null },
  });

  // Notify user
  await prisma.notification.create({
    data: {
      userId: id,
      title: `Account status updated: ${newStatus}`,
      message: `Your account was set to ${newStatus} by the Guild Owner.`,
    },
  });

  return res.json({ ok: true, user: updatedUser });
});

// GET /api/owner/audit-logs - read-only audit log
ownerRouter.get("/audit-logs", requireOwner, async (req: Request, res: Response) => {
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = 50;

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        actor: { select: { username: true, role: true } },
      },
    }),
    prisma.auditLog.count(),
  ]);

  return res.json({ logs, total, page, pages: Math.ceil(total / limit) });
});

// GET /api/owner/export-members - export members CSV (audit-logged)
ownerRouter.get("/export-members", requireOwner, async (req: Request, res: Response) => {
  const members = await prisma.user.findMany({
    where: { deletedAt: null },
    include: { _count: { select: { findings: true } } },
    orderBy: { createdAt: "asc" },
  });

  await createAuditLog({
    actorId: req.user!.id,
    action: "MEMBERS_EXPORT",
    resource: "User",
    ip: (req.headers["x-forwarded-for"] as string) || req.socket.remoteAddress,
    details: { count: members.length },
  });

  const csvRows = [
    ["Discord ID", "Username", "Role", "Status", "Findings Submitted", "Joined At"].join(","),
    ...members.map((m) =>
      [
        `"${m.discordId}"`,
        `"${m.username}"`,
        `"${m.role}"`,
        `"${m.status}"`,
        m._count.findings,
        `"${m.createdAt.toISOString()}"`,
      ].join(",")
    ),
  ];

  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", 'attachment; filename="members-export.csv"');
  return res.send(csvRows.join("\n"));
});

// GET /api/owner/stats - dashboard overview metrics
ownerRouter.get("/stats", requireOwner, async (_req: Request, res: Response) => {
  const [
    totalFindings,
    pendingTriage,
    criticalFindings,
    activeMembers,
    pendingApprovals,
  ] = await Promise.all([
    prisma.finding.count({ where: { deletedAt: null } }),
    prisma.finding.count({ where: { status: { in: ["NEW", "NEEDS_INFO"] }, deletedAt: null } }),
    prisma.finding.count({
      where: {
        severity: "CRITICAL",
        status: { in: ["NEW", "TRIAGED", "CONFIRMED"] },
        deletedAt: null,
      },
    }),
    prisma.user.count({ where: { status: "ACTIVE", deletedAt: null } }),
    prisma.user.count({ where: { status: "PENDING", deletedAt: null } }),
  ]);

  return res.json({
    totalFindings,
    pendingTriage,
    criticalFindings,
    activeMembers,
    pendingApprovals,
    slaAverage: "42m",
  });
});
