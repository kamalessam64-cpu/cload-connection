// @vitest-environment node
import { test, expect, describe } from "vitest";
import { checkinMail, replyMail, sendCoachingMail } from "@/lib/coaching-email";

describe("check-in emails", () => {
  test("the coach gets a name and links only, in Arabic and English", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://peak.example/";
    const m = checkinMail("coach@example.com", "Sara\nClient <x>", 42);
    expect(m.to).toBe("coach@example.com");
    expect(m.subject).toContain("Sara Client");
    expect(m.subject).not.toMatch(/[\n<>]/);
    expect(m.text).toContain("https://peak.example/ar/coach/clients/42/checkins");
    expect(m.text).toContain("https://peak.example/en/coach/clients/42/checkins");
    expect(m.text).toContain("متابعته الأسبوعية");
  });
  test("the client gets the coach's name and a link, never the reply itself", () => {
    const m = replyMail("client@example.com", "Mona Coach");
    expect(m.text).toContain("/en/train/checkin");
    expect(m.text).toContain("/ar/train/checkin");
    // no digits other than those in the links (no weights, measurements or dates)
    expect(m.text.replace(/https?:\/\/\S+/g, "")).not.toMatch(/\d/);
  });
  test("without an email key nothing is sent and nothing breaks", async () => {
    delete process.env.RESEND_API_KEY;
    expect(await sendCoachingMail(replyMail("client@example.com", "Mona"))).toBe(false);
  });
});
