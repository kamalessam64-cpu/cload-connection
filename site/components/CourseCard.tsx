"use client";

import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { CourseArt } from "./CourseArt";
import { DealBadge, PriceTag, type PriceView } from "./PriceTag";

export type CourseCardItem = {
  slug: string;
  title: string;
  summary: string;
  badges: string[];
  price: PriceView;
  statusLine: string;
  art: number;
  free: boolean;
  kind: "series" | "workshop";
  coverUrl?: string;
  searchText?: string;
};

export function CourseCard({ item }: { item: CourseCardItem }) {
  return (
    <Link
      href={`/courses/${item.slug}`}
      data-course={item.slug}
      data-free={item.free}
      data-kind={item.kind}
      data-deal={item.price.kind === "discount" ? item.price.percent : undefined}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
      className="spotlight group flex h-full flex-col overflow-hidden rounded-[20px] border-[1.5px] border-gold/70 bg-navy-deep transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-gold hover:shadow-[0_18px_40px_-18px_rgba(240,184,46,0.35)]"
    >
      <div className="relative aspect-[5/3] overflow-hidden bg-gradient-to-br from-navy-deep to-[#10265e]">
        {item.coverUrl ? (
          <Image src={item.coverUrl} alt="" fill sizes="(min-width: 1024px) 400px, 100vw" className="object-cover object-[50%_30%] transition-transform duration-500 group-hover:scale-105" unoptimized />
        ) : (
          <div className="h-full p-6 transition-transform duration-500 group-hover:scale-105">
            <CourseArt variant={item.art} />
          </div>
        )}
        <DealBadge price={item.price} className="absolute end-4 top-4" />
      </div>
      <div className="flex flex-1 flex-col p-6">
        <ul className="flex flex-wrap gap-2">
          {item.badges.map((b) => (
            <li key={b} className="rounded-full border border-white/30 px-3 py-1 text-[12px] text-white/90">{b}</li>
          ))}
        </ul>
        <h3 className="mt-5 text-[26px] leading-tight">{item.title}</h3>
        <p className="mt-3 text-[16px] text-mist">{item.summary}</p>
        <div className="mt-auto pt-6">
          <PriceTag price={item.price} />
          <p className="mt-2 text-[14px] text-ash">{item.statusLine}</p>
        </div>
      </div>
    </Link>
  );
}
