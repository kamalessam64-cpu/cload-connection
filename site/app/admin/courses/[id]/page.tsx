import Link from "next/link";
import { notFound } from "next/navigation";
import { ClipboardCheck, ArrowDown, ArrowUp, FileText, Paperclip, PlayCircle, Trash2 } from "lucide-react";
import { CourseForm } from "@/components/admin/CourseForm";
import { LessonForm } from "@/components/admin/LessonForm";
import { CourseImporter } from "@/components/admin/CourseImporter";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Textarea } from "@/components/ui/input";
import { requireAdmin } from "@/lib/auth";
import { getCourseById, getCurriculum, getMedia } from "@/lib/repo";
import {
  addModuleAction, deleteCourseAction, deleteLessonAction, deleteModuleAction, moveLessonAction, saveLessonAction,
  setPublishedAction, updateCourseAction, updateModuleAction, importCurriculumAction, moveModuleAction,
} from "../../actions";

const ICON = { video: PlayCircle, article: FileText, file: Paperclip, exam: ClipboardCheck } as const;

export default async function EditCoursePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = Number((await params).id);
  const course = Number.isInteger(id) ? await getCourseById(id) : undefined;
  if (!course) notFound();
  const curriculum = await getCurriculum(course.id);

  const mediaNames = new Map<number, string>();
  for (const l of curriculum.flatMap((m) => m.lessons)) {
    if (l.mediaId) mediaNames.set(l.mediaId, (await getMedia(l.mediaId))?.originalName ?? "Uploaded file");
  }

  return (
    <div className="grid gap-12">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <h1 className="text-[36px]">{course.title.en}</h1>
          <p className="mt-2 flex items-center gap-3 text-[14px] text-ash">
            /{course.slug}
            <Badge tone={course.published ? "gold" : "muted"} data-published={course.published}>{course.published ? "Published" : "Draft"}</Badge>
            {course.published && <Link href={`/en/courses/${course.slug}`} className="text-sky underline">View on site</Link>}
          </p>
        </div>
        <form action={setPublishedAction.bind(null, course.id, !course.published)}>
          <SubmitButton variant={course.published ? "outline" : "gold"} data-publish>{course.published ? "Unpublish" : "Publish"}</SubmitButton>
        </form>
      </div>

      <section>
        <h2 className="mb-6 text-[26px]">Details</h2>
        <CourseForm action={updateCourseAction.bind(null, course.id)} course={course} submitLabel="Save details" />
      </section>

      <section>
        <h2 className="text-[26px]">Upload course material</h2>
        <p className="mb-6 mt-2 max-w-[680px] text-[14px] text-ash">
          Upload the course as one Word file. The site finds its sections and splits them into modules and lessons; you check the split, then add it in one step.
        </p>
        <CourseImporter courseTitle={course.title.en} action={importCurriculumAction.bind(null, course.id)} />
      </section>

      <section>
        <h2 className="mb-6 text-[26px]">Curriculum</h2>
        <div className="grid gap-8">
          {curriculum.map((m) => (
            <div key={m.id} data-admin-module={m.id} className="rounded-[20px] border border-white/10 p-5">
              <div className="flex flex-wrap items-end gap-3">
                <form action={updateModuleAction.bind(null, course.id, m.id)} className="flex flex-1 flex-wrap items-end gap-3">
                  <Label className="min-w-[200px] flex-1">Module (English)<Input name="titleEn" defaultValue={m.title.en} /></Label>
                  <Label className="min-w-[200px] flex-1">الوحدة (عربي)<Input name="titleAr" defaultValue={m.title.ar} dir="rtl" /></Label>
                  <Label className="min-w-[200px] basis-full">Short description shown in the course outline (English)<Textarea name="descriptionEn" defaultValue={m.description.en} className="min-h-[80px]" /></Label>
                  <Label className="min-w-[200px] basis-full">وصف قصير يظهر في محتوى الكورس (عربي)<Textarea name="descriptionAr" defaultValue={m.description.ar} className="min-h-[80px]" dir="rtl" /></Label>
                  <SubmitButton variant="outline" size="sm">Save module</SubmitButton>
                </form>
                <form action={moveModuleAction.bind(null, course.id, m.id, -1)}><SubmitButton variant="ghost" size="sm" aria-label="Move module up" pendingText="…"><ArrowUp className="h-4 w-4" /></SubmitButton></form>
                <form action={moveModuleAction.bind(null, course.id, m.id, 1)}><SubmitButton variant="ghost" size="sm" aria-label="Move module down" pendingText="…"><ArrowDown className="h-4 w-4" /></SubmitButton></form>
                <form action={deleteModuleAction.bind(null, course.id, m.id)}>
                  <SubmitButton variant="danger" size="sm" pendingText="Deleting"><Trash2 className="h-4 w-4" aria-hidden="true" />Delete module</SubmitButton>
                </form>
              </div>

              <ul className="mt-5 grid gap-3">
                {m.lessons.map((l) => {
                  const Icon = ICON[l.type];
                  return (
                    <li key={l.id} data-admin-lesson={l.id}>
                      <details className="rounded-[16px] bg-navy-deep">
                        <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 marker:hidden">
                          <Icon className="h-5 w-5 text-gold" aria-hidden="true" />
                          <span className="flex-1">{l.title.en}</span>
                          {l.freePreview && <Badge tone="sky">Preview</Badge>}
                          {!l.required && <Badge>Optional</Badge>}
                          <span className="text-[13px] text-ash">{l.type}</span>
                        </summary>
                        <div className="grid gap-5 border-t border-white/10 p-4">
                          <div className="flex gap-2">
                            <form action={moveLessonAction.bind(null, course.id, l.id, -1)}><SubmitButton variant="ghost" size="sm" aria-label="Move up"><ArrowUp className="h-4 w-4" /></SubmitButton></form>
                            <form action={moveLessonAction.bind(null, course.id, l.id, 1)}><SubmitButton variant="ghost" size="sm" aria-label="Move down"><ArrowDown className="h-4 w-4" /></SubmitButton></form>
                            <form action={deleteLessonAction.bind(null, course.id, l.id)} className="ms-auto"><SubmitButton variant="danger" size="sm" pendingText="Deleting">Delete lesson</SubmitButton></form>
                          </div>
                          <LessonForm
                            action={saveLessonAction.bind(null, course.id, m.id, l.id)}
                            lesson={{ ...l, mediaName: l.mediaId ? mediaNames.get(l.mediaId) : undefined }}
                            submitLabel="Save lesson"
                          />
                        </div>
                      </details>
                    </li>
                  );
                })}
              </ul>

              <details className="mt-4 rounded-[16px] border border-dashed border-white/25" data-add-lesson>
                <summary className="cursor-pointer list-none px-4 py-3 text-[14px] font-semibold text-gold marker:hidden">+ Add a lesson</summary>
                <div className="border-t border-white/10 p-4">
                  <LessonForm key={m.lessons.length} action={saveLessonAction.bind(null, course.id, m.id, null)} submitLabel="Add lesson" />
                </div>
              </details>
            </div>
          ))}
        </div>

        <form action={addModuleAction.bind(null, course.id)} className="mt-6 flex flex-wrap items-end gap-3" data-add-module>
          <Label className="min-w-[220px] flex-1">New module (English)<Input name="titleEn" required /></Label>
          <Label className="min-w-[220px] flex-1">وحدة جديدة (عربي)<Input name="titleAr" dir="rtl" /></Label>
          <SubmitButton pendingText="Adding">Add module</SubmitButton>
        </form>
      </section>

      <section className="rounded-[20px] border border-red-400/30 p-5">
        <h2 className="text-[20px] text-red-300">Danger zone</h2>
        <p className="mb-4 mt-2 text-[14px] text-ash">Deleting a course removes its lessons, progress and student access. Uploaded files stay in storage.</p>
        <form action={deleteCourseAction.bind(null, course.id)}>
          <SubmitButton variant="danger" pendingText="Deleting">Delete this course</SubmitButton>
        </form>
      </section>
    </div>
  );
}
