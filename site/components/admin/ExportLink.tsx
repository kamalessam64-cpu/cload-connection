import { Download } from "lucide-react";

/** Downloads a CSV file. A plain link on purpose: this is a file download, not a page to navigate to. */
export function ExportLink({ kind }: { kind: "students" | "applications" | "inquiries" | "registrations" }) {
  return (
    <a href={`/admin/export/${kind}`} download className="inline-flex items-center gap-2 rounded-full border border-gold px-4 py-2 text-[14px] text-gold hover:bg-gold hover:text-navy" data-export={kind}>
      <Download className="h-4 w-4" aria-hidden="true" /> Export CSV
    </a>
  );
}
