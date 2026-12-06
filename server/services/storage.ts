import multer from "multer";
import sharp from "sharp";
import { fileTypeFromBuffer } from "file-type";
import path from "node:path";
import fs from "node:fs/promises";
import crypto from "node:crypto";

const UPLOAD_DIR = path.resolve(process.cwd(), "public/images/uploads");

// Ensure upload directory exists
await fs.mkdir(UPLOAD_DIR, { recursive: true });

// Max file size: 5 MB
export const MAX_FILE_SIZE = 5 * 1024 * 1024;
// Allowed MIME types: no SVG
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 6, // max 6 screenshots per post
  },
});

export interface ProcessedImage {
  storedKey: string;
  url: string;
  fileName: string;
  mimeType: string;
  size: number;
}

/**
 * Validates file magic bytes and re-encodes image with Sharp to strip EXIF metadata
 */
export async function processAndSaveImage(
  buffer: Buffer,
  originalName: string
): Promise<{ ok: boolean; image?: ProcessedImage; error?: string }> {
  try {
    // 1. Verify magic bytes
    const detected = await fileTypeFromBuffer(buffer);
    if (!detected || !ALLOWED_MIME_TYPES.includes(detected.mime)) {
      return {
        ok: false,
        error: "Invalid file type. Only JPEG, PNG, WEBP, and GIF images are allowed. SVGs are rejected.",
      };
    }

    // 2. Random key
    const randomKey = crypto.randomBytes(16).toString("hex");
    let ext = detected.ext;
    let mimeType = detected.mime;
    let processedBuffer: Buffer;

    // 3. Re-encode with sharp (strips EXIF, normalizes pixels)
    if (detected.mime === "image/gif") {
      // For GIF, re-encode or save
      processedBuffer = buffer;
    } else {
      ext = "webp";
      mimeType = "image/webp";
      processedBuffer = await sharp(buffer)
        .rotate() // auto-orient based on EXIF before stripping
        .resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 85 })
        .toBuffer();
    }

    const fileName = `${randomKey}.${ext}`;
    const filePath = path.join(UPLOAD_DIR, fileName);
    await fs.writeFile(filePath, processedBuffer);

    return {
      ok: true,
      image: {
        storedKey: randomKey,
        url: `/images/uploads/${fileName}`,
        fileName: originalName.slice(0, 100),
        mimeType,
        size: processedBuffer.length,
      },
    };
  } catch (error) {
    console.error("Image processing error:", error);
    return { ok: false, error: "Failed to process image attachment" };
  }
}
