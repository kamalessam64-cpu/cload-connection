"use client";

import { useRef, useState } from "react";
import { FileUp, X } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

type Kind = "video" | "image" | "file";

/** Uploads one file to /api/admin/upload with progress, and keeps the resulting media id in a hidden input. */
export function UploadField({
  name,
  kind,
  label,
  accept,
  initial,
  onFile,
}: {
  name: string;
  kind: Kind;
  label: string;
  accept?: string;
  initial?: { id: number; name: string } | null;
  /** told about the chosen file (or null when it is removed), e.g. to read a video's length */
  onFile?: (file: File | null) => void;
}) {
  const [media, setMedia] = useState<{ id: number; name: string } | null>(initial ?? null);
  const [pct, setPct] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  function send(method: string, url: string, file: File, headers: Record<string, string>): Promise<{ status: number; text: string }> {
    return new Promise((done, fail) => {
      const xhr = new XMLHttpRequest();
      xhr.open(method, url);
      for (const [k, v] of Object.entries(headers)) xhr.setRequestHeader(k, v);
      xhr.upload.onprogress = (e) => e.lengthComputable && setPct(Math.round((e.loaded / e.total) * 100));
      xhr.onload = () => done({ status: xhr.status, text: xhr.responseText });
      xhr.onerror = () => fail(new Error("network"));
      xhr.send(file);
    });
  }

  /**
   * Asks the site for a direct upload link first (files then go straight to storage, so big videos work on
   * Cloudflare); without one, the file goes through the site as before.
   */
  async function upload(file: File) {
    onFile?.(file);
    setError(null);
    setPct(0);
    const type = file.type || "application/octet-stream";
    try {
      const plan = (await (
        await fetch("/api/admin/upload/direct", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, name: file.name, type, size: file.size }) })
      ).json()) as { direct?: boolean; url?: string; key?: string; error?: string };
      let json: { id?: number; name?: string; error?: string };
      if (plan.error) json = plan;
      else if (plan.direct && plan.url && plan.key) {
        const put = await send("PUT", plan.url, file, { "content-type": type });
        if (put.status < 200 || put.status >= 300) throw new Error("storage");
        json = await (
          await fetch("/api/admin/upload/complete", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, key: plan.key, name: file.name, type }) })
        ).json();
      } else {
        const res = await send("PUT", `/api/admin/upload?kind=${kind}`, file, { "x-filename": encodeURIComponent(file.name), "content-type": type });
        json = JSON.parse(res.text);
      }
      if (json.id) setMedia({ id: json.id, name: json.name ?? file.name });
      else setError(json.error ?? "Upload failed");
    } catch {
      setError("Upload failed. Check your connection and try again.");
    } finally {
      setPct(null);
    }
  }

  return (
    <div className="grid gap-2" data-upload={name}>
      <span className="text-[14px] text-mist">{label}</span>
      <input type="hidden" name={name} value={media?.id ?? ""} />
      {media ? (
        <div className="flex items-center justify-between gap-3 rounded-[16px] bg-navy-deep px-4 py-3" data-uploaded>
          <span className="truncate text-[14px]">{media.name}</span>
          <button type="button" aria-label="Remove file" onClick={() => {
              setMedia(null);
              onFile?.(null);
            }} className="text-ash hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            const f = e.dataTransfer.files[0];
            if (f) upload(f);
          }}
          className={cn("flex flex-col items-center gap-3 rounded-[16px] border border-dashed px-4 py-6 text-center transition-colors", drag ? "border-gold bg-gold/10" : "border-white/25")}
        >
          <FileUp className="h-6 w-6 text-gold" aria-hidden="true" />
          <button type="button" onClick={() => input.current?.click()} className="text-[14px] font-semibold text-gold hover:text-gold-bright">
            Choose a file or drop it here
          </button>
          <input
            ref={input}
            type="file"
            accept={accept}
            data-file-input
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) upload(f);
              e.target.value = "";
            }}
          />
          {pct !== null && <Progress value={pct} label="Upload progress" className="max-w-[320px]" />}
        </div>
      )}
      {error && (
        <p role="alert" className="text-[13px] text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
