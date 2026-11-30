import type { Metadata } from "next";
import Link from "next/link";
import { adminLogoutAction } from "./actions";
import { getCurrentUser } from "@/lib/auth";
import { latinFont } from "@/lib/fonts";
import { countPendingCoaches } from "@/lib/coaching-repo";
import { countNewApplications, countOpenInquiries, countPendingRequests, countPendingReviews } from "@/lib/repo";
import { storageStatus, warnAboutStorage } from "@/lib/storage-health";
import "../globals.css";

export const metadata: Metadata = { title: "Peak admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

function Count({ n }: { n: number }) {
  if (!n) return null;
  return <span className="ms-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-gold px-1.5 text-[12px] font-semibold text-navy">{n}</span>;
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const admin = user?.role === "admin";
  const [requests, inbox, reviews, applications, coaches] = admin ? await Promise.all([countPendingRequests(), countOpenInquiries(), countPendingReviews(), countNewApplications(), countPendingCoaches()]) : [0, 0, 0, 0, 0];
  warnAboutStorage();
  const storage = admin ? storageStatus() : null;
  return (
    <html lang="en" className={latinFont.variable}>
      <body>
        <header className="border-b border-white/10">
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-6 px-6 py-4">
            <Link href="/admin" className="text-[18px] font-semibold text-gold">Peak admin</Link>
            {admin && (
              <nav className="flex flex-wrap items-center gap-6 text-[14px]">
                <Link href="/admin" className="text-white/80 hover:text-white">Courses</Link>
                <Link href="/admin/content" className="text-white/80 hover:text-white" data-nav-content>Content</Link>
                <Link href="/admin/site-map" className="text-white/80 hover:text-white" data-nav-site-map>Site map</Link>
                <Link href="/admin/requests" className="text-white/80 hover:text-white" data-nav-requests>Requests<Count n={requests} /></Link>
                <Link href="/admin/reviews" className="text-white/80 hover:text-white" data-nav-reviews>Reviews<Count n={reviews} /></Link>
                <Link href="/admin/inbox" className="text-white/80 hover:text-white" data-nav-inbox>Inbox<Count n={inbox} /></Link>
                <Link href="/admin/registrations" className="text-white/80 hover:text-white" data-nav-registrations>Event sign-ups</Link>
                <Link href="/admin/applications" className="text-white/80 hover:text-white" data-nav-applications>Applications<Count n={applications} /></Link>
                <Link href="/admin/coaches" className="text-white/80 hover:text-white" data-nav-coaches>Coaches<Count n={coaches} /></Link>
                <Link href="/admin/analytics" className="text-white/80 hover:text-white" data-nav-analytics>Visitors</Link>
                <Link href="/admin/students" className="text-white/80 hover:text-white">Students</Link>
                <Link href="/admin/backups" className="text-white/80 hover:text-white" data-nav-backups>Backups</Link>
                <Link href="/en/courses" className="text-white/80 hover:text-white">View site</Link>
                <form action={adminLogoutAction}>
                  <button className="text-ash hover:text-white">Sign out</button>
                </form>
              </nav>
            )}
          </div>
        </header>
        {storage && storage.problems.length > 0 && (
          <div role="alert" className="border-b border-red-400 bg-red-600/20 px-6 py-3 text-center text-[14px] text-red-100" data-storage-warning>
            {storage.problems.includes("database") && "The database is not on the Railway volume, so it will be wiped on the next update. "}
            {storage.problems.includes("files") && "Uploaded files are on the server disk, so they will be lost on the next update. "}
            <Link href="/admin/backups" className="font-semibold underline">See how to fix it</Link>
          </div>
        )}
        <div className="mx-auto max-w-[1280px] px-6 py-10">{children}</div>
      </body>
    </html>
  );
}
