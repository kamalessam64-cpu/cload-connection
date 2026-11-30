import { attentionList, type Attention } from "./attention";
import { listCheckins, unrepliedByClient } from "./checkins-repo";
import { getIntake, listClients } from "./coaching-repo";
import { todayIn } from "./dates";
import { dailyAverages, shiftDay } from "./nutrition";
import { getNutritionPlan, listFoodLogs } from "./nutrition-repo";

/** Gathers what the needs-attention rules look at, for one coach's clients (all clients for admins). */
export async function needsAttention(coachId: number | null, now = Date.now()): Promise<Attention[]> {
  const today = todayIn();
  const [clients, unreplied] = await Promise.all([listClients(coachId), unrepliedByClient(coachId)]);
  const inputs = await Promise.all(
    clients.map(async (c) => {
      const [intake, plan, food, checkins] = await Promise.all([getIntake(c.id), getNutritionPlan(c.id), listFoodLogs(c.id, shiftDay(today, -6), today), listCheckins(c.id, 3)]);
      const avg = dailyAverages(food);
      return {
        ...c,
        unreplied: unreplied.get(c.id) ?? 0,
        goal: intake?.data.goal,
        protein: plan?.targets ? { avg: avg.avg.protein, target: plan.targets.protein, days: avg.days } : undefined,
        weights: checkins
          .filter((x) => x.weightKg !== undefined)
          .reverse()
          .map((x) => x.weightKg!),
      };
    }),
  );
  return attentionList(inputs, now);
}
