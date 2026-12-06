import { Router } from "express";
import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../data/db.js";
import { requireActive, requireOwner } from "../auth/middleware.js";
import { can } from "../policy.js";
import { encryptField, decryptField, inspectSecrets } from "../services/crypto.js";
import { upload, processAndSaveImage } from "../services/storage.js";
import { createAuditLog } from "../data/audit.js";

export const findingsRouter = Router();

// Zod schema for submit
const submitFindingSchema = z.object({
  title: z.string().min(5).max(200),
  target: z.string().min(3).max(200),
  targetType: z.enum(["DATABASE", "WEB_APP", "API", "SERVER", "OTHER"]),
  affectedAsset: z.string().min(2).max(200),
  vulnType: z.enum([
    "EXPOSED_DATABASE",
    "SQL_INJECTION",
    "AUTH_BYPASS",
    "IDOR",
    "DATA_EXPOSURE",
    "MISCONFIGURATION",
    "XSS",
    "LOGIC_BUG",
    "OTHER",
  ]),
  suggestedSeverity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  summary: z.string().min(10).max(3000),
  stepsToReproduce: z.string().min(10).max(10000),
  impact: z.string().min(10).max(5000),
  suggestedFix: z.string().max(5000).optional(),
  tags: z.array(z.string().max(30)).max(10).optional(),
  visibility: z.enum(["PRIVATE", "TEAM"]).default("PRIVATE").optional(),
  authorizedConsent: z.literal(true, {
    errorMap: () => ({ message: "You must confirm you only tested authorized systems" }),
  }),
  attachmentKeys: z.array(z.string()).max(6).optional(),
  attachments: z
    .array(
      z.object({
        storedKey: z.string(),
        altText: z.string().max(200).optional(),
      })
    )
    .max(6)
    .optional(),
});

// Zod schema for triage update (Owner only)
const triageFindingSchema = z.object({
  status: z.enum([
    "NEW",
    "NEEDS_INFO",
    "TRIAGED",
    "CONFIRMED",
    "FIXED",
    "CLOSED",
    "DUPLICATE",
    "REJECTED",
  ]).optional(),
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).optional(),
  visibility: z.enum(["PRIVATE", "TEAM"]).optional(),
  comment: z.string().max(2000).optional(),
});

// Zod schema for comments
const commentSchema = z.object({
  body: z.string().min(1).max(5000),
  attachmentUrl: z.string().url().optional(),
});

/**
 * GET /api/findings
 * List findings scoped to the user (Reporter's own + TEAM findings, or all if Owner)
 */
findingsRouter.get("/", requireActive, async (req: Request, res: Response) => {
  const user = req.user!;
  const isOwner = user.isOwner || user.role === "OWNER";

  const { status, severity, vulnType, target, search, page = "1", limit = "20" } = req.query;

  const pageNum = Math.max(1, parseInt(page as string) || 1);
  const pageSize = Math.min(50, Math.max(1, parseInt(limit as string) || 20));

  // Base scope: owner sees all, member sees own OR team
  const where: Record<string, unknown> = {
    deletedAt: null,
  };

  if (!isOwner) {
    where.OR = [
      { reporterId: user.id },
      { visibility: "TEAM" },
    ];
  }

  if (status && typeof status === "string") {
    where.status = status;
  }
  if (severity && typeof severity === "string") {
    where.severity = severity;
  }
  if (vulnType && typeof vulnType === "string") {
    where.vulnType = vulnType;
  }
  if (target && typeof target === "string") {
    where.target = { contains: target };
  }
  if (search && typeof search === "string" && search.trim()) {
    const s = search.trim();
    where.AND = [
      {
        OR: [
          { title: { contains: s } },
          { summary: { contains: s } },
          { target: { contains: s } },
          { ref: { contains: s } },
        ],
      },
    ];
  }

  const [findings, total] = await Promise.all([
    prisma.finding.findMany({
      where,
      skip: (pageNum - 1) * pageSize,
      take: pageSize,
      orderBy: { createdAt: "desc" },
      include: {
        reporter: {
          select: { id: true, username: true, avatar: true, role: true },
        },
        _count: {
          select: { comments: true, attachments: true },
        },
      },
    }),
    prisma.finding.count({ where }),
  ]);

  return res.json({
    data: findings.map((f) => ({
      id: f.id,
      ref: f.ref,
      title: f.title,
      target: f.target,
      targetType: f.targetType,
      affectedAsset: f.affectedAsset,
      vulnType: f.vulnType,
      suggestedSeverity: f.suggestedSeverity,
      severity: f.severity,
      status: f.status,
      visibility: f.visibility,
      summary: f.summary,
      tags: f.tags ? JSON.parse(f.tags) : [],
      reporter: f.reporter,
      createdAt: f.createdAt,
      updatedAt: f.updatedAt,
      commentsCount: f._count.comments,
      attachmentsCount: f._count.attachments,
    })),
    pagination: {
      page: pageNum,
      limit: pageSize,
      total,
      pages: Math.ceil(total / pageSize),
    },
  });
});

/**
 * GET /api/findings/export
 * Owner export of findings metadata (audit-logged, AGENTS.md §3)
 */
findingsRouter.get("/export", requireOwner, async (req: Request, res: Response) => {
  const findings = await prisma.finding.findMany({
    where: { deletedAt: null },
    include: {
      reporter: { select: { username: true, discordId: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  await createAuditLog({
    actorId: req.user!.id,
    action: "FINDINGS_EXPORT",
    resource: "Finding",
    ip: (req.headers["x-forwarded-for"] as string) || req.socket.remoteAddress,
    details: { count: findings.length },
  });

  // Export metadata only per §3
  const csvRows = [
    ["Reference", "Title", "Target", "Type", "Severity", "Status", "Visibility", "Reporter", "Created At"].join(","),
    ...findings.map((f) =>
      [
        `"${f.ref}"`,
        `"${f.title.replace(/"/g, '""')}"`,
        `"${f.target.replace(/"/g, '""')}"`,
        `"${f.vulnType}"`,
        `"${f.severity || f.suggestedSeverity}"`,
        `"${f.status}"`,
        `"${f.visibility}"`,
        `"${f.reporter.username}"`,
        `"${f.createdAt.toISOString()}"`,
      ].join(",")
    ),
  ];

  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", 'attachment; filename="findings-metadata.csv"');
  return res.send(csvRows.join("\n"));
});

/**
 * POST /api/findings
 * Submit a new vulnerability finding report
 */
findingsRouter.post("/", requireActive, async (req: Request, res: Response) => {
  const user = req.user!;

  if (!can(user, "finding:create")) {
    return res.status(403).json({ error: "Unauthorized" });
  }

  const parsed = submitFindingSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Validation failed", details: parsed.error.format() });
  }

  const data = parsed.data;

  // 1. Secret & PII Inspection Guard (§3, §7)
  const fullTextToInspect = `${data.title} ${data.summary} ${data.stepsToReproduce} ${data.impact} ${data.suggestedFix || ""}`;
  const inspection = inspectSecrets(fullTextToInspect);
  if (!inspection.ok) {
    return res.status(422).json({ error: inspection.reason });
  }

  // 2. Generate unique reference ID (e.g. FND-0042)
  const count = await prisma.finding.count();
  const ref = `FND-${String(count + 1).padStart(4, "0")}`;

  // 3. Encrypt sensitive technical fields with AES-256-GCM
  const stepsToReproduceEncrypted = encryptField(data.stepsToReproduce);
  const impactEncrypted = encryptField(data.impact);
  const suggestedFixEncrypted = data.suggestedFix ? encryptField(data.suggestedFix) : null;

  const finding = await prisma.finding.create({
    data: {
      ref,
      reporterId: user.id,
      title: data.title,
      target: data.target,
      targetType: data.targetType,
      affectedAsset: data.affectedAsset,
      vulnType: data.vulnType,
      suggestedSeverity: data.suggestedSeverity,
      status: "NEW",
      visibility: data.visibility || "PRIVATE", // User selected: PRIVATE (default) or TEAM
      summary: data.summary,
      stepsToReproduceEncrypted,
      impactEncrypted,
      suggestedFixEncrypted,
      tags: data.tags ? JSON.stringify(data.tags) : null,
      events: {
        create: {
          actorId: user.id,
          type: "SUBMITTED",
          comment: `Finding reported for triage (Visibility: ${data.visibility || "PRIVATE"})`,
        },
      },
    },
    include: {
      reporter: { select: { id: true, username: true, avatar: true } },
    },
  });

  // Link uploaded attachments and save alt text if provided
  if (data.attachments && data.attachments.length > 0) {
    for (const att of data.attachments) {
      await prisma.attachment.updateMany({
        where: {
          storedKey: att.storedKey,
          uploaderId: user.id,
        },
        data: {
          findingId: finding.id,
          altText: att.altText?.trim() || null,
        },
      });
    }
  } else if (data.attachmentKeys && data.attachmentKeys.length > 0) {
    await prisma.attachment.updateMany({
      where: {
        storedKey: { in: data.attachmentKeys },
        uploaderId: user.id,
      },
      data: { findingId: finding.id },
    });
  }

  await createAuditLog({
    actorId: user.id,
    action: "FINDING_CREATE",
    resource: "Finding",
    resourceId: finding.id,
    ip: (req.headers["x-forwarded-for"] as string) || req.socket.remoteAddress,
    details: { ref: finding.ref, targetType: finding.targetType, visibility: finding.visibility },
  });

  // Notify Owner
  const owner = await prisma.user.findFirst({ where: { isOwner: true } });
  if (owner && owner.id !== user.id) {
    await prisma.notification.create({
      data: {
        userId: owner.id,
        title: "New finding submitted",
        message: `New finding ${finding.ref} reported by @${user.username}`,
        link: `/findings/${finding.ref}`,
      },
    });
  }

  return res.status(201).json({
    ok: true,
    finding: {
      id: finding.id,
      ref: finding.ref,
      title: finding.title,
      status: finding.status,
    },
  });
});

/**
 * GET /api/findings/:idOrRef
 * Get finding details. Private findings of another member return 404 per §2.
 */
findingsRouter.get("/:idOrRef", requireActive, async (req: Request, res: Response) => {
  const user = req.user!;
  const idOrRef = req.params.idOrRef as string;

  const finding = await prisma.finding.findFirst({
    where: {
      deletedAt: null,
      OR: [{ id: idOrRef }, { ref: idOrRef }],
    },
    include: {
      reporter: {
        select: {
          id: true,
          username: true,
          avatar: true,
          role: true,
          profile: { select: { displayName: true, bio: true, timezone: true, links: true } },
        },
      },
      attachments: { where: { deletedAt: null } },
      events: {
        include: {
          actor: {
            select: {
              id: true,
              username: true,
              avatar: true,
              role: true,
              profile: { select: { displayName: true, bio: true, timezone: true, links: true } },
            },
          },
        },
        orderBy: { createdAt: "asc" },
      },
      comments: {
        where: { deletedAt: null },
        include: {
          author: {
            select: {
              id: true,
              username: true,
              avatar: true,
              role: true,
              profile: { select: { displayName: true, bio: true, timezone: true, links: true } },
            },
          },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  // If not found or if user is unauthorized, return 404 strictly per §2
  if (!finding || !can(user, "finding:read", { finding })) {
    return res.status(404).json({ error: "Finding not found" });
  }

  // Decrypt encrypted sensitive technical fields
  const stepsToReproduce = decryptField(finding.stepsToReproduceEncrypted);
  const impact = decryptField(finding.impactEncrypted);
  const suggestedFix = finding.suggestedFixEncrypted
    ? decryptField(finding.suggestedFixEncrypted)
    : null;

  const decryptedComments = finding.comments.map((c) => ({
    id: c.id,
    body: decryptField(c.bodyEncrypted),
    author: c.author,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  }));

  return res.json({
    id: finding.id,
    ref: finding.ref,
    title: finding.title,
    target: finding.target,
    targetType: finding.targetType,
    affectedAsset: finding.affectedAsset,
    vulnType: finding.vulnType,
    suggestedSeverity: finding.suggestedSeverity,
    severity: finding.severity,
    status: finding.status,
    visibility: finding.visibility,
    summary: finding.summary,
    stepsToReproduce,
    impact,
    suggestedFix,
    tags: finding.tags ? JSON.parse(finding.tags) : [],
    reporter: finding.reporter,
    attachments: finding.attachments.map((a) => {
      const ext = a.mimeType === "image/gif" ? "gif" : "webp";
      return {
        ...a,
        url: `/images/uploads/${a.storedKey}.${ext}`,
      };
    }),
    events: finding.events,
    comments: decryptedComments,
    createdAt: finding.createdAt,
    updatedAt: finding.updatedAt,
  });
});

/**
 * PATCH /api/findings/:id/triage
 * Owner triage actions: status, severity, visibility, note
 */
findingsRouter.patch("/:id/triage", requireOwner, async (req: Request, res: Response) => {
  const user = req.user!;
  const id = req.params.id as string;

  const finding = await prisma.finding.findUnique({
    where: { id },
  });

  if (!finding) {
    return res.status(404).json({ error: "Finding not found" });
  }

  const parsed = triageFindingSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Validation failed", details: parsed.error.format() });
  }

  const updates = parsed.data;
  const updateData: Record<string, unknown> = {};

  if (updates.status && updates.status !== finding.status) {
    updateData.status = updates.status;
    await prisma.findingEvent.create({
      data: {
        findingId: finding.id,
        actorId: user.id,
        type: "STATUS_CHANGE",
        fromValue: finding.status,
        toValue: updates.status,
        comment: updates.comment || null,
      },
    });
  }

  if (updates.severity && updates.severity !== finding.severity) {
    updateData.severity = updates.severity;
    await prisma.findingEvent.create({
      data: {
        findingId: finding.id,
        actorId: user.id,
        type: "SEVERITY_CHANGE",
        fromValue: finding.severity || finding.suggestedSeverity,
        toValue: updates.severity,
        comment: updates.comment || null,
      },
    });
  }

  if (updates.visibility && updates.visibility !== finding.visibility) {
    updateData.visibility = updates.visibility;
    await prisma.findingEvent.create({
      data: {
        findingId: finding.id,
        actorId: user.id,
        type: "VISIBILITY_CHANGE",
        fromValue: finding.visibility,
        toValue: updates.visibility,
        comment: updates.comment || null,
      },
    });
  }

  const updated = await prisma.finding.update({
    where: { id },
    data: updateData,
  });

  // Notify reporter
  await prisma.notification.create({
    data: {
      userId: finding.reporterId,
      title: `Finding ${finding.ref} updated`,
      message: `Status updated to ${updated.status} by Owner`,
      link: `/findings/${finding.ref}`,
    },
  });

  await createAuditLog({
    actorId: user.id,
    action: "FINDING_TRIAGE",
    resource: "Finding",
    resourceId: finding.id,
    ip: (req.headers["x-forwarded-for"] as string) || req.socket.remoteAddress,
    details: updates,
  });

  return res.json({ ok: true, finding: updated });
});

/**
 * POST /api/findings/:id/comments
 * Add comment to finding (encrypted with AES-256-GCM)
 */
findingsRouter.post("/:id/comments", requireActive, async (req: Request, res: Response) => {
  const user = req.user!;
  const id = req.params.id as string;

  const finding = await prisma.finding.findUnique({
    where: { id },
  });

  if (!finding || !can(user, "finding:comment", { finding })) {
    return res.status(404).json({ error: "Finding not found or unauthorized" });
  }

  const parsed = commentSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Validation failed" });
  }

  const inspection = inspectSecrets(parsed.data.body);
  if (!inspection.ok) {
    return res.status(422).json({ error: inspection.reason });
  }

  const bodyEncrypted = encryptField(parsed.data.body);

  const comment = await prisma.findingComment.create({
    data: {
      findingId: finding.id,
      authorId: user.id,
      bodyEncrypted,
    },
    include: {
      author: {
        select: {
          id: true,
          username: true,
          avatar: true,
          role: true,
          profile: { select: { displayName: true, bio: true, timezone: true, links: true } },
        },
      },
    },
  });

  // Notify the other party (reporter if owner commented, owner if reporter commented)
  const recipientId = user.id === finding.reporterId ? undefined : finding.reporterId;
  if (recipientId) {
    await prisma.notification.create({
      data: {
        userId: recipientId,
        title: `New note on ${finding.ref}`,
        message: `@${user.username} commented on ${finding.ref}`,
        link: `/findings/${finding.ref}`,
      },
    });
  }

  return res.status(201).json({
    id: comment.id,
    body: parsed.data.body,
    author: comment.author,
    createdAt: comment.createdAt,
  });
});

/**
 * POST /api/findings/upload
 * Screenshot upload endpoint (strips EXIF, restricts to images <= 5MB)
 */
findingsRouter.post("/upload", requireActive, upload.single("file"), async (req: Request, res: Response) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file provided" });
  }

  const result = await processAndSaveImage(req.file.buffer, req.file.originalname);
  if (!result.ok || !result.image) {
    return res.status(400).json({ error: result.error });
  }

  const altText = typeof req.body?.altText === "string" ? req.body.altText.slice(0, 200) : null;

  const attachment = await prisma.attachment.create({
    data: {
      uploaderId: req.user!.id,
      storedKey: result.image.storedKey,
      fileName: result.image.fileName,
      mimeType: result.image.mimeType,
      fileSize: result.image.size,
      altText,
    },
  });

  return res.status(201).json({
    id: attachment.id,
    storedKey: attachment.storedKey,
    url: result.image.url,
    fileName: attachment.fileName,
    fileSize: attachment.fileSize,
    mimeType: attachment.mimeType,
    altText: attachment.altText,
  });
});
