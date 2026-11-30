# Peak Performers website: design

Date: 2026-10-21. Status: draft for approval. Items marked **[My call]** were not decided by the owner.

## Intent

Make Peak Performers official and authentic online. The owner will run it remotely while traveling, so it must run itself day to day and be manageable from a phone. All content must have a scientific background, and the build must follow a realistic route map.

## The four branches (all shown on the site from day one)

1. **Academy.** Courses and online courses for coaches, shared materials, and online exams for subscribers.
2. **Facilities.** Facility management and collaborations.
3. **Corporate.** Employee enhancement and development through sport and activities.
4. **Online Coaching.** Online training programs and nutrition plans.

## Users

- **Clients** of online programs (first users, with coaches).
- **Coaches** (first users): consume courses, share materials, take exams.
- **Companies and facility partners:** start with inquiry forms, then member views.
- **Owner/admin:** manages everything from a phone.

## Goals

- One official bilingual (Arabic RTL and English) site presenting all four branches.
- Accounts, subscriptions and payments that work without the owner present.
- Coaches can take courses and exams; clients receive programs and nutrition plans.
- Admin area usable on a phone, alerting only when a decision is needed.
- Every scientific claim traceable to a source supplied or approved by the owner.

## Non-goals and anti-goals

- No invented credentials, testimonials, statistics, prices, partners or science claims. Placeholders are marked until real content exists.
- Not a clone of Moodle or of the Dala site.
- Failure even if it "works": the owner has to open a laptop to run daily operations, or the site looks like a generic gym template.

## Look and feel

The owner asked for the Dala style (`DESIGN.md`) in Peak colors. Structure comes from Dala; palette, logo and voice come from the `peak-performers-brand` skill. Hex values in that guide are estimates until the master files arrive.

**From Dala (marketing pages):**
- Full-bleed dark canvas with generous space, one or two elements per screen, max width 1280px, 60-120px between sections.
- Huge left-aligned headlines at weight 400 with tight negative tracking, ultra-light (weight 200) 18px body, small uppercase labels.
- Text floats on the canvas: no cards, borders or shadows on marketing pages. 24px radius for the few containers that exist.
- One filled pill action per view. Ghost text links. Flat colors, no gradients on interface parts.
- A signature animated particle hero: outlined triangles forming a mark (a peak or mountain shape instead of a brain), in Peak colors.
- Zigzag two-column sections: text on one side, visual on the other.

**Peak palette mapped to Dala's roles:**

| Dala role | Peak value |
|---|---|
| Void canvas | Midnight Navy #07122E (not pure black) |
| Primary action pill | Peak Gold #F0B82E with dark navy text |
| Emphasis label and highlight word | Sky Blue #5CC8FF (one highlight per headline) |
| Muted text | gray-blue tints of white |
| Particles | gold, Electric Blue #2F8CFF, Sky Blue, white; Alert Red never |

**Fonts:** Montserrat (Dala's Neue Montreal stand-in) at weights 200/400/600 for Latin, Cairo for Arabic at matching weights, which needs a legibility check at weight 200. **[My call]**

**Where Peak overrides Dala [My call]:** member and admin areas (programs, exams, payments, tables) need structure, so they use Deep Navy #0C1D49 panels and tables. Marketing pages stay card-free. The logo comes from `assets/logo.webp`, never recolored, once per page.

## Route map

1. **Foundation.** Domain, brand setup, public site with all four branches, science page, inquiry forms, bilingual.
2. **Online Coaching.** Accounts, subscriptions and payments, delivery of training programs and nutrition plans, admin basics.
3. **Academy.** Coach courses, material sharing, online exams for subscribers, certificates.
4. **Facilities and Corporate.** Collaboration requests, company packages, company reporting.

Each phase is released on its own. Phase order is a **[My call]**: it puts revenue and the first users (clients, coaches) first.

## Technical choices **[My call]**

- **Stack:** Next.js site with Supabase (accounts, database, file storage) hosted on Vercel; payments through a provider that supports Egypt and the owner's region (Paymob is the likely fit; confirmed in Phase 2).
- **Why not Moodle:** it covers exams and courses well, but needs PHP hosting and upgrades the owner would have to maintain while traveling, and its look is hard to bring to the Peak brand. Revisit for Academy only if the custom exam features become too heavy.
- **Domain and hosting:** none exist yet. The owner buys a domain (suggested: a .com for Peak Performers, availability to be checked); I set up hosting.
- **Content storage:** coach materials and exam data live in Supabase; admin edits them through the admin area, not through code.

## Left to the builder

Page layouts, exam question types, the admin interface details, email notices, analytics, and security hardening (accounts, payments, file uploads).

## Open items for the owner

- Domain name preference.
- Real content: branch descriptions, coach bios, program and nutrition plan content, prices, scientific sources.
- Payment provider account and business details for Phase 2.
- Master logo and exact brand values.
