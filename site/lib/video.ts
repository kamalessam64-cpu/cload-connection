export type VideoEmbed = { provider: "youtube" | "vimeo" | "direct"; embedUrl: string };

const YT_ID = /^[\w-]{11}$/;

/** Turns a pasted video link into something safe to embed. Anything unrecognised returns null. */
export function parseVideoUrl(input: string): VideoEmbed | null {
  let u: URL;
  try {
    u = new URL(input.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const host = u.hostname.replace(/^www\./, "");
  // ?start=177&end=464 plays one part of a YouTube video (a course section); other time links are ignored
  const clip = (embed: string) => {
    const start = Number(u.searchParams.get("start"));
    const end = Number(u.searchParams.get("end"));
    const q = [Number.isInteger(start) && start > 0 ? `start=${start}` : "", Number.isInteger(end) && end > Math.max(0, start || 0) ? `end=${end}` : ""].filter(Boolean);
    return q.length ? `${embed}?${q.join("&")}` : embed;
  };

  if (host === "youtu.be") {
    const id = u.pathname.slice(1);
    return YT_ID.test(id) ? { provider: "youtube", embedUrl: clip(`https://www.youtube-nocookie.com/embed/${id}`) } : null;
  }
  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
    const parts = u.pathname.split("/").filter(Boolean);
    const id = u.searchParams.get("v") ?? (["embed", "shorts", "live"].includes(parts[0]) ? parts[1] : undefined);
    return id && YT_ID.test(id) ? { provider: "youtube", embedUrl: clip(`https://www.youtube-nocookie.com/embed/${id}`) } : null;
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const id = u.pathname.split("/").filter(Boolean).find((p) => /^\d+$/.test(p));
    return id ? { provider: "vimeo", embedUrl: `https://player.vimeo.com/video/${id}` } : null;
  }
  if (/\.(mp4|webm|mov|m4v)$/i.test(u.pathname)) return { provider: "direct", embedUrl: u.toString() };
  return null;
}

/**
 * What a saved video value means for the player: an uploaded file on this site, a YouTube/Vimeo embed
 * (no-cookie / do-not-track), or a plain link for anything else that is https.
 */
export type VideoSource = { type: "file"; src: string } | { type: "embed"; src: string } | { type: "link"; href: string } | null;

export const VIDEO_MAX_MB = { demo: 100, checkin: 100 } as const;
export const VIDEO_TYPES = /^video\/(mp4|quicktime|webm|x-m4v|3gpp)$/;

export function videoSource(value: string | undefined | null): VideoSource {
  const v = String(value ?? "").trim();
  if (!v) return null;
  if (/^\/api\/media\/\d+$/.test(v)) return { type: "file", src: v };
  const parsed = parseVideoUrl(v);
  if (parsed?.provider === "direct") return { type: "file", src: parsed.embedUrl };
  if (parsed) {
    const join = parsed.embedUrl.includes("?") ? "&" : "?";
    return { type: "embed", src: parsed.provider === "vimeo" ? `${parsed.embedUrl}${join}dnt=1` : `${parsed.embedUrl}${join}rel=0` };
  }
  return /^https:\/\//.test(v) ? { type: "link", href: v } : null;
}

/** 479 -> "7:59", 3725 -> "1:02:05". */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

/** A YouTube lesson part: the video id and the seconds it starts and (optionally) ends at. */
export type YouTubeClip = { id: string; start: number; end?: number };

export function youtubeClip(input: string | undefined | null): YouTubeClip | null {
  const parsed = parseVideoUrl(String(input ?? ""));
  if (parsed?.provider !== "youtube") return null;
  const u = new URL(parsed.embedUrl);
  const id = u.pathname.split("/").pop()!;
  const start = Number(u.searchParams.get("start") ?? 0);
  const end = u.searchParams.get("end") ? Number(u.searchParams.get("end")) : undefined;
  return { id, start, end };
}
