import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { getCurrentUser } from "@/lib/auth";
import { buildBackupFile, cairoNow } from "@/lib/backup";
import { dumpSql, gzip } from "@/lib/backup-sql";
import { db } from "@/lib/db";
import { ensureBooted } from "@/lib/boot";
import { onWorkers } from "@/lib/runtime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** A full copy of the database for the admin to keep. The temporary files are removed once it is sent. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return new Response("Not allowed", { status: 403 });
  const headers = { "Content-Type": "application/gzip", "Cache-Control": "private, no-store" };
  if (onWorkers()) {
    await ensureBooted();
    const gz = await gzip(await dumpSql(await db()));
    return new Response(gz as unknown as BodyInit, { headers: { ...headers, "Content-Length": String(gz.length), "Content-Disposition": `attachment; filename="peak-${cairoNow().day}.sql.gz"` } });
  }
  const backup = await buildBackupFile();
  const stream = createReadStream(backup.gz);
  stream.on("close", () => void backup.discard());
  return new Response(Readable.toWeb(stream) as ReadableStream, {
    headers: { ...headers, "Content-Length": String(backup.size), "Content-Disposition": `attachment; filename="peak-${cairoNow().day}.db.gz"` },
  });
}
