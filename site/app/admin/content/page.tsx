import Link from "next/link";
import { FileText, Layers } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { COLLECTIONS } from "@/lib/collections";
import { getItems } from "@/lib/content";

export default async function ContentHub() {
  await requireAdmin();
  const names = Object.keys(COLLECTIONS) as (keyof typeof COLLECTIONS)[];
  const counts = await Promise.all(names.map(async (n) => [n, (await getItems(n)).length] as const));
  return (
    <div>
      <h1 className="mb-2 text-[36px]">Site content</h1>
      <p className="mb-10 max-w-[680px] text-[14px] text-ash">
        Change any text on the site in English and Arabic, and add, edit, remove or reorder branches, work, coaches and sources. Changes show on the site as soon as you save.
      </p>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Link href="/admin/content/text" data-hub="text" className="group rounded-[20px] border border-gold/50 bg-gold/5 p-6 transition hover:border-gold">
          <FileText className="h-7 w-7 text-gold" aria-hidden="true" />
          <p className="mt-4 text-[20px] text-white">All site text</p>
          <p className="mt-2 text-[14px] text-ash">Headlines, buttons, page copy and messages, in English and Arabic side by side.</p>
        </Link>
        {counts.map(([name, n]) => (
          <Link key={name} href={`/admin/content/${name}`} data-hub={name} className="group rounded-[20px] border border-white/10 bg-navy-deep p-6 transition hover:border-gold">
            <Layers className="h-7 w-7 text-sky" aria-hidden="true" />
            <p className="mt-4 text-[20px] text-white">{COLLECTIONS[name].title}</p>
            <p className="mt-2 text-[14px] text-ash">{COLLECTIONS[name].description}</p>
            <p className="mt-4 text-[13px] text-gold">
              {n} item{n === 1 ? "" : "s"}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
