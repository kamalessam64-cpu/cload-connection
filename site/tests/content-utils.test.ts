// @vitest-environment node
import { test, expect } from "vitest";
import { clock, parseVideoUrl } from "@/lib/video";
import { renderMarkdown } from "@/lib/markdown";

test("YouTube links of every common shape become privacy-friendly embeds", () => {
  const want = { provider: "youtube", embedUrl: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ" };
  expect(parseVideoUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s")).toEqual(want);
  expect(parseVideoUrl("https://youtu.be/dQw4w9WgXcQ")).toEqual(want);
  expect(parseVideoUrl("https://www.youtube.com/embed/dQw4w9WgXcQ")).toEqual(want);
  expect(parseVideoUrl("https://www.youtube.com/shorts/dQw4w9WgXcQ")).toEqual(want);
});

test("Vimeo and direct video files are supported, everything else is refused", () => {
  expect(parseVideoUrl("https://vimeo.com/123456789")).toEqual({ provider: "vimeo", embedUrl: "https://player.vimeo.com/video/123456789" });
  expect(parseVideoUrl("https://cdn.example.com/lesson.mp4")).toEqual({ provider: "direct", embedUrl: "https://cdn.example.com/lesson.mp4" });
  expect(parseVideoUrl("javascript:alert(1)")).toBeNull();
  expect(parseVideoUrl("https://evil.example.com/page")).toBeNull();
  expect(parseVideoUrl("not a url")).toBeNull();
  expect(parseVideoUrl("")).toBeNull();
});

test("markdown renders headings, lists and links", () => {
  const html = renderMarkdown("# Title\n\n- one\n- two\n\n[site](https://example.com)");
  expect(html).toContain('<h1 id="title">Title</h1>');
  expect(html).toContain("<li>one</li>");
  expect(html).toContain('href="https://example.com"');
  expect(html).toContain('rel="noopener noreferrer"');
});

test("markdown strips scripts, event handlers and javascript links", () => {
  const html = renderMarkdown('<script>alert(1)</script>\n\n<img src=x onerror="alert(2)">\n\n[x](javascript:alert(3))');
  expect(html).not.toContain("<script");
  expect(html).not.toContain("onerror");
  expect(html).not.toContain("javascript:");
});

test("markdown keeps Arabic text intact", () => {
  expect(renderMarkdown("## الأساسيات\n\nنص عربي")).toContain("الأساسيات");
});

test("video lengths read like a player clock", () => {
  expect(clock(479)).toBe("7:59");
  expect(clock(5)).toBe("0:05");
  expect(clock(3725)).toBe("1:02:05");
  expect(clock(-3)).toBe("0:00");
});

test("a YouTube link with start and end plays only that part", () => {
  expect(parseVideoUrl("https://youtu.be/7m4LZr5iZy4?start=177&end=464")?.embedUrl).toBe("https://www.youtube-nocookie.com/embed/7m4LZr5iZy4?start=177&end=464");
  expect(parseVideoUrl("https://www.youtube.com/watch?v=7m4LZr5iZy4&start=60")?.embedUrl).toBe("https://www.youtube-nocookie.com/embed/7m4LZr5iZy4?start=60");
  // an end before the start is dropped
  expect(parseVideoUrl("https://youtu.be/7m4LZr5iZy4?start=90&end=30")?.embedUrl).toBe("https://www.youtube-nocookie.com/embed/7m4LZr5iZy4?start=90");
});

test("a YouTube lesson part is read as video id, start and end", async () => {
  const { youtubeClip } = await import("@/lib/video");
  expect(youtubeClip("https://youtu.be/kWaGuqpi9UA?start=243&end=453")).toEqual({ id: "kWaGuqpi9UA", start: 243, end: 453 });
  expect(youtubeClip("https://youtu.be/kWaGuqpi9UA")).toEqual({ id: "kWaGuqpi9UA", start: 0, end: undefined });
  expect(youtubeClip("https://vimeo.com/123")).toBeNull();
});
