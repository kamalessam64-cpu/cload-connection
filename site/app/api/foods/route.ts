import { getCurrentUser } from "@/lib/auth";
import { coachOf } from "@/lib/coaching-repo";
import { searchFoods } from "@/lib/foods";
import { listCustomFoods } from "@/lib/nutrition-repo";

export const dynamic = "force-dynamic";

/** Food search for coaches and coached clients: USDA foods plus the coach's own foods. */
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Not allowed" }, { status: 403 });
  let scope: number | null;
  if (user.role === "admin") scope = null;
  else if (user.role === "coach") scope = user.id;
  else {
    const coach = await coachOf(user.id);
    if (!coach) return Response.json({ error: "Not allowed" }, { status: 403 });
    scope = coach.coachId;
  }
  const q = (new URL(req.url).searchParams.get("q") ?? "").slice(0, 80);
  const hits = searchFoods(q, { extra: await listCustomFoods(scope), limit: 25 });
  return Response.json({ results: hits.map((f) => ({ ...f, custom: Boolean(f.coachId), coachId: undefined })) });
}
