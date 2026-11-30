import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { getCurrentUser } from "@/lib/auth";
import { buildBackupFile, cairoNow } from "@/lib/backup";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** A full copy of the database for the admin to keep. The temporary files are removed once it is sent. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return new Response("Not allowed", { status: 403 });
  const backup = await buildBackupFile();
  const stream = createReadStream(backup.gz);
  stream.on("close", () => void backup.discard());
  return new Response(Readable.toWeb(stream) as ReadableStream, {
    headers: {
      "Content-Type": "application/gzip",
      "Content-Length": String(backup.size),
      "Content-Disposition": `attachment; filename="peak-${cairoNow().day}.db.gz"`,
      "Cache-Control": "private, no-store",
    },
  });
}
