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

  function upload(file: File) {
    onFile?.(file);
    setError(null);
    setPct(0);
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", `/api/admin/upload?kind=${kind}`);
    xhr.setRequestHeader("x-filename", encodeURIComponent(file.name));
    xhr.setRequestHeader("content-type", file.type || "application/octet-stream");
    xhr.upload.onprogress = (e) => e.lengthComputable && setPct(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      setPct(null);
      try {
        const json = JSON.parse(xhr.responseText) as { id?: number; name?: string; error?: string };
        if (xhr.status === 200 && json.id) setMedia({ id: json.id, name: json.name ?? file.name });
        else setError(json.error ?? "Upload failed");
      } catch {
        setError("Upload failed");
      }
    };
    xhr.onerror = () => {
      setPct(null);
      setError("Upload failed. Check your connection and try again.");
    };
    xhr.send(file);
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
