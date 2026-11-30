"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { UploadField } from "./UploadField";
import type { AdminState } from "@/app/admin/actions";
import type { DbCourse } from "@/lib/repo";

type Action = (prev: AdminState, form: FormData) => Promise<AdminState>;

export function CourseForm({ action, course, submitLabel }: { action: Action; course?: DbCourse; submitLabel: string }) {
  const [state, formAction, pending] = useActionState<AdminState, FormData>(action, {});
  const has = (f: string) => course?.format.includes(f as never);

  return (
    <form action={formAction} className="grid max-w-[860px] gap-5" data-course-form>
      <div className="grid gap-5 md:grid-cols-2">
        <Label>Title (English)<Input name="titleEn" defaultValue={course?.title.en} required /></Label>
        <Label>العنوان (عربي)<Input name="titleAr" defaultValue={course?.title.ar} required dir="rtl" /></Label>
        <Label>Summary (English)<Textarea name="summaryEn" defaultValue={course?.summary.en} className="min-h-[90px]" /></Label>
        <Label>الملخص (عربي)<Textarea name="summaryAr" defaultValue={course?.summary.ar} className="min-h-[90px]" dir="rtl" /></Label>
        <Label>Audience (English)<Input name="audienceEn" defaultValue={course?.audience.en} /></Label>
        <Label>الفئة المستهدفة (عربي)<Input name="audienceAr" defaultValue={course?.audience.ar} dir="rtl" /></Label>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <Label>Slug (web address)<Input name="slug" defaultValue={course?.slug} required pattern="[a-z0-9\-]+" placeholder="my-new-course" /></Label>
        <Label>Type<Select name="kind" defaultValue={course?.kind ?? "workshop"}><option value="workshop">Workshop</option><option value="series">Series</option></Select></Label>
        <Label>Price (EGP, empty for none)<Input name="priceEgp" type="number" min={0} defaultValue={course?.priceEgp ?? ""} /></Label>
        <Label>Discount % (1 to 99, empty for none)<Input name="discountPercent" type="number" min={1} max={99} defaultValue={course?.discountPercent ?? ""} data-discount /></Label>
        <Label>Discount ends (optional)<Input name="discountEnds" type="date" defaultValue={course?.discountEnds ?? ""} data-discount-ends /></Label>
        <Label>Status<Select name="status" defaultValue={course?.status ?? "waitlist"}><option value="enrolling">Enrolling</option><option value="waitlist">Waitlist</option></Select></Label>
        <Label>Next date (English)<Input name="nextEn" defaultValue={course?.next?.en} placeholder="Mid-November 2026" /></Label>
        <Label>الموعد القادم (عربي)<Input name="nextAr" defaultValue={course?.next?.ar} dir="rtl" /></Label>
        <Label>Last held (YYYY-MM)<Input name="lastHeld" defaultValue={course?.lastHeld} pattern="\d{4}-\d{2}" placeholder="2026-04" /></Label>
        <Label>Source link (optional)<Input name="sourceUrl" defaultValue={course?.source} type="url" /></Label>
      </div>

      <fieldset className="flex flex-wrap gap-x-8 gap-y-3 text-[14px] text-mist">
        <legend className="mb-2">Format and options</legend>
        {(["online", "in-person", "hybrid"] as const).map((f) => (
          <label key={f} className="flex items-center gap-2"><input type="checkbox" name={`format_${f}`} defaultChecked={course ? has(f) : f === "online"} /> {f}</label>
        ))}
        <label className="flex items-center gap-2"><input type="checkbox" name="certificate" defaultChecked={course?.certificate} /> Certificate</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="free" defaultChecked={course?.free} data-free-toggle /> Free course (ignores price and discount)</label>
      </fieldset>

      <UploadField
        name="coverMediaId"
        kind="image"
        label="Cover image (optional)"
        accept="image/*"
        initial={course?.coverUrl ? { id: Number(course.coverUrl.split("/").pop()), name: "Current cover" } : null}
      />

      <div className="flex items-center gap-4">
        <Button type="submit" disabled={pending}>{pending ? "Saving" : submitLabel}</Button>
        {state.error && <p role="alert" className="text-[14px] text-red-300">{state.error}</p>}
      </div>
    </form>
  );
}
