import type { InValue, Row } from "@libsql/client";
import { ensureBooted } from "../boot";
import { db } from "../db";

/** Small helpers every data file uses. */
export const num = (v: unknown) => (v === null || v === undefined ? undefined : Number(v));
export const str = (v: unknown) => (v === null || v === undefined ? undefined : String(v));

export async function run(sql: string, args: InValue[] = []) {
  await ensureBooted();
  return (await db()).execute({ sql, args });
}

export async function one(sql: string, args: InValue[] = []): Promise<Row | undefined> {
  return (await run(sql, args)).rows[0];
}
