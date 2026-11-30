import { CourseForm } from "@/components/admin/CourseForm";
import { requireAdmin } from "@/lib/auth";
import { createCourseAction } from "../../actions";

export default async function NewCoursePage() {
  await requireAdmin();
  return (
    <div>
      <h1 className="mb-8 text-[36px]">New course</h1>
      <CourseForm action={createCourseAction} submitLabel="Create course" />
    </div>
  );
}
