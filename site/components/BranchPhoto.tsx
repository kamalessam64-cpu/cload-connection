import Image from "next/image";

/** The branch's real photo beside its heading, with a gold corner and the photo credit when it is a stock photo. */
export function BranchPhoto({ src, alt, credit }: { src: string; alt: string; credit?: string }) {
  if (!src) return null;
  return (
    <figure className="relative" data-branch-photo>
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-navy-deep">
        <Image src={src} alt={alt} fill priority sizes="(min-width: 768px) 560px, 100vw" className="object-cover object-[50%_35%]" unoptimized={src.startsWith("/api/")} />
      </div>
      <span aria-hidden="true" className="absolute -bottom-3 -end-3 h-24 w-24 border-b-4 border-e-4 border-gold" />
      {credit && <figcaption className="mt-4 text-[12px] text-ash">{credit}</figcaption>}
    </figure>
  );
}
