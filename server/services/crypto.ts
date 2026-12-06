import * as crypto from "node:crypto";
import { env } from "../env.js";

const ALGORITHM = "aes-256-gcm";
const KEY = Buffer.from(env.FINDINGS_ENCRYPTION_KEY, "hex");

export interface EncryptedPayload {
  v: number; // version
  iv: string; // hex
  tag: string; // hex
  data: string; // hex
}

/**
 * Encrypt sensitive fields with AES-256-GCM.
 */
export function encryptField(plainText: string): string {
  if (!plainText) return "";
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
  let encrypted = cipher.update(plainText, "utf8", "hex");
  encrypted += cipher.final("hex");
  const tag = cipher.getAuthTag().toString("hex");

  const payload: EncryptedPayload = {
    v: 1,
    iv: iv.toString("hex"),
    tag,
    data: encrypted,
  };

  return Buffer.from(JSON.stringify(payload)).toString("base64");
}

/**
 * Decrypt AES-256-GCM encrypted field.
 */
export function decryptField(cipherBase64: string): string {
  if (!cipherBase64) return "";
  try {
    const raw = Buffer.from(cipherBase64, "base64").toString("utf8");
    const payload: EncryptedPayload = JSON.parse(raw);
    const iv = Buffer.from(payload.iv, "hex");
    const tag = Buffer.from(payload.tag, "hex");
    const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
    decipher.setAuthTag(tag);
    let decrypted = decipher.update(payload.data, "hex", "utf8");
    decrypted += decipher.final("utf8");
    return decrypted;
  } catch (err) {
    console.error("Decryption failure:", err);
    return "[DECRYPTION_ERROR]";
  }
}

/**
 * Hash session tokens with SHA-256 for secure DB lookup
 */
export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

/**
 * Generate cryptographically secure random session token
 */
export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

/**
 * Secret & PII inspection guard (AGENTS.md §3 & §7)
 * Rejects private keys, cloud tokens, database strings with passwords
 */
export function inspectSecrets(text: string): { ok: boolean; reason?: string } {
  if (!text) return { ok: true };

  // AWS Access Key ID
  if (/AKIA[0-9A-Z]{16}/.test(text)) {
    return { ok: false, reason: "Detected clear AWS Access Key. Please redact before submitting." };
  }

  // RSA / OpenSSH Private Keys
  if (/-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/.test(text)) {
    return { ok: false, reason: "Detected raw private cryptographic key. Never paste real private keys; please redact." };
  }

  // Database Connection URL with password
  if (/(?:postgres|postgresql|mysql|mongodb|redis):\/\/[a-zA-Z0-9_\-\.]+:[^@\s]+@/.test(text)) {
    return { ok: false, reason: "Detected database connection string containing plaintext credentials. Please redact username/password." };
  }

  // Discord Bot Token pattern
  if (/[MN][A-Za-z\d]{23,26}\.[\w-]{6}\.[\w-]{27,38}/.test(text)) {
    return { ok: false, reason: "Detected Discord Bot Token format. Please redact credentials." };
  }

  // Generic Bearer / API Secret patterns
  if (/(?:sk_live_|ghp_|gho_|xoxb-|xoxp-)[0-9a-zA-Z]{20,}/.test(text)) {
    return { ok: false, reason: "Detected live API token or secret. Please redact token." };
  }

  return { ok: true };
}
