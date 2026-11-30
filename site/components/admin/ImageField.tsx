"use client";

import { useRef, useState } from "react";
import { FileUp, ImagePlus, X } from "lucide-react";
import { Progress } from "@/components/ui/progress";

/** Picks an image (or, with kind="file", any document): upload it to the site or keep a path. The value is a URL. */
export function ImageField({ value, onChange, label, kind = "image" }: { value: string; onChange: (url: string) => void; label: string; kind?: "image" | "file" | "video" }) {
  const isImage = kind === "image";
  const [pct, setPct] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  function upload(file: File) {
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
        const json = JSON.parse(xhr.responseText) as { id?: number; error?: string };
        if (xhr.status === 200 && json.id) onChange(`/api/media/${json.id}`);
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
    <div className="grid gap-2" data-image-field>
      <span className="text-[14px] text-mist">{label}</span>
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative h-24 w-24 overflow-hidden rounded-[14px] border border-white/15 bg-navy">
          {value && isImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="h-full w-full object-cover" />
          ) : isImage ? (
            <ImagePlus className="m-auto mt-8 h-7 w-7 text-ash" aria-hidden="true" />
          ) : (
            <FileUp className={`m-auto mt-8 h-7 w-7 ${value ? "text-gold" : "text-ash"}`} aria-hidden="true" />
          )}
        </div>
        <div className="grid gap-2">
          <button type="button" onClick={() => input.current?.click()} className="w-fit text-[14px] font-semibold text-gold hover:text-gold-bright">
            {value ? (isImage ? "Replace image" : kind === "video" ? "Replace video" : "Replace file") : isImage ? "Upload image" : kind === "video" ? "Upload video" : "Upload file"}
          </button>
          {value && (
            <button type="button" onClick={() => onChange("")} className="inline-flex w-fit items-center gap-1 text-[13px] text-ash hover:text-red-300">
              <X className="h-3.5 w-3.5" /> Remove
            </button>
          )}
          <input
            ref={input}
            type="file"
            accept={isImage ? "image/*" : kind === "video" ? "video/mp4,video/quicktime,video/webm,video/x-m4v" : ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,image/*"}
            className="sr-only"
            data-image-input={isImage ? "" : undefined}
            data-file-input={isImage ? undefined : ""}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) upload(f);
              e.target.value = "";
            }}
          />
        </div>
      </div>
      {pct !== null && <Progress value={pct} label="Upload progress" className="max-w-[240px]" />}
      {error && <p role="alert" className="text-[13px] text-red-300">{error}</p>}
    </div>
  );
}
