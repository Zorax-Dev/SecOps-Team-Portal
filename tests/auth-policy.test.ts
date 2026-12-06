import { describe, it, expect } from "vitest";
import { can } from "../server/policy";

describe("Authorization Policy can() tests per AGENTS.md §2 & §7", () => {
  const ownerUser = {
    id: "user-owner",
    role: "OWNER" as const,
    status: "ACTIVE" as const,
    isOwner: true,
  };

  const memberA = {
    id: "user-member-a",
    role: "MEMBER" as const,
    status: "ACTIVE" as const,
    isOwner: false,
  };

  const memberB = {
    id: "user-member-b",
    role: "MEMBER" as const,
    status: "ACTIVE" as const,
    isOwner: false,
  };

  const pendingUser = {
    id: "user-pending",
    role: "MEMBER" as const,
    status: "PENDING" as const,
    isOwner: false,
  };

  const suspendedUser = {
    id: "user-suspended",
    role: "MEMBER" as const,
    status: "SUSPENDED" as const,
    isOwner: false,
  };

  const privateFindingA = {
    id: "fnd-1",
    reporterId: "user-member-a",
    visibility: "PRIVATE" as const,
  };

  const teamFindingA = {
    id: "fnd-2",
    reporterId: "user-member-a",
    visibility: "TEAM" as const,
  };

  it("Anonymous user cannot perform any action", () => {
    expect(can(null, "finding:read", { finding: privateFindingA })).toBe(false);
    expect(can(null, "finding:create")).toBe(false);
    expect(can(null, "chat:read")).toBe(false);
    expect(can(null, "owner:manage")).toBe(false);
  });

  it("Pending user cannot read findings, chat, or create content", () => {
    expect(can(pendingUser, "finding:read", { finding: teamFindingA })).toBe(false);
    expect(can(pendingUser, "finding:create")).toBe(false);
    expect(can(pendingUser, "chat:read")).toBe(false);
    expect(can(pendingUser, "upload:create")).toBe(false);
  });

  it("Suspended user has zero privileges", () => {
    expect(can(suspendedUser, "finding:read", { finding: teamFindingA })).toBe(false);
    expect(can(suspendedUser, "chat:send")).toBe(false);
    expect(can(suspendedUser, "upload:create")).toBe(false);
  });

  it("Member A can read their own private finding", () => {
    expect(can(memberA, "finding:read", { finding: privateFindingA })).toBe(true);
  });

  it("Member B CANNOT read Member A's private finding (MANDATORY privacy per §2)", () => {
    expect(can(memberB, "finding:read", { finding: privateFindingA })).toBe(false);
  });

  it("Member B CAN read Member A's TEAM visible finding", () => {
    expect(can(memberB, "finding:read", { finding: teamFindingA })).toBe(true);
  });

  it("Member cannot perform owner actions or triage", () => {
    expect(can(memberA, "owner:manage")).toBe(false);
    expect(can(memberA, "finding:triage", { finding: teamFindingA })).toBe(false);
    expect(can(memberA, "announcement:create")).toBe(false);
  });

  it("Owner has universal permission to read, triage, and manage", () => {
    expect(can(ownerUser, "finding:read", { finding: privateFindingA })).toBe(true);
    expect(can(ownerUser, "finding:triage", { finding: privateFindingA })).toBe(true);
    expect(can(ownerUser, "owner:manage")).toBe(true);
    expect(can(ownerUser, "chat:manage")).toBe(true);
  });
});
