// @vitest-environment node
import { describe, expect, test } from "vitest";
import { cleanPath, cleanPhone, csvCell, cvType, deviceOf, isBot, referrerHost, toCsv, visitorId } from "@/lib/people";

describe("phone numbers", () => {
  test("accepts local and international numbers and keeps digits only", () => {
    expect(cleanPhone("+20 100 123 4567")).toBe("+201001234567");
    expect(cleanPhone("0100-123-4567")).toBe("01001234567");
    expect(cleanPhone("(010) 0123 4567")).toBe("01001234567");
  });
  test("rejects letters, too short and too long", () => {
    expect(cleanPhone("call me")).toBeNull();
    expect(cleanPhone("12345")).toBeNull();
    expect(cleanPhone("+1234567890123456")).toBeNull();
    expect(cleanPhone("")).toBeNull();
  });
});

describe("CSV export", () => {
  test("quotes cells and neutralises spreadsheet formulas", () => {
    expect(csvCell('He said "hi"')).toBe('"He said ""hi"""');
    expect(csvCell("=HYPERLINK(1)")).toBe(`"'=HYPERLINK(1)"`);
    expect(csvCell("+201001234567")).toBe(`"'+201001234567"`);
    expect(csvCell(null)).toBe('""');
  });
  test("starts with a byte order mark so Arabic opens correctly", () => {
    const csv = toCsv(["name"], [["كمال"]]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('"كمال"');
  });
});

describe("visit statistics", () => {
  test("visitor ids are stable within a day, change the next day, and hide the IP", () => {
    const a = visitorId("s", "2026-10-23", "1.2.3.4", "UA");
    expect(a).toBe(visitorId("s", "2026-10-23", "1.2.3.4", "UA"));
    expect(a).not.toBe(visitorId("s", "2026-10-24", "1.2.3.4", "UA"));
    expect(a).not.toContain("1.2.3.4");
    expect(a).toHaveLength(16);
  });
  test("bots, devices, referrers and paths", () => {
    expect(isBot("Googlebot/2.1")).toBe(true);
    expect(isBot("Mozilla/5.0 (iPhone) Mobile Safari")).toBe(false);
    expect(deviceOf("Mozilla/5.0 (iPhone) Mobile")).toBe("phone");
    expect(deviceOf("Mozilla/5.0 (iPad)")).toBe("tablet");
    expect(deviceOf("Mozilla/5.0 (Windows NT 10.0)")).toBe("desktop");
    expect(referrerHost("https://www.instagram.com/p/abc?x=1", "peak.example")).toBe("instagram.com");
    expect(referrerHost("https://peak.example/en", "peak.example")).toBe("");
    expect(referrerHost("not a url", "peak.example")).toBe("");
    expect(cleanPath("/en/hub?utm=1#x")).toBe("/en/hub");
    expect(cleanPath("/admin")).toBeNull();
    expect(cleanPath("//evil.com")).toBeNull();
    expect(cleanPath("https://x.com")).toBeNull();
  });
});

describe("CV files", () => {
  test("recognised by their first bytes", () => {
    expect(cvType(new Uint8Array([0x25, 0x50, 0x44, 0x46]))?.ext).toBe(".pdf");
    expect(cvType(new Uint8Array([0x50, 0x4b, 0x03, 0x04]))?.ext).toBe(".docx");
    expect(cvType(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0]))?.ext).toBe(".doc");
    expect(cvType(new Uint8Array([0x4d, 0x5a, 0x90, 0x00]))).toBeNull();
  });
});
