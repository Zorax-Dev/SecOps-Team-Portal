import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";

const BASE_URL = "http://localhost:3000";

describe("Findings Submission & Visibility API Matrix (AGENTS.md §2 & §3)", () => {
  const memberA = request.agent(BASE_URL);
  const memberB = request.agent(BASE_URL);
  const owner = request.agent(BASE_URL);

  beforeAll(async () => {
    const resA = await memberA.get("/__test/login?role=memberA").set("Accept", "application/json");
    expect(resA.status).toBe(200);

    const resB = await memberB.get("/__test/login?role=memberB").set("Accept", "application/json");
    expect(resB.status).toBe(200);

    const resOwner = await owner.get("/__test/login?role=owner").set("Accept", "application/json");
    expect(resOwner.status).toBe(200);
  });

  it("Member A can submit a finding with PRIVATE visibility (default)", async () => {
    const payload = {
      title: "Private SQL Injection in External Gateway",
      target: "gw-db.external-partner.org",
      targetType: "DATABASE",
      affectedAsset: "TCP port 5432 / query endpoint",
      vulnType: "SQL_INJECTION",
      suggestedSeverity: "CRITICAL",
      visibility: "PRIVATE",
      summary: "Blind Boolean SQL injection located in the legacy partner reporting endpoint.",
      stepsToReproduce: "1. Send curl payload with boolean test parameter ' AND 1=1--.",
      impact: "Arbitrary data extraction from the external reporting replica.",
      suggestedFix: "Use parameterized queries or prepared statements.",
      tags: ["sqli", "external-db"],
      authorizedConsent: true,
    };

    const res = await memberA.post("/api/findings").send(payload);

    expect(res.status).toBe(201);
    expect(res.body.ok).toBe(true);
    expect(res.body.finding).toBeDefined();
    expect(res.body.finding.ref).toMatch(/^FND-\d{4}$/);

    const ref = res.body.finding.ref;

    // Member A can read their own private finding
    const readA = await memberA.get(`/api/findings/${ref}`);
    expect(readA.status).toBe(200);
    expect(readA.body.visibility).toBe("PRIVATE");
    expect(readA.body.stepsToReproduce).toBe(payload.stepsToReproduce);

    // Owner can read Member A's private finding
    const readOwner = await owner.get(`/api/findings/${ref}`);
    expect(readOwner.status).toBe(200);
    expect(readOwner.body.visibility).toBe("PRIVATE");

    // Member B CANNOT read Member A's private finding (strictly 404 per AGENTS.md §2)
    const readB = await memberB.get(`/api/findings/${ref}`);
    expect(readB.status).toBe(404);
  });

  it("Member A can submit a finding with TEAM visibility", async () => {
    const payload = {
      title: "Team Broadcast: Unauthenticated Redis Cluster in Staging",
      target: "redis-cache.partner-cloud.internal",
      targetType: "DATABASE",
      affectedAsset: "Port 6379 unauthenticated ingress",
      vulnType: "EXPOSED_DATABASE",
      suggestedSeverity: "HIGH",
      visibility: "TEAM",
      summary: "Redis instance without requirepass exposed to adjacent VPC subnets.",
      stepsToReproduce: "1. redis-cli -h redis-cache.partner-cloud.internal ping -> PONG.",
      impact: "Cache poisoning and session token retrieval across team staging services.",
      suggestedFix: "Set requirepass and restrict security group rules.",
      tags: ["redis", "unauth", "team-intel"],
      authorizedConsent: true,
    };

    const res = await memberA.post("/api/findings").send(payload);

    expect(res.status).toBe(201);
    expect(res.body.ok).toBe(true);
    const ref = res.body.finding.ref;

    // Member A can read it
    const readA = await memberA.get(`/api/findings/${ref}`);
    expect(readA.status).toBe(200);
    expect(readA.body.visibility).toBe("TEAM");

    // Member B CAN ALSO read it because visibility is TEAM
    const readB = await memberB.get(`/api/findings/${ref}`);
    expect(readB.status).toBe(200);
    expect(readB.body.visibility).toBe("TEAM");
    expect(readB.body.title).toBe(payload.title);
  });

  it("Rejects finding submission if authorizedConsent is missing or false", async () => {
    const payload = {
      title: "Unauthorized test disclosure",
      target: "target.com",
      targetType: "WEB_APP",
      affectedAsset: "port 443",
      vulnType: "XSS",
      suggestedSeverity: "LOW",
      summary: "Short abstract of test finding.",
      stepsToReproduce: "Step 1, step 2, step 3.",
      impact: "Low impact alert box.",
      authorizedConsent: false,
    };

    const res = await memberA.post("/api/findings").send(payload);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Validation failed");
  });
});
