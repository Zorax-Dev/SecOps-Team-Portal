import type { User, Finding } from "@prisma/client";

export type Action =
  | "finding:create"
  | "finding:read"
  | "finding:update"
  | "finding:delete"
  | "finding:triage"
  | "finding:comment"
  | "chat:read"
  | "chat:send"
  | "chat:manage"
  | "profile:view"
  | "profile:edit"
  | "owner:manage"
  | "announcement:create"
  | "upload:create";

export interface ResourceContext {
  finding?: Partial<Finding> | null;
  targetUserId?: string;
}

/**
 * Universal authorization function: can(user, action, resource?)
 * Single source of truth across all routes and realtime events.
 */
export function can(
  user: (Pick<User, "id" | "role" | "status" | "isOwner"> & { discordId?: string }) | null | undefined,
  action: Action,
  context?: ResourceContext
): boolean {
  // Anonymous users have no privileges
  if (!user) return false;

  const isOwner = user.role === "OWNER" || user.isOwner;
  const isActive = user.status === "ACTIVE";

  // Pending, suspended or rejected users can only check their own status and logout
  if (!isActive && !isOwner) {
    return false;
  }

  // Owner can do everything
  if (isOwner) {
    return true;
  }

  // Regular Active Members
  switch (action) {
    case "finding:create":
    case "upload:create":
      return isActive;

    case "finding:read": {
      if (!context?.finding) return false;
      // Member can read their own finding
      if (context.finding.reporterId === user.id) return true;
      // Member can read TEAM visible findings
      if (context.finding.visibility === "TEAM") return true;
      // Private findings of other members return false (triggers 404 per §2)
      return false;
    }

    case "finding:update": {
      if (!context?.finding) return false;
      return context.finding.reporterId === user.id && isActive;
    }

    case "finding:comment": {
      if (!context?.finding) return false;
      // Reporter can comment on own, or active members on TEAM visible findings
      return (
        context.finding.reporterId === user.id ||
        (context.finding.visibility === "TEAM" && isActive)
      );
    }

    case "finding:delete":
    case "finding:triage":
    case "owner:manage":
    case "announcement:create":
    case "chat:manage":
      // Restricted to Owner only
      return false;

    case "chat:read":
    case "chat:send":
      return isActive;

    case "profile:view":
      return isActive;

    case "profile:edit":
      return context?.targetUserId === user.id;

    default:
      return false;
  }
}
