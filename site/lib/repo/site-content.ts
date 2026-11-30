import { one, run } from "./shared";

export async function listSiteText(locale: string): Promise<{ key: string; value: string }[]> {
  return (await run("SELECT key, value FROM site_text WHERE locale = ?", [locale])).rows.map((r) => ({ key: String(r.key), value: String(r.value) }));
}

/** Saves one text override. An empty value removes it, so the default text shows again. */
export async function setSiteText(locale: string, key: string, value: string) {
  if (value.trim() === "") await run("DELETE FROM site_text WHERE locale = ? AND key = ?", [locale, key]);
  else await run("INSERT INTO site_text (locale, key, value) VALUES (?, ?, ?) ON CONFLICT(locale, key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP", [locale, key, value]);
}

export async function getCollectionJson(name: string): Promise<unknown[] | undefined> {
  const r = await one("SELECT json FROM site_collections WHERE name = ?", [name]);
  return r ? (JSON.parse(String(r.json)) as unknown[]) : undefined;
}

export async function saveCollectionJson(name: string, items: unknown[]) {
  await run("INSERT INTO site_collections (name, json) VALUES (?, ?) ON CONFLICT(name) DO UPDATE SET json = excluded.json, updated_at = CURRENT_TIMESTAMP", [name, JSON.stringify(items)]);
}

export async function resetCollection(name: string) {
  await run("DELETE FROM site_collections WHERE name = ?", [name]);
}
