import { SubmitButton } from "@/components/admin/SubmitButton";
import { requireAdmin } from "@/lib/auth";
import { backupBucket, lastBackups } from "@/lib/backup";
import { storageStatus } from "@/lib/storage-health";
import { backupNowAction } from "../actions";

export const dynamic = "force-dynamic";

const mb = (n: number) => `${(n / 1024 / 1024).toFixed(n < 1024 * 1024 ? 2 : 1)} MB`;

/** Where the site's data lives, the nightly backups, and how to set up and restore. */
export default async function BackupsPage({ searchParams }: { searchParams: Promise<{ done?: string; error?: string }> }) {
  await requireAdmin();
  const status = storageStatus();
  const bucket = backupBucket();
  const [runs, copies] = await Promise.all([lastBackups(10), bucket ? bucket.list("backups/").catch(() => null) : Promise.resolve(null)]);
  const { done, error } = await searchParams;
  const ok = (good: boolean) => (good ? "text-emerald-400" : "text-red-300");

  return (
    <div className="mx-auto max-w-[960px] px-6 py-10" data-backups-page>
      <h1 className="text-[32px]">Storage and backups</h1>

      <section className="mt-8 grid gap-3 rounded-[20px] border border-white/10 bg-navy-deep p-6 text-[15px]">
        <h2 className="text-[20px]">Where the data lives</h2>
        <p>
          Database:{" "}
          <span className={ok(status.database !== "temporary")} data-db-status={status.database}>
            {status.database === "volume" ? "on a permanent volume (kept between updates)" : status.database === "hosted" ? "on Turso, the hosted database (kept between updates)" : "on the server disk (wiped on every update in production)"}
          </span>
        </p>
        <p>
          Uploaded files:{" "}
          <span className={ok(status.files === "r2")} data-files-status={status.files}>
            {status.files === "r2" ? "in the private Cloudflare R2 bucket" : "on the server disk (fine on this computer, lost on updates in production)"}
          </span>
        </p>
      </section>

      <section className="mt-8 rounded-[20px] border border-white/10 bg-navy-deep p-6 text-[15px]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-[20px]">Nightly backups</h2>
          <div className="flex flex-wrap items-center gap-3">
            {/* a plain link: this downloads a file, it is not a page to navigate to */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/admin/backups/download" className="inline-flex min-h-[36px] items-center rounded-full border border-white/30 px-4 text-[14px] font-semibold text-white hover:border-gold" data-backup-download>
              Download a copy
            </a>
            {bucket && (
              <form action={backupNowAction}>
                <SubmitButton size="sm" pendingText="Backing up..." data-backup-now>
                  Back up now
                </SubmitButton>
              </form>
            )}
          </div>
        </div>
        {!bucket ? (
          <p className="mt-3 text-gold" data-backups-off>
            Nightly copies need the R2 variables (see the steps below). Until then, use Download a copy once a week and keep the file somewhere private: it holds all your members&apos; data.
          </p>
        ) : (
          <p className="mt-3 text-mist">Every night after 03:00 Cairo time. Keeps the last 30 days and one copy per month for 12 months.</p>
        )}
        {done && <p className="mt-3 text-emerald-400">Backup saved: {done}</p>}
        {error && <p className="mt-3 text-red-300">Backup failed: {error}</p>}
        {runs.length > 0 && (
          <ul className="mt-4 grid gap-1 text-[14px]">
            {runs.map((r, i) => (
              <li key={i} className={r.ok ? "text-mist" : "text-red-300"}>
                {r.at} UTC · {r.ok ? `${r.key} · ${mb(r.size)}` : `failed: ${r.error}`}
              </li>
            ))}
          </ul>
        )}
        {copies && (
          <p className="mt-4 text-[14px] text-ash">
            Copies in the bucket: {copies.length}, total {mb(copies.reduce((s, c) => s + c.size, 0))}.
          </p>
        )}
      </section>

      <section className="mt-8 grid gap-3 rounded-[20px] border border-white/10 bg-navy-deep p-6 text-[15px] text-mist">
        <h2 className="text-[20px] text-white">Turn on nightly copies (once)</h2>
        <ol className="grid list-decimal gap-2 ps-5">
          <li>
            In Cloudflare, create a private R2 bucket and an R2 API token with read and write access to it. Add <code>R2_ACCOUNT_ID</code>, <code>R2_ACCESS_KEY_ID</code>, <code>R2_SECRET_ACCESS_KEY</code> and <code>R2_BUCKET</code> in Render. Type the keys there yourself; never send them in a chat or email.
          </li>
          <li>Deploy again. This page should show both lines in green, and the first copy runs that night (or press Back up now).</li>
        </ol>
        <h2 className="mt-4 text-[20px] text-white">Restore a backup</h2>
        <ol className="grid list-decimal gap-2 ps-5">
          <li>Take a downloaded copy, or download the day you need from <code>backups/daily/</code> in the Cloudflare bucket.</li>
          <li>Unzip it (it is a gzip file) to get a <code>.db</code> file, and rename it <code>peak-restored.db</code>.</li>
          <li>With the Turso command line, run <code>turso db create peak-restored --from-file peak-restored.db</code>, then create a token for the new database.</li>
          <li>In Render, change <code>TURSO_DATABASE_URL</code> and <code>TURSO_AUTH_TOKEN</code> to the new database and deploy again.</li>
        </ol>
        <p className="text-[14px]">Uploaded files are not part of these copies: they already live in R2, which keeps every file in several places.</p>
      </section>
    </div>
  );
}
