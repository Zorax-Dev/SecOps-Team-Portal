import { env } from "../env.js";

const DISCORD_API_BASE = "https://discord.com/api/v10";

export interface GuildMemberInfo {
  inGuild: boolean;
  roles: string[];
  isOwnerMatch: boolean;
}

/**
 * Verifies guild membership & roles using Discord REST API with Bot Token
 */
export async function verifyGuildMembership(discordUserId: string): Promise<GuildMemberInfo> {
  const isOwnerMatch = discordUserId === env.OWNER_DISCORD_ID;

  // If no guild ID is configured, allow owner or members directly
  if (!env.DISCORD_GUILD_ID) {
    return {
      inGuild: true,
      roles: [],
      isOwnerMatch,
    };
  }

  try {
    const res = await fetch(
      `${DISCORD_API_BASE}/guilds/${env.DISCORD_GUILD_ID}/members/${discordUserId}`,
      {
        headers: {
          Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`,
        },
      }
    );

    if (res.status === 404) {
      return { inGuild: false, roles: [], isOwnerMatch };
    }

    if (!res.ok) {
      console.error(`Discord API member check failed: ${res.status} ${res.statusText}`);
      // Fallback: If owner, allow pass
      return { inGuild: isOwnerMatch, roles: [], isOwnerMatch };
    }

    const data = await res.json();
    const roles: string[] = Array.isArray(data.roles) ? data.roles : [];

    return {
      inGuild: true,
      roles,
      isOwnerMatch,
    };
  } catch (error) {
    console.error("Error communicating with Discord REST API:", error);
    return { inGuild: isOwnerMatch, roles: [], isOwnerMatch };
  }
}
