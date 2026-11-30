import type { InValue, Row } from "@libsql/client";
import { inviteCode, parseDays, type Intake, type LoggedSet, type ProgramDay } from "./coaching";
import { libraryExercise, type Exercise } from "./exercises";
import type { User } from "./repo";
import { one, run } from "./repo/shared";

/**
 * Storage for Peak Coaching. Every read that returns client data takes the coach's id, so one coach can
 * never see another coach's clients. Admins (Peak) can see everything.
 */

const json = <T>(v: unknown, fallback: T): T => {
  try {
    return JSON.parse(String(v)) as T;
  } catch {
    return fallback;
  }
};

// ---------- coaches ----------

export type CoachStatus = "pending" | "approved" | "rejected";
export type CoachProfile = {
  userId: number;
  name: string;
  email: string;
  phone?: string;
  specialty: string;
  experienceYears?: number;
  certifications: string;
  city: string;
  bio: string;
  status: CoachStatus;
  inviteCode?: string;
  createdAt: string;
  clients: number;
};

const COACH_SELECT = `SELECT p.*, u.name, u.email, u.phone, (SELECT COUNT(*) FROM coach_clients c WHERE c.coach_id = p.user_id) AS clients
  FROM coach_profiles p JOIN users u ON u.id = p.user_id`;

const toCoach = (r: Row): CoachProfile => ({
  userId: Number(r.user_id),
  name: String(r.name),
  email: String(r.email),
  phone: r.phone ? String(r.phone) : undefined,
  specialty: String(r.specialty),
  experienceYears: r.experience_years === null ? undefined : Number(r.experience_years),
  certifications: String(r.certifications),
  city: String(r.city),
  bio: String(r.bio),
  status: r.status === "approved" ? "approved" : r.status === "rejected" ? "rejected" : "pending",
  inviteCode: r.invite_code ? String(r.invite_code) : undefined,
  createdAt: String(r.created_at),
  clients: Number(r.clients ?? 0),
});

export type CoachApplication = { specialty: string; experienceYears?: number; certifications: string; city: string; bio: string };

/** Applying again after a rejection reopens the application. */
export async function applyAsCoach(userId: number, a: CoachApplication) {
  await run(
    `INSERT INTO coach_profiles (user_id, specialty, experience_years, certifications, city, bio, status) VALUES (?, ?, ?, ?, ?, ?, 'pending')
     ON CONFLICT(user_id) DO UPDATE SET specialty = excluded.specialty, experience_years = excluded.experience_years, certifications = excluded.certifications,
       city = excluded.city, bio = excluded.bio, status = CASE WHEN coach_profiles.status = 'approved' THEN 'approved' ELSE 'pending' END`,
    [userId, a.specialty, a.experienceYears ?? null, a.certifications, a.city, a.bio],
  );
}

export async function getCoachProfile(userId: number): Promise<CoachProfile | undefined> {
  const r = await one(`${COACH_SELECT} WHERE p.user_id = ?`, [userId]);
  return r ? toCoach(r) : undefined;
}

export async function listCoachProfiles(): Promise<CoachProfile[]> {
  return (await run(`${COACH_SELECT} ORDER BY CASE p.status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, p.created_at DESC`)).rows.map(toCoach);
}

export async function countPendingCoaches(): Promise<number> {
  return Number((await one("SELECT COUNT(*) AS n FROM coach_profiles WHERE status = 'pending'"))?.n ?? 0);
}

/** Approving makes the account a coach and gives it an invite code; rejecting leaves it a normal account. */
export async function decideCoach(userId: number, status: "approved" | "rejected") {
  await run("UPDATE coach_profiles SET status = ? WHERE user_id = ?", [status, userId]);
  const u = await one("SELECT role FROM users WHERE id = ?", [userId]);
  if (status === "approved") {
    if (u && u.role !== "admin") await run("UPDATE users SET role = 'coach' WHERE id = ?", [userId]);
    await ensureInviteCode(userId);
  } else if (u && u.role === "coach") {
    await run("UPDATE users SET role = 'student' WHERE id = ?", [userId]);
  }
}

/** Every coach (admins too) has one private invite code. */
export async function ensureInviteCode(coachId: number, renew = false): Promise<string> {
  await run("INSERT OR IGNORE INTO coach_profiles (user_id, status) VALUES (?, 'approved')", [coachId]);
  const r = await one("SELECT invite_code FROM coach_profiles WHERE user_id = ?", [coachId]);
  if (r?.invite_code && !renew) return String(r.invite_code);
  for (let i = 0; i < 5; i++) {
    const code = inviteCode();
    try {
      await run("UPDATE coach_profiles SET invite_code = ? WHERE user_id = ?", [code, coachId]);
      return code;
    } catch {
      // extremely unlikely clash: try another code
    }
  }
  throw new Error("could not create an invite code");
}

export async function coachByInvite(code: string): Promise<{ coachId: number; name: string } | undefined> {
  const r = await one(
    "SELECT p.user_id, u.name FROM coach_profiles p JOIN users u ON u.id = p.user_id WHERE p.invite_code = ? AND (p.status = 'approved' OR u.role = 'admin')",
    [code.trim().toLowerCase()],
  );
  return r ? { coachId: Number(r.user_id), name: String(r.name) } : undefined;
}

/** The first admin coaches people who join without an invite. */
export async function headCoachId(): Promise<number | undefined> {
  const r = await one("SELECT id FROM users WHERE role = 'admin' ORDER BY id LIMIT 1");
  return r ? Number(r.id) : undefined;
}

// ---------- clients ----------

/** A client has one coach at a time; joining another coach moves them. */
export async function linkClient(clientId: number, coachId: number) {
  await run("INSERT INTO coach_clients (client_id, coach_id) VALUES (?, ?) ON CONFLICT(client_id) DO UPDATE SET coach_id = excluded.coach_id, created_at = CURRENT_TIMESTAMP", [clientId, coachId]);
}

export async function coachOf(clientId: number): Promise<{ coachId: number; name: string } | undefined> {
  const r = await one("SELECT c.coach_id, u.name FROM coach_clients c JOIN users u ON u.id = c.coach_id WHERE c.client_id = ?", [clientId]);
  return r ? { coachId: Number(r.coach_id), name: String(r.name) } : undefined;
}

/** True when this coach (or any admin) may see and change this client's coaching data. */
export async function canCoach(user: Pick<User, "id" | "role">, clientId: number): Promise<boolean> {
  if (user.role === "admin") return true;
  if (user.role !== "coach") return false;
  return (await coachOf(clientId))?.coachId === user.id;
}

export type ClientSummary = {
  id: number;
  name: string;
  email: string;
  phone?: string;
  coachId: number;
  coachName: string;
  joinedAt: string;
  intakeAt?: string;
  healthFlag: boolean;
  activeProgram?: string;
  lastWorkout?: string;
  workouts7d: number;
};

/** A coach's clients (or every client, for an admin passing coachId = null). */
export async function listClients(coachId: number | null): Promise<ClientSummary[]> {
  const rows = (
    await run(
      `SELECT u.id, u.name, u.email, u.phone, c.coach_id, cu.name AS coach_name, c.created_at AS joined_at, i.updated_at AS intake_at, i.health_flag,
        (SELECT name FROM programs p WHERE p.client_id = u.id AND p.active = 1 LIMIT 1) AS active_program,
        (SELECT MAX(finished_at) FROM workout_logs w WHERE w.client_id = u.id) AS last_workout,
        (SELECT COUNT(*) FROM workout_logs w WHERE w.client_id = u.id AND w.finished_at >= datetime('now', '-7 days')) AS w7
       FROM coach_clients c JOIN users u ON u.id = c.client_id JOIN users cu ON cu.id = c.coach_id
       LEFT JOIN intakes i ON i.client_id = u.id
       ${coachId === null ? "" : "WHERE c.coach_id = ?"} ORDER BY c.created_at DESC`,
      coachId === null ? [] : [coachId],
    )
  ).rows;
  return rows.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    email: String(r.email),
    phone: r.phone ? String(r.phone) : undefined,
    coachId: Number(r.coach_id),
    coachName: String(r.coach_name),
    joinedAt: String(r.joined_at),
    intakeAt: r.intake_at ? String(r.intake_at) : undefined,
    healthFlag: Boolean(Number(r.health_flag ?? 0)),
    activeProgram: r.active_program ? String(r.active_program) : undefined,
    lastWorkout: r.last_workout ? String(r.last_workout) : undefined,
    workouts7d: Number(r.w7 ?? 0),
  }));
}

// ---------- intake ----------

export async function saveIntake(clientId: number, data: Intake, healthFlag: boolean) {
  await run(
    "INSERT INTO intakes (client_id, data_json, health_flag) VALUES (?, ?, ?) ON CONFLICT(client_id) DO UPDATE SET data_json = excluded.data_json, health_flag = excluded.health_flag, updated_at = CURRENT_TIMESTAMP",
    [clientId, JSON.stringify(data), healthFlag ? 1 : 0],
  );
}

export async function getIntake(clientId: number): Promise<{ data: Intake; healthFlag: boolean; updatedAt: string } | undefined> {
  const r = await one("SELECT * FROM intakes WHERE client_id = ?", [clientId]);
  return r ? { data: json<Intake>(r.data_json, {} as Intake), healthFlag: Boolean(Number(r.health_flag)), updatedAt: String(r.updated_at) } : undefined;
}

// ---------- exercises ----------

const toCustom = (r: Row): Exercise => ({
  id: `c${Number(r.id)}`,
  name: String(r.name),
  bodyPart: String(r.body_part),
  equipment: String(r.equipment),
  target: String(r.target),
  secondary: [],
  steps: json<string[]>(r.steps_json, []),
  media: String(r.media) || undefined,
  coachId: Number(r.coach_id),
});

export async function createCustomExercise(coachId: number, e: { name: string; bodyPart: string; equipment: string; target: string; steps: string[]; media: string }): Promise<Exercise> {
  const res = await run("INSERT INTO custom_exercises (coach_id, name, body_part, equipment, target, steps_json, media) VALUES (?, ?, ?, ?, ?, ?, ?)", [
    coachId, e.name, e.bodyPart, e.equipment, e.target, JSON.stringify(e.steps), e.media,
  ]);
  return toCustom((await one("SELECT * FROM custom_exercises WHERE id = ?", [Number(res.lastInsertRowid)]))!);
}

/** A coach's own exercises. Admins see all custom exercises. */
export async function listCustomExercises(coachId: number | null): Promise<Exercise[]> {
  return (await run(`SELECT * FROM custom_exercises ${coachId === null ? "" : "WHERE coach_id = ?"} ORDER BY name`, coachId === null ? [] : [coachId])).rows.map(toCustom);
}

/** A coach's own exercise gets a demo (an uploaded clip on this site, or a link). */
export async function setCustomExerciseMedia(exerciseId: string, media: string) {
  if (/^c\d+$/.test(exerciseId)) await run("UPDATE custom_exercises SET media = ? WHERE id = ?", [media, Number(exerciseId.slice(1))]);
}

/** Demo videos coaches attached to library exercises. */
export async function setExerciseMedia(coachId: number, exerciseId: string, media: string) {
  if (!media) await run("DELETE FROM exercise_media WHERE exercise_id = ? AND coach_id = ?", [exerciseId, coachId]);
  else await run("INSERT INTO exercise_media (exercise_id, coach_id, media) VALUES (?, ?, ?) ON CONFLICT(exercise_id, coach_id) DO UPDATE SET media = excluded.media", [exerciseId, coachId, media]);
}

/** Looks up library and custom exercises by id, with the coach's demo video when there is one. */
export async function exercisesById(ids: string[], coachId?: number): Promise<Map<string, Exercise>> {
  const out = new Map<string, Exercise>();
  const custom = ids.filter((id) => /^c\d+$/.test(id)).map((id) => Number(id.slice(1)));
  if (custom.length) for (const r of (await run(`SELECT * FROM custom_exercises WHERE id IN (${custom.map(() => "?").join(",")})`, custom)).rows) out.set(`c${Number(r.id)}`, toCustom(r));
  for (const id of ids) {
    const e = libraryExercise(id);
    if (e) out.set(id, { ...e });
  }
  if (coachId !== undefined && ids.length) {
    const media = (await run(`SELECT exercise_id, media FROM exercise_media WHERE coach_id = ? AND exercise_id IN (${ids.map(() => "?").join(",")})`, [coachId, ...ids])).rows;
    for (const m of media) {
      const e = out.get(String(m.exercise_id));
      if (e) e.media = String(m.media);
    }
  }
  return out;
}

/** Whether an exercise id exists for this coach (library, or one of their own custom exercises). */
export async function knownExerciseIds(coachId: number | null): Promise<(id: string) => boolean> {
  const own = new Set((await listCustomExercises(coachId)).map((e) => e.id));
  return (id) => Boolean(libraryExercise(id)) || own.has(id);
}

// ---------- programs ----------

export type Program = { id: number; coachId: number; clientId?: number; name: string; notes: string; days: ProgramDay[]; active: boolean; updatedAt: string; /** load suggestions in the client's workout screen */ progression: boolean };

const toProgram = (r: Row): Program => ({
  id: Number(r.id),
  coachId: Number(r.coach_id),
  clientId: r.client_id === null ? undefined : Number(r.client_id),
  name: String(r.name),
  notes: String(r.notes),
  days: json<ProgramDay[]>(r.days_json, []),
  active: Boolean(Number(r.active)),
  progression: r.progression === undefined || r.progression === null ? true : Boolean(Number(r.progression)),
  updatedAt: String(r.updated_at),
});

export async function createProgram(p: { coachId: number; clientId?: number; name: string; notes?: string; days: ProgramDay[] }): Promise<Program> {
  const res = await run("INSERT INTO programs (coach_id, client_id, name, notes, days_json) VALUES (?, ?, ?, ?, ?)", [p.coachId, p.clientId ?? null, p.name, p.notes ?? "", JSON.stringify(p.days)]);
  return (await getProgram(Number(res.lastInsertRowid)))!;
}

export async function getProgram(id: number): Promise<Program | undefined> {
  const r = await one("SELECT * FROM programs WHERE id = ?", [id]);
  return r ? toProgram(r) : undefined;
}

export async function updateProgram(id: number, p: { name: string; notes: string; days: ProgramDay[]; progression?: boolean }) {
  await run("UPDATE programs SET name = ?, notes = ?, days_json = ?, progression = COALESCE(?, progression), updated_at = CURRENT_TIMESTAMP WHERE id = ?", [p.name, p.notes, JSON.stringify(p.days), p.progression === undefined ? null : Number(p.progression), id]);
}

export async function deleteProgram(id: number) {
  await run("DELETE FROM programs WHERE id = ?", [id]);
}

/** Templates (no client) and client programs of one coach; admins pass null to see all. */
export async function listPrograms(coachId: number | null, clientId?: number): Promise<Program[]> {
  const where: string[] = [];
  const args: InValue[] = [];
  if (coachId !== null) {
    where.push("coach_id = ?");
    args.push(coachId);
  }
  if (clientId !== undefined) {
    where.push("client_id = ?");
    args.push(clientId);
  }
  return (await run(`SELECT * FROM programs ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY updated_at DESC`, args)).rows.map(toProgram);
}

/** Copies a program to a client and makes it their only active program. */
export async function assignProgram(sourceId: number, clientId: number, coachId: number): Promise<Program | undefined> {
  const src = await getProgram(sourceId);
  if (!src) return undefined;
  const copy = src.clientId === clientId ? src : await createProgram({ coachId, clientId, name: src.name, notes: src.notes, days: src.days });
  if (copy.id !== src.id && !src.progression) await updateProgram(copy.id, { name: copy.name, notes: copy.notes, days: copy.days, progression: false });
  await run("UPDATE programs SET active = CASE WHEN id = ? THEN 1 ELSE 0 END WHERE client_id = ?", [copy.id, clientId]);
  return getProgram(copy.id);
}

export async function activeProgram(clientId: number): Promise<Program | undefined> {
  const r = await one("SELECT * FROM programs WHERE client_id = ? AND active = 1 ORDER BY id DESC LIMIT 1", [clientId]);
  return r ? toProgram(r) : undefined;
}

/** Cleans program days from the builder against the coach's known exercises. */
export async function cleanDays(raw: unknown, coachId: number | null): Promise<ProgramDay[]> {
  return parseDays(raw, await knownExerciseIds(coachId));
}

// ---------- workout logs ----------

export type WorkoutLog = { id: number; clientId: number; programId: number; dayKey: string; dayName: string; sets: LoggedSet[]; notes: string; startedAt?: string; finishedAt: string };

const toLog = (r: Row): WorkoutLog => ({
  id: Number(r.id),
  clientId: Number(r.client_id),
  programId: Number(r.program_id),
  dayKey: String(r.day_key),
  dayName: String(r.day_name),
  sets: json<LoggedSet[]>(r.sets_json, []),
  notes: String(r.notes),
  startedAt: r.started_at ? String(r.started_at) : undefined,
  finishedAt: String(r.finished_at),
});

export async function saveWorkout(w: { clientId: number; programId: number; dayKey: string; dayName: string; sets: LoggedSet[]; notes: string; startedAt?: string }): Promise<WorkoutLog> {
  const res = await run("INSERT INTO workout_logs (client_id, program_id, day_key, day_name, sets_json, notes, started_at) VALUES (?, ?, ?, ?, ?, ?, ?)", [
    w.clientId, w.programId, w.dayKey, w.dayName, JSON.stringify(w.sets), w.notes, w.startedAt ?? null,
  ]);
  return toLog((await one("SELECT * FROM workout_logs WHERE id = ?", [Number(res.lastInsertRowid)]))!);
}

export async function listWorkouts(clientId: number, limit = 100): Promise<WorkoutLog[]> {
  return (await run("SELECT * FROM workout_logs WHERE client_id = ? ORDER BY finished_at DESC, id DESC LIMIT ?", [clientId, limit])).rows.map(toLog);
}

export async function getWorkout(id: number): Promise<WorkoutLog | undefined> {
  const r = await one("SELECT * FROM workout_logs WHERE id = ?", [id]);
  return r ? toLog(r) : undefined;
}
