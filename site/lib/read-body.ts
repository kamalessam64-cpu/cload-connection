/**
 * Reads a request body but stops at maxBytes, so an oversized request cannot fill the server's memory.
 * The size header is only a shortcut: a request can leave it out, so the bytes are counted as they arrive.
 * Returns null when the body is too large or breaks off.
 */
export async function readBody(req: Request, maxBytes: number): Promise<Uint8Array | null> {
  if (Number(req.headers.get("content-length") ?? 0) > maxBytes) return null;
  if (!req.body) return new Uint8Array();
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return null;
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.byteLength;
  }
  return out;
}

/** A multipart form, with the same size limit. Null when too large or not a readable form. */
export async function readForm(req: Request, maxBytes: number): Promise<FormData | null> {
  const bytes = await readBody(req, maxBytes);
  if (!bytes) return null;
  try {
    return await new Response(bytes as BodyInit, { headers: { "content-type": req.headers.get("content-type") ?? "" } }).formData();
  } catch {
    return null;
  }
}
