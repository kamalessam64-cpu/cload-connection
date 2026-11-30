/** What the admin may upload, and how big. Shared by the normal and the direct (browser to R2) upload. */
export const UPLOAD_KINDS = {
  video: { mime: /^video\//, maxMb: Number(process.env.MAX_VIDEO_MB ?? 4096) },
  image: { mime: /^image\//, maxMb: 20 },
  file: { mime: /^(application|text|image)\//, maxMb: 200 },
} as const;

export type UploadKind = keyof typeof UPLOAD_KINDS;

export const isUploadKind = (k: unknown): k is UploadKind => typeof k === "string" && Object.prototype.hasOwnProperty.call(UPLOAD_KINDS, k);

/** A file name safe to show and store: letters, digits, spaces, dots, dashes and underscores only. */
export const cleanFileName = (raw: string, fallback = "upload") =>
  raw.replace(/[^\p{L}\p{N} ._()-]/gu, "").replace(/^\.+/, "").slice(0, 160) || fallback;
