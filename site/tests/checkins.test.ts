// @vitest-environment node
import { test, expect, describe } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { changes, checkCheckin, isDue, isEmpty, weekOf } from "@/lib/checkins";

const dir = mkdtempSync(join(tmpdir(), "peak-checkin-"));
process.env.PEAK_DB_URL = "file:" + join(dir, "test.db").replace(/\\/g, "/");
process.env.UPLOAD_DIR = join(dir, "uploads");
const repo = await import("@/lib/checkins-repo");
const { storePrivatePhoto, stripImageMetadata } = await import("@/lib/photos");
const { getMedia } = await import("@/lib/repo");
const { files } = await import("@/lib/storage");

const get = (o: Record<string, string>) => (k: string) => o[k];

describe("check-in rules", () => {
  test("weeks start on Monday", () => {
    expect(weekOf("2026-10-23")).toBe("2026-10-19"); // Friday
    expect(weekOf("2026-10-19")).toBe("2026-10-19");
    expect(weekOf("2026-10-25")).toBe("2026-10-19"); // Sunday
    expect(isDue("2026-10-19", "2026-10-25")).toBe(false);
    expect(isDue("2026-10-19", "2026-10-26")).toBe(true);
    expect(isDue(undefined, "2026-10-26")).toBe(true);
  });
  test("numbers are optional but checked; commas work", () => {
    const ok = checkCheckin(get({ weightKg: "72,4", waistCm: "81", sleepHours: "7.5", energy: "4", notes: " Good week " }));
    expect(ok).toEqual({ ok: true, data: { weightKg: 72.4, waistCm: 81, sleepHours: 7.5, energy: 4, notes: "Good week" } });
    expect(checkCheckin(get({ weightKg: "7", energy: "9", armCm: "x" }))).toEqual({ ok: false, errors: ["weightKg", "armCm", "energy"] });
    expect(isEmpty({ notes: "" }, 0)).toBe(true);
    expect(isEmpty({ notes: "" }, 1)).toBe(false);
  });
  test("changes since last time and since the start", () => {
    const c = changes(
      [
        { week: "2026-10-19", weightKg: 72, notes: "" },
        { week: "2026-10-05", weightKg: 75, notes: "" },
        { week: "2026-10-12", notes: "" },
      ],
      "weightKg",
    )!;
    expect(c).toMatchObject({ last: 72, sincePrevious: -3, sinceStart: -3 });
    expect(c.points.map((p) => p.week)).toEqual(["2026-10-05", "2026-10-19"]);
    expect(changes([{ week: "2026-10-19", notes: "" }], "waistCm")).toBeNull();
  });
});

describe("photos and storage", () => {
  test("photos are stored without hidden data, and only the owner's check-in holds them", async () => {
    const jpeg = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: "#888" } })
      .jpeg()
      .withMetadata({ exif: { IFD0: { Make: "PhoneCo", Artist: "Someone" } } })
      .toBuffer();
    expect((await sharp(jpeg).metadata()).exif).toBeTruthy();
    const stored = (await storePrivatePhoto(new Uint8Array(jpeg), 31, "front"))!;
    const media = (await getMedia(stored.mediaId))!;
    // the browser shrinks photos before sending; the server keeps the picture and drops its hidden data
    expect(media).toMatchObject({ kind: "checkin", mime: "image/jpeg" });
    const chunks: Buffer[] = [];
    for await (const c of (await files().open(media.storageKey)).stream) chunks.push(c as Buffer);
    const meta = await sharp(Buffer.concat(chunks)).metadata();
    expect(meta.width).toBe(3000);
    expect(meta.exif).toBeUndefined();
    // PNG text chunks and WebP EXIF are dropped too
    const png = await sharp({ create: { width: 20, height: 10, channels: 3, background: "#123" } }).png().withMetadata({ exif: { IFD0: { Artist: "Someone" } } }).toBuffer();
    const webp = await sharp({ create: { width: 20, height: 10, channels: 3, background: "#123" } }).webp().withMetadata({ exif: { IFD0: { Artist: "Someone" } } }).toBuffer();
    for (const img of [png, webp]) {
      const clean = stripImageMetadata(new Uint8Array(img))!;
      const m = await sharp(Buffer.from(clean.bytes)).metadata();
      expect(m.width).toBe(20);
      expect(m.exif).toBeUndefined();
    }
    expect(await storePrivatePhoto(new TextEncoder().encode("not an image"), 31, "x")).toBeNull();

    const week = "2026-10-19";
    const first = await repo.saveCheckin(31, week, { weightKg: 80, notes: "" }, [{ mediaId: stored.mediaId, pose: "front" }]);
    expect(first.replaced).toEqual([]);
    expect(await repo.photoOwner(stored.mediaId)).toBe(31);
    // the same week again: numbers update, a new front photo replaces the old one
    const again = await repo.saveCheckin(31, week, { weightKg: 79.5, notes: "" }, [{ mediaId: 999, pose: "front" }]);
    expect(again.replaced).toEqual([stored.mediaId]);
    expect(again.checkin.photos).toEqual([{ mediaId: 999, pose: "front" }]);
    expect(again.checkin.weightKg).toBe(79.5);
    expect(await repo.listCheckins(31)).toHaveLength(1);

    expect(await repo.removeCheckinPhoto(32, 999)).toBe(false); // not their photo
    expect(await repo.removeCheckinPhoto(31, 999)).toBe(true);
    expect(await repo.photoOwner(999)).toBeUndefined();

    await repo.replyToCheckin(again.checkin.id, 7, "Great progress.");
    const replied = (await repo.getCheckin(again.checkin.id))!;
    expect(replied.reply).toBe("Great progress.");
    expect(replied.repliedAt).toBeTruthy();
  });
});
