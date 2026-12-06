import { prisma } from "./db.js";
import { encryptField } from "../services/crypto.js";
import { env } from "../env.js";

async function main() {
  console.log("Seeding database...");

  // Clean existing data
  await prisma.auditLog.deleteMany({});
  await prisma.notification.deleteMany({});
  await prisma.announcement.deleteMany({});
  await prisma.subscription.deleteMany({});
  await prisma.reaction.deleteMany({});
  await prisma.message.deleteMany({});
  await prisma.channel.deleteMany({});
  await prisma.attachment.deleteMany({});
  await prisma.findingEvent.deleteMany({});
  await prisma.findingComment.deleteMany({});
  await prisma.finding.deleteMany({});
  await prisma.profile.deleteMany({});
  await prisma.session.deleteMany({});
  await prisma.user.deleteMany({});

  // 1. Owner
  const owner = await prisma.user.create({
    data: {
      discordId: env.OWNER_DISCORD_ID,
      username: "guild_owner",
      discriminator: "0001",
      avatar: "https://lh3.googleusercontent.com/aida-public/AB6AXuBCOKARoFQOV2cVlMVnxx7y5rtoC2UuaOvAgb8EslRWZwYoOgodS3jiC7g3IQ3JsjZd0fvW-WlBmTzsBOhvOB8WFzkpeuo1r--B6kdfbS4QzeRVaquTt-BLcs7Weq7AD796TLYdo4wF9Cr2sjsX-ARAHogQl7BkqR12H4qQsvIbHnpZWSsBTTHnMsLkmLT6Rqaeb7aMwaq-6BlFZNUWD4RwhWG9VGEpkML-3dmMkYSzt7jfEe40zwrUVQ",
      role: "OWNER",
      status: "ACTIVE",
      isOwner: true,
      profile: {
        create: {
          bio: "Guild Owner & Lead Architect. Overseeing external vulnerability triage.",
          timezone: "America/New_York",
          links: JSON.stringify([{ title: "GitHub", url: "https://github.com/atelier-lead" }]),
        },
      },
    },
  });

  // 2. Member A (Elena R.)
  const memberA = await prisma.user.create({
    data: {
      discordId: "111111111111111111",
      username: "elena_r",
      discriminator: "0002",
      avatar: "https://lh3.googleusercontent.com/aida-public/AB6AXuCCER7sbx1cwR6e068Sk4oB6yGE1UQ1qZa9toRERvbSlGjq8M_Y0XS7vqFibNHIhMI0RITjOHaBPNK9C0iT7p-kdnRuuYKc2Z5Gy83MwTiz1BIOtBngtEnUxt-4j7rpzalLM2GMitLlTw6E2NrxKyxAwTH60hpu3iNTqEPBmENkC5jBubtGiDelLHZS8WNWMZzDj-9AaexIhXXABmmN1OjPLztxgZf1ZGXKxfn_ZhyGai9VFr87dUtcQ",
      role: "MEMBER",
      status: "ACTIVE",
      isOwner: false,
      profile: {
        create: {
          bio: "Specializing in distributed database replication exploits and network vectors.",
          timezone: "Europe/London",
          links: JSON.stringify([{ title: "Research", url: "https://research.elena.dev" }]),
        },
      },
    },
  });

  // 3. Member B (Marcus C.)
  const memberB = await prisma.user.create({
    data: {
      discordId: "222222222222222222",
      username: "marcus_c",
      discriminator: "0003",
      avatar: "https://lh3.googleusercontent.com/aida-public/AB6AXuBSYmLIRUB5Erj-eSwG2sDQNdby7dBNH1fufw4L_AszRXDtDNorLwDfNl9Vn4pSf_LVNK-MK3YskwCz-2SWRFZduf7egLDV06TnGtTfE5wb6eJSkDFvbpc2LQVHBU-Q3H4LAEp9q2tvZLe-V8IhM5q86CX3BwpWTPNjVivrEx3eSZIj1UoB3uVfgOkfSkVVh_BayDj-4uYXRly4KkAsckhdbq7ftfr13FApqRkWFiqL_3HoosLm0gOwSw",
      role: "MEMBER",
      status: "ACTIVE",
      isOwner: false,
      profile: {
        create: {
          bio: "Kernel and protocol security research.",
          timezone: "Europe/Berlin",
          links: JSON.stringify([{ title: "Blog", url: "https://kernel.marcus.org" }]),
        },
      },
    },
  });

  // 4. Pending user
  await prisma.user.create({
    data: {
      discordId: "333333333333333333",
      username: "vance_studio",
      discriminator: "0004",
      avatar: "https://lh3.googleusercontent.com/aida-public/AB6AXuCjsy1GeXCkCNT-bn6tqqzX9ZETwAJhT142ycvqoDFeqIia45wyjnw_u5mXRdDaklr1RBUigy5orV_uaC0zpYcyzfJg6kFKosR4JT8fs8x0OSSNwBR1BQ4ZJhDgpseO9KMEVUcYqIjSHit010QSZ3BAxOh9bnV-ehI9-zQ_y74TN7PnLVk_AdHQKvVHOQNWdzhiZn6qmALJfnGUrUUvBrSR2AByBIkgi_UY2Ftia0_rIZv_HAVgAnw-BQ",
      role: "MEMBER",
      status: "PENDING",
      isOwner: false,
      profile: {
        create: {
          bio: "Awaiting owner verification.",
          timezone: "UTC",
        },
      },
    },
  });

  // 5. Suspended user
  await prisma.user.create({
    data: {
      discordId: "444444444444444444",
      username: "rogue_actor",
      discriminator: "0005",
      avatar: "",
      role: "MEMBER",
      status: "SUSPENDED",
      isOwner: false,
      profile: {
        create: {
          bio: "Access revoked.",
          timezone: "UTC",
        },
      },
    },
  });

  // Findings
  // Finding 1: Member A Private
  const findingA = await prisma.finding.create({
    data: {
      ref: "FND-0001",
      reporterId: memberA.id,
      title: "Unauthenticated read replica dumping in PostgreSQL Aurora cluster",
      target: "db-aurora-replica-04.partner-infra.net",
      targetType: "DATABASE",
      affectedAsset: "Port 5432 / walsender service",
      vulnType: "EXPOSED_DATABASE",
      suggestedSeverity: "CRITICAL",
      severity: "CRITICAL",
      status: "TRIAGED",
      visibility: "PRIVATE",
      summary:
        "The external AWS PostgreSQL Aurora 15.2 node inadvertently exposes native walsender service over public ingress. Unauthenticated clients can stream WAL records bypassing pg_hba rules.",
      stepsToReproduceEncrypted: encryptField(
        "1. Connect with TCP socket to port 5432 with replication=database startup packet.\n2. Server acknowledges without auth password challenge.\n3. Send IDENTIFY_SYSTEM and START_REPLICATION commands."
      ),
      impactEncrypted: encryptField(
        "Complete unauthorized dump of customer identifiers, hash salts, and transaction history."
      ),
      suggestedFixEncrypted: encryptField(
        "Enforce pg_hba.conf rules strictly on replication connections and close public ingress via AWS Security Group."
      ),
      tags: JSON.stringify(["POSTGRES", "AURORA", "REPLICATION"]),
    },
  });

  await prisma.findingEvent.create({
    data: {
      findingId: findingA.id,
      actorId: memberA.id,
      type: "CREATED",
      comment: "Initial vulnerability report filed.",
    },
  });

  await prisma.findingEvent.create({
    data: {
      findingId: findingA.id,
      actorId: owner.id,
      type: "STATUS_CHANGE",
      fromValue: "NEW",
      toValue: "TRIAGED",
      comment: "Confirmed reproduction on isolated staging instance.",
    },
  });

  await prisma.findingComment.create({
    data: {
      findingId: findingA.id,
      authorId: owner.id,
      bodyEncrypted: encryptField(
        "Excellent catch. Replicated locally with the supplied script. Escalating to the upstream infrastructure team."
      ),
    },
  });

  // Finding 2: Member B Private
  const findingB = await prisma.finding.create({
    data: {
      ref: "FND-0002",
      reporterId: memberB.id,
      title: "Redis cluster unauthenticated master command execution via debug eval",
      target: "cache-redis-shard-01.external-cloud.com",
      targetType: "DATABASE",
      affectedAsset: "Redis Sentinel port 6379",
      vulnType: "AUTH_BYPASS",
      suggestedSeverity: "HIGH",
      severity: "HIGH",
      status: "NEW",
      visibility: "PRIVATE",
      summary:
        "Redis cluster shard node running without requirepass flag allowing direct evaluation of custom Lua scripts.",
      stepsToReproduceEncrypted: encryptField(
        "1. Open netcat connection to port 6379.\n2. Issue EVAL command with malicious Lua script.\n3. Observe execution with redis privileges."
      ),
      impactEncrypted: encryptField(
        "Full read and write capabilities over the cached session tokens."
      ),
      suggestedFixEncrypted: encryptField(
        "Configure requirepass in redis.conf and bind strictly to private VPC interface."
      ),
      tags: JSON.stringify(["REDIS", "CACHE", "LUA"]),
    },
  });

  await prisma.findingEvent.create({
    data: {
      findingId: findingB.id,
      actorId: memberB.id,
      type: "CREATED",
      comment: "Submitted for initial triage.",
    },
  });

  // Finding 3: TEAM Visible Finding
  const findingTeam = await prisma.finding.create({
    data: {
      ref: "FND-0003",
      reporterId: memberA.id,
      title: "GraphQL schema introspection leaks partner administrative mutation endpoints",
      target: "api.partner-gateway.com",
      targetType: "API",
      affectedAsset: "GraphQL Gateway Endpoint",
      vulnType: "MISCONFIGURATION",
      suggestedSeverity: "MEDIUM",
      severity: "MEDIUM",
      status: "CONFIRMED",
      visibility: "TEAM",
      summary:
        "Production GraphQL endpoint has introspection enabled, exposing internal debugging types and batch mutations.",
      stepsToReproduceEncrypted: encryptField(
        "Send standard __schema introspection query via POST to /graphql."
      ),
      impactEncrypted: encryptField(
        "Facilitates recon and discovery of unreleased endpoints."
      ),
      suggestedFixEncrypted: encryptField(
        "Disable introspection in Apollo Server / Yoga configuration for production."
      ),
      tags: JSON.stringify(["GRAPHQL", "API", "SCHEMA"]),
    },
  });

  await prisma.findingEvent.create({
    data: {
      findingId: findingTeam.id,
      actorId: owner.id,
      type: "VISIBILITY_CHANGE",
      fromValue: "PRIVATE",
      toValue: "TEAM",
      comment: "Shared with team for knowledge base and collective review.",
    },
  });

  // Channels & Messages
  await prisma.channel.create({
    data: {
      slug: "general",
      name: "general",
      topic: "Guild collective discussions, research, and updates",
    },
  });

  const chShaders = await prisma.channel.create({
    data: {
      slug: "engine-shaders",
      name: "engine-shaders",
      topic: "GPU compute pipelines & shader optimizations",
    },
  });

  await prisma.channel.create({
    data: {
      slug: "vuln-triage",
      name: "vuln-triage",
      topic: "Coordination on active finding verifications and triage",
    },
  });

  await prisma.message.create({
    data: {
      channelId: chShaders.id,
      authorId: owner.id,
      content:
        "Latest shader benchmark completed. WGSL pass timing reduced by 14ms across AMD and Nvidia targets.",
    },
  });

  await prisma.message.create({
    data: {
      channelId: chShaders.id,
      authorId: memberA.id,
      content:
        "Great optimization. Also confirming replication stream bypass on FND-0001 is reproducible on our test harness.",
    },
  });

  await prisma.announcement.create({
    data: {
      authorId: owner.id,
      title: "Q4 External Security Audit Standards",
      content:
        "All findings must adhere strictly to the safe disclosure protocol. Remember: never paste unredacted database dumps, private keys or real customer credentials into the portal.",
      pinned: true,
    },
  });

  console.log("Seeding completed successfully.");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
