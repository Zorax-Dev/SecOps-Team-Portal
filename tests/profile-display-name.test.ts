import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";

const BASE_URL = "http://localhost:3000";

describe("Profile Display Name & Chat Popout API Matrix", () => {
  const memberA = request.agent(BASE_URL);

  beforeAll(async () => {
    const resA = await memberA.get("/__test/login?role=memberA").set("Accept", "application/json");
    expect(resA.status).toBe(200);
  });

  it("Member A can update their profile with a custom Display Name", async () => {
    const updateRes = await memberA.patch("/api/users/me").send({
      displayName: "SAVAGE",
      bio: "Protocol researcher & exploit analyst.",
    });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.profile).toBeDefined();
    expect(updateRes.body.profile.displayName).toBe("SAVAGE");

    // Verify GET /api/users/elena_r returns the updated displayName
    const profileRes = await memberA.get("/api/users/elena_r");
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.user.profile.displayName).toBe("SAVAGE");
  });

  it("Chat message author includes profile with displayName", async () => {
    // Send message as member A
    const msgRes = await memberA.post("/api/chat/channels/general/messages").send({
      content: "Transmission test with custom display name.",
    });

    expect(msgRes.status).toBe(201);
    expect(msgRes.body.message).toBeDefined();
    expect(msgRes.body.message.author).toBeDefined();
    expect(msgRes.body.message.author.profile).toBeDefined();
    expect(msgRes.body.message.author.profile.displayName).toBe("SAVAGE");

    // Fetch messages from channel
    const listRes = await memberA.get("/api/chat/channels/general/messages");
    expect(listRes.status).toBe(200);
    const sentMsg = listRes.body.messages.find((m: any) => m.id === msgRes.body.message.id);
    expect(sentMsg).toBeDefined();
    expect(sentMsg.author.profile.displayName).toBe("SAVAGE");
  });

  it("Member A can set Affiliated Links in their profile", async () => {
    const testLinks = [
      { title: "Myself", url: "https://guns.lol/besavage" },
      { title: "SAVAGE", url: "https://discord.gg/besavage" },
    ];

    const updateRes = await memberA.patch("/api/users/me").send({
      links: testLinks,
    });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.profile.links).toBeDefined();
    const parsedLinks = JSON.parse(updateRes.body.profile.links);
    expect(parsedLinks).toHaveLength(2);
    expect(parsedLinks[0].title).toBe("Myself");
    expect(parsedLinks[0].url).toBe("https://guns.lol/besavage");

    // Verify GET /api/users/elena_r returns the links
    const profileRes = await memberA.get("/api/users/elena_r");
    expect(profileRes.status).toBe(200);
    const fetchedLinks = JSON.parse(profileRes.body.user.profile.links);
    expect(fetchedLinks).toHaveLength(2);
    expect(fetchedLinks[1].title).toBe("SAVAGE");
  });

  it("Rejects non-HTTPS links in profile edit (Security §7)", async () => {
    const insecureLinks = [
      { title: "Insecure Link", url: "http://insecure-site.com" },
    ];

    const res = await memberA.patch("/api/users/me").send({
      links: insecureLinks,
    });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Validation failed");
  });
});
