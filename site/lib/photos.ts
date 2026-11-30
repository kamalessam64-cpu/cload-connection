import { Readable } from "node:stream";
import sharp from "sharp";
import { createMedia } from "./repo";
import { files } from "./storage";

/**
 * Stores a private progress photo. The image is turned upright, shrunk to at most 1600 px and saved as WebP.
 * Re-encoding drops all hidden data in the original file (camera, date and GPS location).
 * Returns null when the file is not a readable image.
 */
export async function storePrivatePhoto(bytes: Uint8Array, ownerId: number, name: string): Promise<{ mediaId: number } | null> {
  let out: Buffer;
  try {
    const img = sharp(bytes, { limitInputPixels: 50_000_000 });
    const meta = await img.metadata();
    if (!meta.width || !meta.height || !["jpeg", "png", "webp", "heif", "avif"].includes(meta.format ?? "")) return null;
    out = await img.rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  } catch {
    return null;
  }
  const { key, size } = await files().put(Readable.from(out), { ext: ".webp", contentType: "image/webp", maxBytes: 8 * 1024 * 1024 });
  const media = await createMedia({ kind: "checkin", originalName: `${name}.webp`, mime: "image/webp", size, storageKey: key, createdBy: ownerId });
  return { mediaId: media.id };
}
