# Peak courses platform: design

Date: 2026-10-23. Scope: the Courses tab first. Other branches (Facilities, Corporate, Online Coaching, exams) follow on the same base.

## Intent

Peak runs courses without the owner at a laptop. The owner uploads videos, writes articles, attaches files and publishes courses from an admin page on a phone. Students sign in, open the lessons they have access to, and track progress.

## Decided by the owner

- Videos: upload files from the admin page, or paste a YouTube/Vimeo link.
- Access: students create an account. Free courses open at once. Paid courses unlock when the owner approves a student in admin. Online payment comes later.
- Look: the supplied Hero-1 style (dark canvas, light beams, pill search bar and suggestion pills) in Peak colors, shadcn structure with `components/ui`.

## Goals

- Smooth, dynamic public catalog: live search, filter pills, animated layout, no page reloads.
- Course page with curriculum, what's included, preview lessons and a clear enroll or continue action.
- Lesson player: video (uploaded or embedded), articles (markdown), downloadable files, progress per lesson and per course.
- Admin: create and edit courses, modules and lessons; upload videos, files and covers; publish; manage students and grant or revoke access.
- Arabic and English for all public text; Arabic RTL stays correct.

## Non-goals (this round)

- Online payment, exams and certificates, live sessions, comments, email notifications.
- The Facilities, Corporate and Online Coaching tabs.

## My calls (owner has not seen these)

- **Database:** libSQL (SQLite-compatible). Local file in dev, Turso when deployed, same code.
- **Files:** stored behind a small storage interface. Local disk in development; an S3-compatible bucket (Cloudflare R2) when deployed. Videos stream with range requests after an access check.
- **Auth:** email and password, scrypt hashing, signed session cookie. The first admin comes from environment variables.
- **Content:** articles are markdown, sanitized before display. The three existing courses are seeded once as published courses.
- **Motion:** the `motion` library for the catalog layout animation, card entrance and the progress bar; reduced motion respected.

## Data

users, courses, modules, lessons, media, enrollments, progress. Courses and lessons carry Arabic and English fields.

## Done means

Admin can create a course with a video upload, an article and a file, publish it, grant a student access; the student signs in, plays the video, reads the article, completes lessons and sees progress. All verified by browser tests.
