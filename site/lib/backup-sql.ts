import type { Client, InValue } from "@libsql/client";

/**
 * A database backup as plain SQL (CREATE and INSERT statements), built without touching disk, so it works on
 * Cloudflare Workers. Restore with: gunzip peak-DAY.sql.gz && turso db shell NEW-DB < peak-DAY.sql
 */
const quoted = (name: unknown) => `"${String(name).replace(/"/g, '""')}"`;

function literal(v: InValue | unknown): string {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "NULL";
  if (typeof v === "bigint") return v.toString();
  if (typeof v === "boolean") return v ? "1" : "0";
  if (v instanceof ArrayBuffer || ArrayBuffer.isView(v)) {
    const bytes = v instanceof ArrayBuffer ? new Uint8Array(v) : new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
    return `X'${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}'`;
  }
  return `'${String(v).replace(/'/g, "''")}'`;
}

const PAGE = 500;

export async function dumpSql(source: Client): Promise<string> {
  const out: string[] = ["PRAGMA foreign_keys=OFF;", "BEGIN TRANSACTION;"];
  const objects = (
    await source.execute("SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'libsql_%' AND name NOT LIKE '_litestream_%' AND name NOT LIKE '_cf_%'")
  ).rows;
  for (const table of objects.filter((o) => o.type === "table")) {
    out.push(`${String(table.sql)};`);
    let last = -1;
    for (;;) {
      const page = await source.execute({ sql: `SELECT rowid AS __rowid, * FROM ${quoted(table.name)} WHERE rowid > ? ORDER BY rowid LIMIT ${PAGE}`, args: [last] });
      if (page.rows.length === 0) break;
      const cols = page.columns.slice(1).map(quoted).join(",");
      for (const row of page.rows) out.push(`INSERT INTO ${quoted(table.name)} (${cols}) VALUES (${page.columns.slice(1).map((_, i) => literal(row[i + 1])).join(",")});`);
      last = Number(page.rows[page.rows.length - 1][0]);
    }
  }
  for (const other of objects.filter((o) => o.type !== "table")) out.push(`${String(other.sql)};`);
  out.push("COMMIT;");
  return out.join("\n") + "\n";
}

export async function gzip(text: string): Promise<Uint8Array> {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
