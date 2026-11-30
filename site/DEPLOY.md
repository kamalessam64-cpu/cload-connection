# Putting the site online for free (Render + Turso)

The site runs as a free Render web service. Its database lives on Turso (free, always on) because a free
Render service starts on a fresh disk after every deploy or restart. Keys and passwords are typed only into
the Turso and Render dashboards, never into code or chat.

## 1. Database on Turso (about 5 minutes)

1. Sign up at https://turso.tech with your GitHub account.
2. Create a database, for example `peak`, in the **Frankfurt** region.
3. On the database page copy its URL (it starts with `libsql://`).
4. Create a database token and copy it. Keep both for step 2.

## 2. Website on Render (about 10 minutes)

1. Sign up at https://render.com with the same GitHub account.
2. Choose **New → Blueprint** and pick the private repository `peak-performers-site`. Render reads `render.yaml`.
3. Fill in the values it asks for:
   - `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`: from step 1.
   - `ADMIN_EMAIL` and `ADMIN_PASSWORD`: the admin account the site creates on its first start.
   - `NEXT_PUBLIC_SITE_URL`: `https://peak-performers.onrender.com` for now (your own domain later).
   - `EXAMS_KEY`: open `site/.env.local` on your laptop and copy the long value after `EXAMS_KEY=`. It unlocks the
     exams of the two recorded courses. Without it those courses are not added. Keep a copy in a password manager.
   - The mail and `R2_*` values can stay empty for now.
4. Create it. The first build takes about 5 to 10 minutes. The site is then at `https://peak-performers.onrender.com`
   (Render shows the exact address) and opens on any phone or computer.

The courses, the two recorded workshops and their exams are added automatically on the first start. Content you
edited on this laptop is not copied; it can be moved to Turso separately if needed.

## Good to know about the free plan

- After 15 minutes without visitors the site sleeps; the next visit wakes it in about a minute.
- **Uploads:** photos and videos uploaded in admin are lost when the site restarts until file storage is set up.
  Add Cloudflare R2 (10 GB free, needs a card on file) by filling the four `R2_*` values in Render.
  Another S3-compatible service also works: add `R2_ENDPOINT` and `R2_REGION` too.
- **Backups:** Turso only keeps restore points for 24 hours. In admin, open **Storage and backups** and use
  **Download a copy** once a week, or add the `R2_*` values to get a copy every night (kept for 30 days). The steps
  to restore are on the same page. A copy holds all your members' data, so keep it somewhere private.
- **Emails** (password reset, check-ins) need `RESEND_API_KEY` and `MAIL_FROM` from https://resend.com (free plan).
- Every push to the `main` branch on GitHub deploys the site again automatically.

## Your own domain

1. Buy a domain from any registrar (about 10 USD a year; free domains are no longer reliable).
2. In Render open the service, **Settings → Custom Domains**, and add the domain.
3. At the registrar add the DNS records Render shows. HTTPS is set up for free automatically.
4. Change `NEXT_PUBLIC_SITE_URL` in Render to the new address and deploy again.
