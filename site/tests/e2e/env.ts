import { readFileSync } from "node:fs";

/** Admin credentials come from the git-ignored .env.local, never from the test source. */
export function adminCreds(): { email: string; password: string } {
  const text = readFileSync(".env.local", "utf8");
  const get = (k: string) => new RegExp(`^${k}=(.*)$`, "m").exec(text)?.[1]?.trim() ?? "";
  return { email: get("ADMIN_EMAIL"), password: get("ADMIN_PASSWORD") };
}
