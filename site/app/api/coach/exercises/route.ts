import { getCurrentUser } from "@/lib/auth";
import { listCustomExercises } from "@/lib/coaching-repo";
import { searchExercises } from "@/lib/exercises";

export const dynamic = "force-dynamic";

/** Exercise search for the program builder: the library plus the coach's own exercises. Coaches only. */
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "coach" && user.role !== "admin")) return Response.json({ error: "Not allowed" }, { status: 403 });
  const u = new URL(req.url);
  const custom = await listCustomExercises(user.role === "admin" ? null : user.id);
  const hits = searchExercises(u.searchParams.get("q") ?? "", {
    bodyPart: u.searchParams.get("body") || undefined,
    equipment: u.searchParams.get("equip") || undefined,
    extra: custom,
    limit: 40,
  });
  return Response.json({ results: hits.map((e) => ({ id: e.id, name: e.name, bodyPart: e.bodyPart, equipment: e.equipment, target: e.target, custom: Boolean(e.coachId) })) });
}
