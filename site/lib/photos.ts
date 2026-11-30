import { Readable } from "node:stream";
import { createMedia } from "./repo";
import { files } from "./storage";

/**
 * Hidden data removal for photos, without native image libraries (so it also runs on Cloudflare Workers).
 * The browser already shrinks the photo to at most 1600 px and re-encodes it, which drops camera, date and GPS
 * data; this is the server-side safety net for a file that skipped that step. It keeps only the parts of the
 * file needed to show the picture and drops every metadata block (EXIF, XMP, IPTC, comments, text chunks).
 */
export type ImageKind = "jpeg" | "png" | "webp";

export function imageKind(b: Uint8Array): ImageKind | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (b.length > 12 && String.fromCharCode(...b.subarray(0, 4)) === "RIFF" && String.fromCharCode(...b.subarray(8, 12)) === "WEBP") return "webp";
  return null;
}

function stripJpeg(b: Uint8Array): Uint8Array | null {
  const out: Uint8Array[] = [b.subarray(0, 2)];
  let i = 2;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1];
    if (marker === 0xda) {
      out.push(b.subarray(i)); // start of scan: the picture data runs to the end of the file
      return concat(out);
    }
    const len = (b[i + 2] << 8) | b[i + 3];
    if (len < 2 || i + 2 + len > b.length) return null;
    // APP1..APP15 (EXIF, XMP, IPTC, ICC...) and COM hold hidden data; APP0 (JFIF) and APP14 (Adobe colour) are kept
    const drop = (marker >= 0xe1 && marker <= 0xef && marker !== 0xee) || marker === 0xfe;
    if (!drop) out.push(b.subarray(i, i + 2 + len));
    i += 2 + len;
  }
  return null;
}

function stripPng(b: Uint8Array): Uint8Array | null {
  const keep = new Set(["IHDR", "PLTE", "IDAT", "IEND", "tRNS", "gAMA", "cHRM", "sRGB", "pHYs", "acTL", "fcTL", "fdAT"]);
  const out: Uint8Array[] = [b.subarray(0, 8)];
  let i = 8;
  while (i + 12 <= b.length) {
    const len = ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
    const type = String.fromCharCode(...b.subarray(i + 4, i + 8));
    const end = i + 12 + len;
    if (end > b.length) return null;
    if (keep.has(type)) out.push(b.subarray(i, end));
    i = end;
    if (type === "IEND") return concat(out);
  }
  return null;
}

function stripWebp(b: Uint8Array): Uint8Array | null {
  const chunks: Uint8Array[] = [];
  let i = 12;
  while (i + 8 <= b.length) {
    const type = String.fromCharCode(...b.subarray(i, i + 4));
    const len = b[i + 4] | (b[i + 5] << 8) | (b[i + 6] << 16) | ((b[i + 7] << 24) >>> 0);
    const end = i + 8 + len + (len % 2);
    if (i + 8 + len > b.length) return null;
    if (type !== "EXIF" && type !== "XMP ") {
      const c = b.slice(i, Math.min(end, b.length));
      // the extended header says whether EXIF/XMP follow: clear those two flags
      if (type === "VP8X") c[8] &= ~0x0c;
      chunks.push(c);
    }
    i = end;
  }
  const body = concat(chunks);
  const head = new Uint8Array(12);
  head.set(b.subarray(0, 4));
  new DataView(head.buffer).setUint32(4, body.length + 4, true);
  head.set(b.subarray(8, 12), 8);
  return concat([head, body]);
}

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

/** The same picture with every metadata block removed, or null when the file is not a readable JPEG, PNG or WebP. */
export function stripImageMetadata(b: Uint8Array): { bytes: Uint8Array; kind: ImageKind } | null {
  const kind = imageKind(b);
  if (!kind) return null;
  const bytes = kind === "jpeg" ? stripJpeg(b) : kind === "png" ? stripPng(b) : stripWebp(b);
  return bytes ? { bytes, kind } : null;
}

const EXT = { jpeg: ".jpg", png: ".png", webp: ".webp" } as const;
const MIME = { jpeg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;

/**
 * Stores a private progress photo with its hidden data removed (camera, date and GPS location).
 * Returns null when the file is not a readable image.
 */
export async function storePrivatePhoto(bytes: Uint8Array, ownerId: number, name: string): Promise<{ mediaId: number } | null> {
  const clean = stripImageMetadata(bytes);
  if (!clean) return null;
  const { kind } = clean;
  const { key, size } = await files().put(Readable.from(Buffer.from(clean.bytes)), { ext: EXT[kind], contentType: MIME[kind], maxBytes: 12 * 1024 * 1024, length: clean.bytes.length });
  const media = await createMedia({ kind: "checkin", originalName: `${name}${EXT[kind]}`, mime: MIME[kind], size, storageKey: key, createdBy: ownerId });
  return { mediaId: media.id };
}
