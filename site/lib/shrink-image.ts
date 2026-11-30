/**
 * Runs in the browser. Turns a photo upright, shrinks it to at most `max` px on its long side and re-encodes it
 * as WebP (JPEG where WebP is not supported). Re-encoding drops all hidden data (camera, date, GPS location).
 * Returns the original file when the browser cannot read it, so the server can still decide.
 */
export async function shrinkImage(file: File, max = 1600, quality = 0.82): Promise<File> {
  if (!file.type.startsWith("image/") || typeof createImageBitmap !== "function") return file;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * scale));
    const h = Math.max(1, Math.round(bmp.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
    bmp.close?.();
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/webp", quality));
    const out = blob && blob.type === "image/webp" ? blob : await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", quality));
    if (!out) return file;
    const ext = out.type === "image/webp" ? ".webp" : ".jpg";
    return new File([out], file.name.replace(/\.[^.]+$/, "") + ext, { type: out.type });
  } catch {
    return file;
  }
}

/** A copy of the form data with every chosen image shrunk. */
export async function shrinkFormImages(data: FormData, max = 1600): Promise<FormData> {
  const out = new FormData();
  for (const [k, v] of data.entries()) out.append(k, v instanceof File && v.size > 0 && v.type.startsWith("image/") ? await shrinkImage(v, max) : v);
  return out;
}
