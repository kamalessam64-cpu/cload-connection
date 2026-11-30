# Peak Performers Phase 1 (Foundation) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the public bilingual (Arabic RTL / English) Peak Performers site presenting all four branches, a science page and working inquiry forms.

**Architecture:** Next.js (App Router, TypeScript) with `next-intl` for `ar`/`en` routes under `/[locale]`. Styling is Tailwind v4 with Peak tokens. Inquiries are saved to a Supabase table and emailed to the owner. Phases 2-4 (accounts, payments, Academy, Facilities/Corporate tools) get their own plans after this ships.

**Tech Stack:** Next.js, TypeScript, Tailwind v4, next-intl, Supabase (Postgres), Resend (email), Vitest + Testing Library, Playwright, Vercel.

**Spec:** `D:\peak web page\docs\2026-10-21-peak-website-design.md`

## Global Constraints

- Colors: Midnight Navy `#07122E`, Deep Navy `#0C1D49`, Peak Gold `#F0B82E`, Bright Gold `#FFD23F`, Sky Blue `#5CC8FF`, Electric Blue `#2F8CFF`. Alert Red `#FF2D3B` is never used on marketing pages.
- Fonts: Montserrat (Latin), Cairo (Arabic), weights 200/400/600. Headlines weight 400, body weight 200.
- Marketing pages: no cards, borders or shadows; one filled gold pill action per view; max width 1280px; 60-120px between sections; 24px radius for any container.
- Logo is `assets/logo.webp` from the brand skill folder, never recolored, once per page.
- Both `ar` (dir=rtl) and `en` (dir=ltr) for every page.
- No invented prices, credentials, testimonials, statistics, partners or science claims. Unwritten content is a visible `TODO(content)` placeholder in a content file, never in components.
- Brand voice: short, confident, mechanism-backed, no hype, no result guarantees.

## Review Focus

- Arabic page rendered LTR or with mirrored-wrong layout: `/ar` must be `dir="rtl"` with the nav and the zigzag sections mirrored.
- Visitor with `prefers-reduced-motion`: particle hero must render static, not animate.
- Inquiry form submitted twice, empty, or with a bot-filled honeypot: no duplicate rows, clear error, bot silently dropped.
- Supabase or email provider down at submit time: visitor sees a retry message and the inquiry is not reported as sent.
- Unknown locale or page (`/fr`, `/ar/nope`): friendly 404 in a valid locale.

---

### Task 1: Project scaffold, tooling and git

**Files:**
- Create: Next.js project in `D:\peak web page\site\` (TypeScript, App Router, Tailwind v4, ESLint), `site/vitest.config.ts`, `site/playwright.config.ts`, `site/.gitignore` entries for `.env*`
- Modify: init git at `D:\peak web page` with `.superpowers/` ignored

- [ ] **Step 1:** `git init` in `D:\peak web page`, add `.gitignore` with `.superpowers/`, `site/node_modules`, `site/.next`, `.env*`.
- [ ] **Step 2:** Scaffold with `npx create-next-app@latest site --ts --tailwind --app --eslint --no-src-dir --import-alias "@/*"`; add `next-intl`, `vitest`, `@testing-library/react`, `@playwright/test`.
- [ ] **Step 3:** Write `site/tests/smoke.test.ts` asserting `1 + 1 === 2`; run `npx vitest run`. Expected: PASS (proves the test runner works).
- [ ] **Step 4:** `npm run build` in `site/`. Expected: build succeeds.
- [ ] **Step 5:** Commit `chore: scaffold site`.

### Task 2: Design tokens and fonts

**Files:**
- Create: `site/app/globals.css` token block, `site/lib/fonts.ts`
- Test: `site/tests/tokens.test.ts`

**Interfaces:**
- Produces: CSS variables `--color-navy`, `--color-navy-deep`, `--color-gold`, `--color-gold-bright`, `--color-sky`, `--color-electric`, `--text-display`, `--text-heading`, `--text-body`; `export const latinFont, arabicFont` (next/font) in `lib/fonts.ts`.

- [ ] **Step 1:** Test reads `globals.css` and asserts it contains `--color-navy: #07122E` and `--color-gold: #F0B82E` and does not contain `#FF2D3B`. Run; expected FAIL.
- [ ] **Step 2:** Define tokens (colors above, display 113px / heading-lg 78px / heading 48px / body 18px with the Dala tracking values from the design document) in `@theme`; load Montserrat and Cairo weights 200/400/600 via `next/font/google`.
- [ ] **Step 3:** Run test; expected PASS. Commit `feat: peak design tokens`.

### Task 3: i18n routing and RTL

**Files:**
- Create: `site/i18n/routing.ts`, `site/middleware.ts`, `site/app/[locale]/layout.tsx`, `site/messages/ar.json`, `site/messages/en.json`, `site/app/[locale]/not-found.tsx`
- Test: `site/tests/e2e/locale.spec.ts`

**Interfaces:**
- Produces: locales `['ar','en']`, default `ar`; layout sets `<html lang dir>` (`rtl` for `ar`); `t(key)` via next-intl.

- [ ] **Step 1:** Playwright test: `/ar` has `html[dir=rtl][lang=ar]`; `/en` has `dir=ltr`; `/fr` and `/ar/nope` show the not-found page inside a valid locale (Review Focus 1, 5). Run; expected FAIL.
- [ ] **Step 2:** Implement routing, middleware redirect from `/` using Accept-Language (fallback `ar`), layout applying fonts per locale, localized not-found.
- [ ] **Step 3:** Run tests; expected PASS. Commit `feat: bilingual routing with rtl`.

### Task 4: Layout shell (nav, footer, language switch)

**Files:**
- Create: `site/components/SiteNav.tsx`, `site/components/SiteFooter.tsx`, `site/components/LocaleSwitch.tsx`, `site/components/PillButton.tsx`, `site/public/brand/logo.webp` (copied from the brand skill assets)
- Test: `site/tests/SiteNav.test.tsx`

**Interfaces:**
- Produces: `PillButton({ href: string; children: ReactNode }): JSX.Element` (gold fill, navy text, 24px radius, uppercase tracked label); `SiteNav()` with links Branches, Science, Contact and one `PillButton` "Sign in" placeholder linking to `/[locale]/contact` until Phase 2.

- [ ] **Step 1:** Test: nav renders logo once, exactly one `PillButton`, links in both locales. Run; expected FAIL.
- [ ] **Step 2:** Implement components; transparent nav on navy, ghost text links, footer with brand line "Performance is not random. It is engineered." and `Designed for:` line.
- [ ] **Step 3:** Run; expected PASS. Commit `feat: layout shell`.

### Task 5: Particle hero

**Files:**
- Create: `site/components/ParticleHero.tsx`, `site/lib/particles.ts`
- Test: `site/tests/particles.test.ts`, `site/tests/ParticleHero.test.tsx`

**Interfaces:**
- Produces: `buildPeakPoints(count: number, seed: number): { x: number; y: number; color: string }[]` (deterministic points inside a mountain-peak outline, colors drawn only from gold, electric blue, sky blue, white); `ParticleHero()` canvas component.

- [ ] **Step 1:** Tests: `buildPeakPoints(500, 1)` is deterministic, returns 500 points, all colors in the allowed set (never red), all x/y within 0..1. With `prefers-reduced-motion: reduce` mocked, the component renders a static canvas frame and starts no `requestAnimationFrame` loop (Review Focus 2). Run; expected FAIL.
- [ ] **Step 2:** Implement outlined 1-2px triangles drawn on canvas with slow drift; cap particle count lower on narrow screens; pause when tab hidden.
- [ ] **Step 3:** Run; expected PASS. Commit `feat: particle hero`.

### Task 6: Content files and home page

**Files:**
- Create: `site/content/branches.ts`, `site/app/[locale]/page.tsx`, `site/components/SectionBlock.tsx`
- Test: `site/tests/branches.test.ts`, `site/tests/e2e/home.spec.ts`

**Interfaces:**
- Produces: `export const branches: { slug: 'academy'|'facilities'|'corporate'|'coaching'; title: {ar:string;en:string}; summary: {ar:string;en:string}; status: 'live'|'coming-soon' }[]` with exactly the four slugs; `SectionBlock({ label, headline, body, visual, flip })` (zigzag text/visual, flips with `flip`, mirrors under RTL).

- [ ] **Step 1:** Tests: `branches` has the four slugs, each with non-empty `ar` and `en` strings, none containing a price or number claim; home page shows the hero, four branch sections, one gold pill (Review Focus implied by Global Constraints). Run; expected FAIL.
- [ ] **Step 2:** Write branch copy in the brand voice from the design document's branch definitions only (no invented facts), implement the home page with the hero and four zigzag sections.
- [ ] **Step 3:** Run; expected PASS. Commit `feat: home page`.

### Task 7: Branch pages and science page

**Files:**
- Create: `site/app/[locale]/branches/[slug]/page.tsx`, `site/app/[locale]/science/page.tsx`, `site/content/science.ts`
- Test: `site/tests/e2e/pages.spec.ts`

**Interfaces:**
- Consumes: `branches` from Task 6.
- Produces: `science: { principle: {ar:string;en:string}; mechanism: {ar:string;en:string}; source?: { citation: string; url?: string } }[]`. Entries without `source` render a visible `TODO(content)` marker in development and are excluded from the production build output.

- [ ] **Step 1:** Test: each of four `/en/branches/<slug>` and `/ar/branches/<slug>` returns 200 with its title; an unknown slug 404s; the science page in production mode lists only entries that have a `source`. Run; expected FAIL.
- [ ] **Step 2:** Implement pages; branch pages state what is live now versus coming soon and link to the inquiry form with the branch preselected.
- [ ] **Step 3:** Run; expected PASS. Commit `feat: branch and science pages`.

### Task 8: Inquiry form, storage and owner email

**Files:**
- Create: `supabase/migrations/0001_inquiries.sql`, `site/app/[locale]/contact/page.tsx`, `site/app/api/inquiries/route.ts`, `site/lib/inquiries.ts`, `site/lib/email.ts`
- Test: `site/tests/inquiries.test.ts`

**Interfaces:**
- Produces: `submitInquiry(input: { name: string; email: string; branch: Slug; message: string; website?: string }, deps: { insert: (row) => Promise<void>; notify: (row) => Promise<void> }): Promise<{ ok: true } | { ok: false; reason: 'invalid' | 'unavailable' }>`; table `inquiries(id uuid pk, created_at, name, email, branch, message, handled bool default false)` with row-level security allowing only server inserts.

- [ ] **Step 1:** Tests with fake deps: valid input inserts once and notifies once; empty name/invalid email returns `invalid` and inserts nothing; filled `website` honeypot returns `ok:true` and inserts nothing; `insert` throwing returns `unavailable` and does not notify; the same email+message within 60 seconds is deduplicated (Review Focus 3, 4). Run; expected FAIL.
- [ ] **Step 2:** Implement `submitInquiry`, the API route wiring Supabase and Resend, a rate limit per IP, and the form with clear localized success and retry messages.
- [ ] **Step 3:** Run; expected PASS. Commit `feat: inquiry form`.

### Task 9: Accessibility, SEO and responsive checks

**Files:**
- Create: `site/app/sitemap.ts`, `site/app/robots.ts`, per-page metadata with `alternates.languages`
- Test: `site/tests/e2e/quality.spec.ts`

- [ ] **Step 1:** Playwright checks at 375px and 1280px widths: no horizontal scroll, every page has a title and meta description, `hreflang` links for `ar`/`en`, sitemap lists all pages in both locales, text contrast of body on navy meets WCAG AA (check light weight 200 Arabic body specifically; if it fails, raise Arabic body weight to 300 and note it). Run; expected FAIL.
- [ ] **Step 2:** Implement metadata and fixes. Run; expected PASS. Commit `feat: seo and accessibility`.

### Task 10: Deploy

**Files:**
- Create: `site/.env.example`, `docs/DEPLOY.md`

- [ ] **Step 1:** With the owner's domain, create the Vercel project and Supabase project, set env vars (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `OWNER_EMAIL`) in Vercel only, run the migration, and deploy a preview first.
- [ ] **Step 2:** Verify on the preview URL: both locales load, a test inquiry arrives by email and appears in the table. Expected: PASS. Then promote to production on the domain.

**Owner actions needed:** buy the domain, create Vercel, Supabase and Resend accounts, and supply real content for the placeholders. Account creation and payments are done by the owner, not by me.
