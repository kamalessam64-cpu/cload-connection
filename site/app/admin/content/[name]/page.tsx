import Link from "next/link";
import { notFound } from "next/navigation";
import { CollectionEditor } from "@/components/admin/CollectionEditor";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { requireAdmin } from "@/lib/auth";
import { COLLECTIONS, isCollection } from "@/lib/collections";
import { getItems } from "@/lib/content";
import { resetCollectionAction } from "../../actions";

export default async function CollectionPage({ params }: { params: Promise<{ name: string }> }) {
  await requireAdmin();
  const { name } = await params;
  if (!isCollection(name)) notFound();
  const spec = COLLECTIONS[name];
  const [items, branches] = await Promise.all([getItems(name), getItems("branches")]);
  const branchOptions = branches.map((b) => ({ value: b.id, label: (b.title as { en: string }).en }));

  return (
    <div className="max-w-[1000px]">
      <Link href="/admin/content" className="text-[14px] text-ash hover:text-white">
        Site content
      </Link>
      <h1 className="mb-2 mt-2 text-[36px]">{spec.title}</h1>
      <p className="mb-8 text-[14px] text-ash">{spec.description}</p>
      <CollectionEditor key={name} name={name} spec={spec} initial={items} branchOptions={branchOptions} />
      <form action={resetCollectionAction.bind(null, name)} className="mt-12 border-t border-white/10 pt-6">
        <p className="mb-3 text-[13px] text-ash">Undo every change to this list and go back to the original content.</p>
        <SubmitButton variant="danger" size="sm" pendingText="Restoring">
          Restore original
        </SubmitButton>
      </form>
    </div>
  );
}
