# Putting the Peak Performers site on Cloudflare

The site is the full Next.js app (not a saved page), built for Cloudflare Workers with OpenNext.
Every button, menu and form works because the real app code runs, unlike the earlier trial upload,
which was a saved copy of one page with no app code behind it.

## What you need (and what it costs)

| Piece | Service | Why this one | Cost |
|---|---|---|---|
| Hosting | **Cloudflare Workers, Paid plan** | Runs the site worldwide, close to Egypt and the Gulf. The site is 3.4 MB compressed, over the free plan's 3 MB limit, and sign-in needs more than the free plan's 10 ms of compute. | $5 a month |
| Database | **Turso** (hosted SQLite) | The site's code already speaks Turso, so no rewrite and no risk. Pick the Frankfurt region (closest to Cairo). | Free plan is enough to start |
| Files (videos, photos, PDFs) | **Cloudflare R2** | No download fees, which matters for course videos. | Free up to 10 GB, then about $0.015 per GB a month |
| Email | **Resend** | Password resets and inquiry alerts. | Free up to 3,000 emails a month |
| Domain | **Cloudflare Registrar** | Sells domains at cost, with no markup, and connects to the site in one click. | About $10 a year for a .com |

**Why not Cloudflare D1 for the database?** It would mean rewriting every database call in the site
(over 40 files) for no gain at this size. Turso is the same kind of database and already works.
D1 can be considered later if the site grows a lot.

### Domain suggestions

Check these in order in Cloudflare (Domain Registration > Register Domains), and take the first one that's free:

1. `peakperformers.co`: matches your Instagram @peakperformers.co.
2. `peak-performers.com`
3. `peakperformers.academy` (a good fit for the coaching courses)

`.com.eg` is not sold by Cloudflare. If you also want it, buy it from an Egyptian registrar and point it to Cloudflare.

## One-time setup (about 30 minutes)

You do these steps in your own accounts, because they involve payment and passwords.

1. **Cloudflare:** create an account, then go to Workers & Pages > Plans and choose Workers Paid ($5).
2. **R2:** go to R2 > Create bucket and name it `peak-files`. Then go to R2 > Manage API tokens and create a token with
   "Object Read & Write" on that bucket. Keep the Access Key ID and the Secret Access Key.
   Add a CORS rule on the bucket so the admin can upload big videos straight from the browser:
   ```json
   [{ "AllowedOrigins": ["https://YOUR-DOMAIN"], "AllowedMethods": ["PUT"], "AllowedHeaders": ["content-type"], "MaxAgeSeconds": 3600 }]
   ```
3. **Turso:** create a database in Frankfurt. Copy its URL (it starts with `libsql://`) and create a token for it.
   If you already have the live database file from your laptop (`site/data/peak.db`), upload it:
   `turso db create peak --from-file site/data/peak.db`.
4. **Secrets:** on your PC, in the `site` folder, run each line below. Each one asks for the value; paste it there.
   Never write these values in a file, a chat or the code.
   ```
   npx wrangler login
   npx wrangler secret put AUTH_SECRET          (a long random text, at least 32 characters)
   npx wrangler secret put ADMIN_EMAIL
   npx wrangler secret put ADMIN_PASSWORD
   npx wrangler secret put TURSO_DATABASE_URL
   npx wrangler secret put TURSO_AUTH_TOKEN
   npx wrangler secret put R2_ACCOUNT_ID
   npx wrangler secret put R2_ACCESS_KEY_ID
   npx wrangler secret put R2_SECRET_ACCESS_KEY
   npx wrangler secret put R2_BUCKET             (peak-files)
   npx wrangler secret put CRON_SECRET           (another long random text, for the nightly backup)
   npx wrangler secret put EXAMS_KEY             (from site/.env.local on your laptop)
   npx wrangler secret put RESEND_API_KEY        (optional, for emails)
   npx wrangler secret put OWNER_EMAIL           (optional, where inquiry alerts go)
   ```
5. **Publish:** in `site/wrangler.jsonc`, set `SITE_URL` to your domain. Then run:
   ```
   npm ci
   NEXT_PUBLIC_SITE_URL=https://YOUR-DOMAIN npm run cf:deploy
   ```
   (On Windows PowerShell: `$env:NEXT_PUBLIC_SITE_URL="https://YOUR-DOMAIN"; npm run cf:deploy`.)
6. **Domain:** in Cloudflare, go to Workers & Pages > peak-performers > Settings > Domains & Routes > Add > Custom domain.
7. **Cloudflare settings to leave OFF** (they break buttons on modern sites): Speed > Optimization > **Rocket Loader**,
   and Scrape Shield > **Email Address Obfuscation**.
8. **Extra protection (free):** Security > WAF > Rate limiting rules: add one rule, "URI Path contains /admin/login",
   10 requests per minute per IP, action Block.

## Every later update

```
npm ci
npm test
NEXT_PUBLIC_SITE_URL=https://YOUR-DOMAIN npm run cf:deploy
```

To try the Cloudflare build on your PC first: `npm run cf:preview` (put test values in a `.dev.vars` file; it's ignored by git).

## How it differs from the Render setup

- **Uploads** go to R2. Admin uploads go straight from the browser to R2 with a 15-minute signed link, so videos
  bigger than Cloudflare's 100 MB request limit still work.
- **Check-in photos** are shrunk and re-saved in the browser, and the server strips any hidden data (camera, date,
  GPS) that's left. This replaces the `sharp` image library, which can't run on Workers.
- **Backups:** a Cron Trigger runs every night at about 03:15 Cairo time and saves `backups/daily/peak-DAY.sql.gz` in R2
  (30 daily and 12 monthly copies are kept). To restore one: `gunzip peak-DAY.sql.gz`, then
  `turso db shell NEW-DB < peak-DAY.sql`. Admin > Backups also downloads a copy at any time.
- **Rate limits** on sign-in, sign-up and password reset are stored in the database, so they hold across all of
  Cloudflare's servers.
