import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { createClient, type Client } from "@libsql/client";

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'student',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS media (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kind TEXT NOT NULL,
    original_name TEXT NOT NULL,
    mime TEXT NOT NULL,
    size INTEGER NOT NULL DEFAULT 0,
    storage_key TEXT NOT NULL,
    created_by INTEGER,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS courses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    kind TEXT NOT NULL DEFAULT 'workshop',
    free INTEGER NOT NULL DEFAULT 0,
    price_egp INTEGER,
    status TEXT NOT NULL DEFAULT 'waitlist',
    next_ar TEXT, next_en TEXT, last_held TEXT,
    title_ar TEXT NOT NULL, title_en TEXT NOT NULL,
    summary_ar TEXT NOT NULL DEFAULT '', summary_en TEXT NOT NULL DEFAULT '',
    audience_ar TEXT NOT NULL DEFAULT '', audience_en TEXT NOT NULL DEFAULT '',
    format TEXT NOT NULL DEFAULT 'online',
    certificate INTEGER NOT NULL DEFAULT 0,
    source_url TEXT,
    outline_json TEXT,
    cover_media_id INTEGER,
    published INTEGER NOT NULL DEFAULT 0,
    position INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS modules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    course_id INTEGER NOT NULL,
    position INTEGER NOT NULL DEFAULT 0,
    title_ar TEXT NOT NULL, title_en TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS lessons (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    module_id INTEGER NOT NULL,
    position INTEGER NOT NULL DEFAULT 0,
    type TEXT NOT NULL DEFAULT 'article',
    title_ar TEXT NOT NULL, title_en TEXT NOT NULL,
    body_ar TEXT NOT NULL DEFAULT '', body_en TEXT NOT NULL DEFAULT '',
    media_id INTEGER,
    video_url TEXT,
    duration_min INTEGER,
    free_preview INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS enrollments (
    user_id INTEGER NOT NULL,
    course_id INTEGER NOT NULL,
    granted_by INTEGER,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, course_id)
  )`,
  `CREATE TABLE IF NOT EXISTS progress (
    user_id INTEGER NOT NULL,
    lesson_id INTEGER NOT NULL,
    completed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, lesson_id)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_modules_course ON modules(course_id, position)`,
  `CREATE INDEX IF NOT EXISTS idx_lessons_module ON lessons(module_id, position)`,
  `CREATE TABLE IF NOT EXISTS inquiries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    branch TEXT NOT NULL,
    message TEXT NOT NULL,
    handled INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS seat_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    course_id INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    note TEXT NOT NULL DEFAULT '',
    decided_by INTEGER,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, course_id)
  )`,
  `CREATE TABLE IF NOT EXISTS exam_attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    lesson_id INTEGER NOT NULL,
    score INTEGER NOT NULL,
    total INTEGER NOT NULL,
    percent INTEGER NOT NULL,
    passed INTEGER NOT NULL,
    answers_json TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS idx_attempts_user_lesson ON exam_attempts(user_id, lesson_id)`,
  `CREATE TABLE IF NOT EXISTS certificates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    user_id INTEGER NOT NULL,
    course_id INTEGER NOT NULL,
    student_name TEXT NOT NULL,
    issued_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, course_id)
  )`,
  `CREATE TABLE IF NOT EXISTS exam_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    lesson_id INTEGER NOT NULL,
    started_at INTEGER NOT NULL,
    deadline INTEGER NOT NULL,
    used INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_user_lesson ON exam_sessions(user_id, lesson_id)`,
  `CREATE TABLE IF NOT EXISTS site_text (
    locale TEXT NOT NULL,
    key TEXT NOT NULL,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (locale, key)
  )`,
  `CREATE TABLE IF NOT EXISTS article_attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    article_id TEXT NOT NULL,
    score INTEGER NOT NULL,
    total INTEGER NOT NULL,
    percent INTEGER NOT NULL,
    passed INTEGER NOT NULL,
    answers_json TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS idx_article_attempts ON article_attempts(user_id, article_id)`,
  `CREATE TABLE IF NOT EXISTS article_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    article_id TEXT NOT NULL,
    started_at INTEGER NOT NULL,
    deadline INTEGER NOT NULL,
    used INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS article_certificates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    user_id INTEGER NOT NULL,
    article_id TEXT NOT NULL,
    title_en TEXT NOT NULL,
    title_ar TEXT NOT NULL,
    student_name TEXT NOT NULL,
    issued_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, article_id)
  )`,
  `CREATE TABLE IF NOT EXISTS job_applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    job_id TEXT NOT NULL DEFAULT '',
    job_title TEXT NOT NULL DEFAULT '',
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    current_role TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL DEFAULT '',
    experience_years INTEGER,
    link TEXT NOT NULL DEFAULT '',
    certifications TEXT NOT NULL DEFAULT '',
    message TEXT NOT NULL DEFAULT '',
    cv_media_id INTEGER,
    status TEXT NOT NULL DEFAULT 'new',
    locale TEXT NOT NULL DEFAULT 'en',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS page_views (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    day TEXT NOT NULL,
    path TEXT NOT NULL,
    referrer TEXT NOT NULL DEFAULT '',
    visitor TEXT NOT NULL,
    device TEXT NOT NULL DEFAULT 'desktop',
    locale TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS idx_page_views_day ON page_views(day)`,
  `CREATE TABLE IF NOT EXISTS coach_profiles (
    user_id INTEGER PRIMARY KEY,
    specialty TEXT NOT NULL DEFAULT '',
    experience_years INTEGER,
    certifications TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL DEFAULT '',
    bio TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending',
    invite_code TEXT UNIQUE,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS coach_clients (
    client_id INTEGER PRIMARY KEY,
    coach_id INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS intakes (
    client_id INTEGER PRIMARY KEY,
    data_json TEXT NOT NULL,
    health_flag INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS custom_exercises (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    coach_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    body_part TEXT NOT NULL,
    equipment TEXT NOT NULL,
    target TEXT NOT NULL DEFAULT '',
    steps_json TEXT NOT NULL DEFAULT '[]',
    media TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS exercise_media (
    exercise_id TEXT NOT NULL,
    coach_id INTEGER NOT NULL,
    media TEXT NOT NULL,
    PRIMARY KEY (exercise_id, coach_id)
  )`,
  `CREATE TABLE IF NOT EXISTS programs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    coach_id INTEGER NOT NULL,
    client_id INTEGER,
    name TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    days_json TEXT NOT NULL DEFAULT '[]',
    active INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS idx_programs_client ON programs(client_id, active)`,
  `CREATE TABLE IF NOT EXISTS workout_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id INTEGER NOT NULL,
    program_id INTEGER NOT NULL,
    day_key TEXT NOT NULL,
    day_name TEXT NOT NULL,
    sets_json TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    started_at TEXT,
    finished_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS idx_logs_client ON workout_logs(client_id, finished_at)`,
  `CREATE TABLE IF NOT EXISTS nutrition_plans (
    client_id INTEGER PRIMARY KEY,
    coach_id INTEGER NOT NULL,
    targets_json TEXT,
    meals_json TEXT NOT NULL DEFAULT '[]',
    notes TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS custom_foods (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    coach_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    name_ar TEXT NOT NULL DEFAULT '',
    kcal REAL NOT NULL,
    protein REAL NOT NULL,
    carbs REAL NOT NULL,
    fat REAL NOT NULL,
    fiber REAL NOT NULL DEFAULT 0,
    portions_json TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS food_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id INTEGER NOT NULL,
    day TEXT NOT NULL,
    meal TEXT NOT NULL,
    food_id TEXT NOT NULL,
    name TEXT NOT NULL,
    grams REAL NOT NULL,
    kcal REAL NOT NULL,
    protein REAL NOT NULL,
    carbs REAL NOT NULL,
    fat REAL NOT NULL,
    fiber REAL NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS idx_food_logs_client ON food_logs(client_id, day)`,
  `CREATE TABLE IF NOT EXISTS app_meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS backup_runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ok INTEGER NOT NULL,
    object_key TEXT NOT NULL,
    size INTEGER NOT NULL DEFAULT 0,
    error TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS password_resets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    used_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS checkins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id INTEGER NOT NULL,
    week TEXT NOT NULL,
    data_json TEXT NOT NULL,
    photos_json TEXT NOT NULL DEFAULT '[]',
    reply TEXT NOT NULL DEFAULT '',
    replied_by INTEGER,
    replied_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (client_id, week)
  )`,
  `CREATE TABLE IF NOT EXISTS event_registrations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id TEXT NOT NULL,
    user_id INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (event_id, user_id)
  )`,
  `CREATE TABLE IF NOT EXISTS lesson_watch (
    user_id INTEGER NOT NULL,
    lesson_id INTEGER NOT NULL,
    position_sec REAL NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, lesson_id)
  )`,
  `CREATE TABLE IF NOT EXISTS site_collections (
    name TEXT PRIMARY KEY,
    json TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  // rate limits that must hold across Cloudflare's many servers (sign-in, sign-up, password reset)
  `CREATE TABLE IF NOT EXISTS rate_hits (
    key TEXT NOT NULL,
    at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_rate_hits ON rate_hits(key, at)`,
  `CREATE TABLE IF NOT EXISTS peak_meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )`,
];

/** Columns added after the first release. SQLite has no ADD COLUMN IF NOT EXISTS, so a duplicate is ignored. */
const ADD_COLUMNS = [
  `ALTER TABLE lessons ADD COLUMN exam_json TEXT`,
  `ALTER TABLE courses ADD COLUMN discount_percent INTEGER`,
  `ALTER TABLE users ADD COLUMN phone TEXT`,
  `ALTER TABLE users ADD COLUMN job_title TEXT`,
  `ALTER TABLE users ADD COLUMN news_ok INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE inquiries ADD COLUMN phone TEXT`,
  `ALTER TABLE courses ADD COLUMN discount_ends TEXT`,
  `ALTER TABLE exam_attempts ADD COLUMN status TEXT NOT NULL DEFAULT 'graded'`,
  `ALTER TABLE exam_attempts ADD COLUMN detail_json TEXT`,
  `ALTER TABLE exam_attempts ADD COLUMN manual_json TEXT`,
  `ALTER TABLE exam_attempts ADD COLUMN reviewed_by INTEGER`,
  `ALTER TABLE programs ADD COLUMN progression INTEGER NOT NULL DEFAULT 1`,
  `ALTER TABLE users ADD COLUMN session_version INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE checkins ADD COLUMN videos_json TEXT NOT NULL DEFAULT '[]'`,
  `ALTER TABLE modules ADD COLUMN description_en TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE modules ADD COLUMN description_ar TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE lessons ADD COLUMN required INTEGER NOT NULL DEFAULT 1`,
  `ALTER TABLE lessons ADD COLUMN duration_sec INTEGER`,
];

type Holder = { client?: Client; ready?: Promise<void> };
const holder: Holder = ((globalThis as unknown as { __peakDb?: Holder }).__peakDb ??= {});

/** Changes whenever a table or column is added, so the schema is only (re)applied after an update. */
const SCHEMA_VERSION = `${SCHEMA.length}.${ADD_COLUMNS.length}.${SCHEMA.join("").length + ADD_COLUMNS.join("").length}`;

/**
 * Creates missing tables and columns. On Cloudflare every new server instance starts cold, so a database that is
 * already up to date is recognised with one quick read instead of some twenty statements.
 */
async function prepare(client: Client) {
  try {
    const r = await client.execute("SELECT value FROM peak_meta WHERE key = 'schema'");
    if (r.rows[0]?.value === SCHEMA_VERSION) return;
  } catch {
    // no peak_meta table yet: a new database
  }
  await client.batch(SCHEMA.map((sql) => ({ sql, args: [] })), "write");
  for (const sql of ADD_COLUMNS) {
    try {
      await client.execute(sql);
    } catch (e) {
      if (!(e instanceof Error && /duplicate column/i.test(e.message))) throw e;
    }
  }
  await client.execute({ sql: "INSERT INTO peak_meta (key, value) VALUES ('schema', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", args: [SCHEMA_VERSION] });
}

export function dbUrl(): string {
  return process.env.PEAK_DB_URL ?? process.env.TURSO_DATABASE_URL ?? "file:./data/peak.db";
}

export async function db(): Promise<Client> {
  if (!holder.client) {
    const url = dbUrl();
    if (url.startsWith("file:")) mkdirSync(dirname(url.slice("file:".length)), { recursive: true });
    holder.client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
    const client = holder.client;
    holder.ready = prepare(client).catch((e) => {
      // forget the failed start, so the next request tries again instead of failing until a restart
      holder.client = undefined;
      holder.ready = undefined;
      client.close();
      throw e;
    });
  }
  const client = holder.client;
  await holder.ready;
  return client;
}
