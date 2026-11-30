import { getCurrentUser } from "@/lib/auth";
import { getEvents } from "@/lib/content";
import { toCsv } from "@/lib/people";
import { listApplications, listInquiries, listRegistrations, listUsers } from "@/lib/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Admin-only spreadsheet downloads of the people data the site collects. */
export async function GET(_req: Request, ctx: { params: Promise<{ kind: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return new Response("Not allowed", { status: 403 });
  const { kind } = await ctx.params;
  let csv: string;

  switch (kind) {
    case "students": {
      const rows = (await listUsers()).filter((u) => u.role === "student");
      csv = toCsv(["Name", "Email", "Phone", "Job title", "Wants news", "Signed up"], rows.map((u) => [u.name, u.email, u.phone ?? "", u.jobTitle ?? "", u.newsOk ? "yes" : "no", u.createdAt]));
      break;
    }
    case "applications": {
      const rows = await listApplications();
      csv = toCsv(
        ["Role", "Name", "Email", "Phone", "Current role", "City", "Years", "Link", "Certifications", "Message", "Status", "Received"],
        rows.map((a) => [a.jobTitle || "General application", a.name, a.email, a.phone, a.currentRole, a.city, a.experienceYears ?? "", a.link, a.certifications, a.message, a.status, a.createdAt]),
      );
      break;
    }
    case "inquiries": {
      const rows = await listInquiries();
      csv = toCsv(["Name", "Email", "Phone", "Branch", "Message", "Handled", "Received"], rows.map((i) => [i.name, i.email, i.phone ?? "", i.branch, i.message, i.handled ? "yes" : "no", i.createdAt]));
      break;
    }
    case "registrations": {
      const [rows, events, users] = await Promise.all([listRegistrations(), getEvents(), listUsers()]);
      const phone = new Map(users.map((u) => [u.email, u.phone ?? ""]));
      csv = toCsv(["Event", "Name", "Email", "Phone", "Registered"], rows.map((r) => [events.find((e) => e.id === r.eventId)?.title.en ?? r.eventId, r.userName, r.userEmail, phone.get(r.userEmail) ?? "", r.createdAt]));
      break;
    }
    default:
      return new Response("Not found", { status: 404 });
  }

  const day = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="peak-${kind}-${day}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
