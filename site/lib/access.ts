export type AccessUser = { id: number; role: "admin" | "coach" | "student" } | null;

/**
 * Who may open a lesson or its media.
 * Admin: always. Preview lessons: anyone. Free courses: any signed-in student. Paid courses: enrolled students.
 */
export function canAccessLesson(a: { user: AccessUser; course: { id: number; free: boolean }; lesson: { freePreview: boolean }; enrolled: boolean }): boolean {
  if (a.user?.role === "admin") return true;
  if (a.lesson.freePreview) return true;
  if (!a.user) return false;
  return a.course.free || a.enrolled;
}
