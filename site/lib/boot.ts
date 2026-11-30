import { hashPassword } from "./auth-core";

const state: { inBoot: boolean; promise?: Promise<void> } = { inBoot: false };

/**
 * First database use seeds Peak's courses (and the recorded workshops' lessons) and creates the admin from ADMIN_EMAIL / ADMIN_PASSWORD.
 * Calls made by the boot itself skip the wait, otherwise the boot would wait on itself.
 */
export async function ensureBooted(): Promise<void> {
  if (state.inBoot) return;
  state.promise ??= (async () => {
    state.inBoot = true;
    try {
      const { seedIfEmpty, seedRecordedCourses } = await import("./seed");
      const repo = await import("./repo");
      await seedIfEmpty();
      await seedRecordedCourses();
      const email = process.env.ADMIN_EMAIL;
      const password = process.env.ADMIN_PASSWORD;
      if (email && password && !(await repo.getUserByEmail(email))) {
        await repo.createUser({ email, name: "Admin", passwordHash: await hashPassword(password), role: "admin" });
      }
    } finally {
      state.inBoot = false;
    }
  })().catch((e) => {
    // a start that failed (the database was unreachable, say) is tried again by the next request
    state.promise = undefined;
    throw e;
  });
  await state.promise;
}
