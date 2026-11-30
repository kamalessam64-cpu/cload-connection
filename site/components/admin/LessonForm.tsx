"use client";

import { useState } from "react";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { SubmitButton } from "./SubmitButton";
import { ExamEditor } from "./ExamEditor";
import { UploadField } from "./UploadField";
import type { Lesson } from "@/lib/repo";
import { clock } from "@/lib/video";

type Initial = Pick<Lesson, "type" | "title" | "body" | "mediaId" | "videoUrl" | "durationMin" | "durationSec" | "required" | "freePreview" | "exam"> & { mediaName?: string };

export function LessonForm({ action, lesson, submitLabel }: { action: (form: FormData) => Promise<void>; lesson?: Initial; submitLabel: string }) {
  const [type, setType] = useState<Lesson["type"]>(lesson?.type ?? "video");
  const [seconds, setSeconds] = useState<number | null>(lesson?.durationSec ?? null);

  // read the real length from the chosen video on this computer, before it finishes uploading
  function readLength(file: File | null) {
    if (!file) return setSeconds(null);
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.preload = "metadata";
    v.onloadedmetadata = () => {
      if (Number.isFinite(v.duration) && v.duration > 0) setSeconds(Math.round(v.duration));
      URL.revokeObjectURL(url);
    };
    v.onerror = () => URL.revokeObjectURL(url);
    v.src = url;
  }

  return (
    <form action={action} className="grid gap-4" data-lesson-form>
      <div className="grid gap-4 md:grid-cols-3">
        <Label>Type
          <Select name="type" value={type} onChange={(e) => setType(e.target.value as Lesson["type"])}>
            <option value="video">Video</option>
            <option value="article">Article</option>
            <option value="file">File to download</option>
            <option value="exam">Exam (graded quiz)</option>
          </Select>
        </Label>
        <Label>Title (English)<Input name="titleEn" defaultValue={lesson?.title.en} required /></Label>
        <Label>العنوان (عربي)<Input name="titleAr" defaultValue={lesson?.title.ar} dir="rtl" /></Label>
      </div>

      {type === "video" && (
        <div className="grid gap-4 md:grid-cols-2">
          <UploadField name="mediaId" kind="video" label="Upload a video file" accept="video/*" initial={lesson?.mediaId ? { id: lesson.mediaId, name: lesson.mediaName ?? "Uploaded video" } : null} onFile={readLength} />
          <Label>Or paste a YouTube / Vimeo link
            <Input name="videoUrl" type="url" defaultValue={lesson?.videoUrl} placeholder="https://youtu.be/..." />
          </Label>
        </div>
      )}
      {type === "file" && (
        <UploadField name="mediaId" kind="file" label="File to download (PDF, slides, sheets)" initial={lesson?.mediaId ? { id: lesson.mediaId, name: lesson.mediaName ?? "Uploaded file" } : null} />
      )}

      {type === "exam" && <ExamEditor exam={lesson?.exam} />}

      <div className="grid gap-4 md:grid-cols-2">
        <Label>{type === "article" ? "Article (Markdown), English" : type === "exam" ? "Instructions before the exam (Markdown), English" : "Notes under the lesson (Markdown), English"}
          <Textarea name="bodyEn" defaultValue={lesson?.body.en} className="min-h-[180px] font-mono text-[14px]" />
        </Label>
        <Label>{type === "article" ? "المقال (Markdown) بالعربي" : type === "exam" ? "تعليمات قبل الاختبار (Markdown) بالعربي" : "ملاحظات أسفل الدرس (Markdown) بالعربي"}
          <Textarea name="bodyAr" defaultValue={lesson?.body.ar} className="min-h-[180px] font-mono text-[14px]" dir="rtl" />
        </Label>
      </div>

      <input type="hidden" name="durationSec" value={type === "video" && seconds ? seconds : ""} />
      <div className="flex flex-wrap items-center gap-6">
        {type === "video" && seconds ? <p className="text-[14px] text-mist" data-video-length>Video length: {clock(seconds)}</p> : null}
        <Label className="w-40">Duration (minutes)<Input name="durationMin" type="number" min={0} defaultValue={lesson?.durationMin ?? ""} /></Label>
        <label className="flex items-center gap-2 text-[14px] text-mist"><input type="checkbox" name="required" defaultChecked={lesson?.required ?? true} /> Required to finish the course</label>
        <label className="flex items-center gap-2 text-[14px] text-mist"><input type="checkbox" name="freePreview" defaultChecked={lesson?.freePreview} /> Free preview (anyone can open it)</label>
        <SubmitButton className="ms-auto">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
