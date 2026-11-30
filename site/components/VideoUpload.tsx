"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Video } from "lucide-react";

export type VideoUploadCopy = { choose: string; uploading: string; done: string; errors: Record<"type" | "size" | "limit" | "failed", string> };

/** Picks a video on the phone or computer and uploads it with a progress bar, then refreshes the page. */
export function VideoUpload({ endpoint, maxMb, copy, label }: { endpoint: string; maxMb: number; copy: VideoUploadCopy; label?: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [pct, setPct] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  function upload(file: File) {
    setMsg(null);
    if (!/^video\//.test(file.type)) return setMsg({ ok: false, text: copy.errors.type });
    if (file.size > maxMb * 1024 * 1024) return setMsg({ ok: false, text: copy.errors.size });
    setPct(0);
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", endpoint);
    xhr.setRequestHeader("x-filename", encodeURIComponent(file.name));
    xhr.setRequestHeader("content-type", file.type);
    xhr.upload.onprogress = (e) => e.lengthComputable && setPct(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      setPct(null);
      let error = "failed";
      try {
        error = (JSON.parse(xhr.responseText) as { error?: string }).error ?? error;
      } catch {}
      if (xhr.status === 200) {
        setMsg({ ok: true, text: copy.done });
        router.refresh();
      } else setMsg({ ok: false, text: copy.errors[error as keyof VideoUploadCopy["errors"]] ?? copy.errors.failed });
    };
    xhr.onerror = () => {
      setPct(null);
      setMsg({ ok: false, text: copy.errors.failed });
    };
    xhr.send(file);
  }

  return (
    <div className="grid gap-2" data-video-upload>
      <button type="button" onClick={() => input.current?.click()} disabled={pct !== null} className="btn-line w-fit !min-h-[44px] !text-[14px] disabled:opacity-60">
        <Video className="h-4 w-4" aria-hidden="true" /> {pct !== null ? `${copy.uploading} ${pct}%` : (label ?? copy.choose)}
      </button>
      <input
        ref={input}
        type="file"
        accept="video/mp4,video/quicktime,video/webm,video/x-m4v,video/3gpp"
        className="sr-only"
        data-video-input
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) upload(f);
          e.target.value = "";
        }}
      />
      {pct !== null && (
        <div className="h-1.5 w-[240px] bg-white/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={copy.uploading}>
          <div className="h-full bg-gold" style={{ width: `${pct}%` }} />
        </div>
      )}
      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "text-[13px] text-emerald-400" : "text-[13px] text-red-300"} data-video-upload-msg>
          {msg.text}
        </p>
      )}
    </div>
  );
}
