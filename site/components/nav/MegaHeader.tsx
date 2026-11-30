"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, m, useReducedMotion, useScroll, useSpring } from "motion/react";
import { ArrowRight, ChevronDown, Menu, Search, X } from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export type MegaLink = { href: string; label: string; description?: string };
export type MegaFeature = { href: string; title: string; label: string; image: string };
export type MegaGroup = {
  id: string;
  label: string;
  /** A group with no links is a plain top-level link. */
  href: string;
  title?: string;
  blurb?: string;
  links?: MegaLink[];
  feature?: MegaFeature;
};

export type HeaderCopy = {
  menu: string;
  close: string;
  search: string;
  searchPlaceholder: string;
  searchGo: string;
  join: string;
  mainNav: string;
  utilityNav: string;
  seeAll: string;
};

/**
 * Two-row header in the style of a sports-science body: a thin utility bar (verify, contact, account,
 * language) above the main bar with mega-menu dropdowns, search and a join button.
 */
export function MegaHeader({
  groups,
  utility,
  accountSlot,
  localeSwitch,
  copy,
}: {
  groups: MegaGroup[];
  utility: MegaLink[];
  accountSlot?: React.ReactNode;
  localeSwitch: React.ReactNode;
  copy: HeaderCopy;
}) {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const [searching, setSearching] = useState(false);
  const closeTimer = useRef<number | undefined>(undefined);
  // a click right after the pointer opened a menu should not close it again
  const hoveredAt = useRef(0);
  const panelId = useId();
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(null);
    setMobile(false);
    setSearching(false);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(null);
        setSearching(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = mobile || searching ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [mobile, searching]);

  const isActive = (g: MegaGroup) => {
    const hrefs = [g.href, ...(g.links ?? []).map((l) => l.href)].filter((h) => !h.includes("#") && h !== "/");
    return hrefs.some((h) => pathname === h || pathname.startsWith(`${h}/`));
  };

  const hoverOpen = (id: string) => {
    window.clearTimeout(closeTimer.current);
    setOpen((cur) => {
      if (cur !== id) hoveredAt.current = Date.now();
      return id;
    });
  };
  const hoverClose = () => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpen(null), 160);
  };

  const current = groups.find((g) => g.id === open && g.links?.length);

  return (
    <header data-site-nav className="sticky top-0 z-40" onMouseLeave={hoverClose}>
      <m.div aria-hidden="true" className="absolute inset-x-0 top-0 z-10 h-[2px] origin-left bg-gradient-to-r from-electric via-sky to-gold rtl:origin-right" style={{ scaleX: progress }} />

      {/* utility bar */}
      <div className={cn("hidden overflow-hidden bg-[#040b1f] transition-[height] duration-300 md:block", scrolled ? "h-0" : "h-9")}>
        <nav aria-label={copy.utilityNav} className="mx-auto flex h-9 max-w-[1280px] items-center justify-end gap-6 px-6 text-[12px] font-semibold uppercase tracking-[0.08em] text-ash rtl:tracking-normal" data-utility>
          {utility.map((u) => (
            <Link key={u.href} href={u.href} className="hover:text-white">
              {u.label}
            </Link>
          ))}
          <span className="h-3.5 w-px bg-white/15" aria-hidden="true" />
          {accountSlot}
          {localeSwitch}
        </nav>
      </div>

      {/* main bar */}
      <div className={cn("relative border-b transition-[background-color,border-color] duration-300", scrolled || open ? "border-white/10 bg-navy/90 backdrop-blur-xl" : "border-transparent bg-navy/40 backdrop-blur-sm")}>
        <div className={cn("mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-6 transition-[padding] duration-300", scrolled ? "py-2" : "py-3")}>
          <Link href="/" aria-label="Peak Performers" className="shrink-0">
            <Image src="/brand/logo.png" alt="Peak Performers" width={914} height={827} priority sizes="(min-width: 768px) 120px, 80px" className={cn("w-auto transition-[height] duration-300", scrolled ? "h-[46px]" : "h-[58px]")} />
          </Link>

          <nav aria-label={copy.mainNav} className="hidden items-stretch lg:flex" data-mega>
            {groups.map((g) =>
              g.links?.length ? (
                <div key={g.id} className="relative" onMouseEnter={() => hoverOpen(g.id)}>
                  <button
                    type="button"
                    aria-expanded={open === g.id}
                    aria-controls={panelId}
                    data-mega-trigger={g.id}
                    onClick={() => setOpen((cur) => (cur === g.id && Date.now() - hoveredAt.current > 400 ? null : g.id))}
                    className={cn(
                      "athletic group flex items-center gap-1.5 whitespace-nowrap px-2.5 py-3 text-[16px] not-italic transition-colors xl:px-4 xl:text-[19px] rtl:text-[14px] rtl:xl:text-[15px]",
                      open === g.id || isActive(g) ? "text-gold" : "text-white hover:text-gold",
                    )}
                  >
                    {g.label}
                    <ChevronDown className={cn("h-4 w-4 transition-transform duration-200", open === g.id && "rotate-180")} aria-hidden="true" />
                  </button>
                  {open === g.id && <m.span layoutId={reduce ? undefined : "mega-bar"} className="absolute inset-x-4 -bottom-[13px] h-[3px] bg-gold" />}
                </div>
              ) : (
                <Link
                  key={g.id}
                  href={g.href}
                  onMouseEnter={() => setOpen(null)}
                  className={cn("athletic whitespace-nowrap px-2.5 py-3 text-[16px] not-italic transition-colors xl:px-4 xl:text-[19px] rtl:text-[14px] rtl:xl:text-[15px]", isActive(g) ? "text-gold" : "text-white hover:text-gold")}
                >
                  {g.label}
                </Link>
              ),
            )}
          </nav>

          <div className="flex items-center gap-2">
            <button type="button" aria-label={copy.search} data-search-open onClick={() => setSearching(true)} className="grid h-11 w-11 place-items-center text-white transition-colors hover:text-gold">
              <Search className="h-5 w-5" />
            </button>
            <Link href="/account" className="btn-solid hidden !min-h-[42px] !px-5 !text-[15px] md:inline-flex" data-join>
              {copy.join}
            </Link>
            <button type="button" className="grid h-11 w-11 place-items-center text-white hover:text-gold lg:hidden" aria-label={copy.menu} aria-expanded={mobile} data-menu-open onClick={() => setMobile(true)}>
              <Menu className="h-6 w-6" />
            </button>
          </div>
        </div>

        {/* mega panel */}
        <AnimatePresence>
          {current && (
            <m.div
              key={current.id}
              id={panelId}
              data-mega-panel={current.id}
              onMouseEnter={() => hoverOpen(current.id)}
              initial={reduce ? false : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-x-0 top-full hidden border-t-2 border-gold bg-navy-deep shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)] lg:block"
            >
              <div className="mx-auto grid max-w-[1280px] grid-cols-[1fr_1.6fr_1.1fr] gap-10 px-6 py-10">
                <div>
                  <p className="athletic text-[44px] text-white rtl:text-[32px]">{current.title ?? current.label}</p>
                  {current.blurb && <p className="mt-4 text-[15px] leading-relaxed text-mist">{current.blurb}</p>}
                  <Link href={current.href} className="eyebrow chev mt-6 hover:text-gold-bright">
                    {copy.seeAll}
                  </Link>
                </div>
                <ul className="grid grid-cols-2 gap-x-8 gap-y-2">
                  {current.links!.map((l, i) => (
                    <m.li key={l.href} initial={reduce ? false : { opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.03 * i, duration: 0.25 }}>
                      <Link href={l.href} data-mega-link className="group block border-b border-white/10 py-3 transition-colors hover:border-gold">
                        <span className="flex items-center justify-between gap-2 text-[16px] font-semibold text-white group-hover:text-gold">
                          {l.label}
                          <ArrowRight className="h-4 w-4 opacity-0 transition-[opacity,transform] group-hover:translate-x-1 group-hover:opacity-100 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden="true" />
                        </span>
                        {l.description && <span className="mt-1 line-clamp-2 block text-[13px] leading-snug text-ash">{l.description}</span>}
                      </Link>
                    </m.li>
                  ))}
                </ul>
                {current.feature && (
                  <Link href={current.feature.href} className="group relative block min-h-[220px] overflow-hidden" data-mega-feature>
                    <Image src={current.feature.image} alt="" fill sizes="400px" className="object-cover transition-transform duration-700 group-hover:scale-105" unoptimized={current.feature.image.startsWith("/api/")} />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/50 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-5">
                      <p className="eyebrow chev text-[12px]">{current.feature.label}</p>
                      <p className="athletic mt-2 text-[26px] text-white rtl:text-[20px]">{current.feature.title}</p>
                    </div>
                  </Link>
                )}
              </div>
            </m.div>
          )}
        </AnimatePresence>
      </div>

      <SearchOverlay open={searching} onClose={() => setSearching(false)} copy={copy} />

      {/* phone menu */}
      <AnimatePresence>
        {mobile && (
          <m.div
            key="menu"
            role="dialog"
            aria-modal="true"
            aria-label={copy.menu}
            data-mobile-menu
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-navy lg:hidden"
          >
            <div className="flex items-center justify-between px-6 py-4">
              <Image src="/brand/logo.png" alt="" width={914} height={827} sizes="80px" className="h-[50px] w-auto" />
              <button type="button" className="grid h-11 w-11 place-items-center text-white" aria-label={copy.close} data-menu-close onClick={() => setMobile(false)}>
                <X className="h-7 w-7" />
              </button>
            </div>
            <SearchForm copy={copy} className="mx-6" />
            <div className="mt-4 grid gap-1 px-6 pb-10">
              {groups.map((g, i) => (
                <m.div key={g.id} initial={reduce ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 + i * 0.05, duration: 0.35 }} className="border-b border-white/10 py-4">
                  <Link href={g.href} onClick={() => setMobile(false)} className={cn("athletic block text-[34px] rtl:text-[26px]", isActive(g) ? "text-gold" : "text-white")}>
                    {g.label}
                  </Link>
                  {g.links?.length ? (
                    <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
                      {g.links.map((l) => (
                        <li key={l.href}>
                          <Link href={l.href} onClick={() => setMobile(false)} className="text-[15px] text-mist hover:text-white">
                            {l.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </m.div>
              ))}
              <div className="mt-6 flex flex-wrap items-center gap-5 text-[14px] font-semibold uppercase text-ash">
                {utility.map((u) => (
                  <Link key={u.href} href={u.href} onClick={() => setMobile(false)} className="hover:text-white">
                    {u.label}
                  </Link>
                ))}
                {accountSlot}
                {localeSwitch}
              </div>
              <Link href="/account" onClick={() => setMobile(false)} className="btn-solid mt-6">
                {copy.join}
              </Link>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </header>
  );
}

function SearchForm({ copy, className, autoFocus }: { copy: HeaderCopy; className?: string; autoFocus?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <form
      role="search"
      className={cn("flex items-stretch border-2 border-white/20 bg-white/[0.04] focus-within:border-gold", className)}
      onSubmit={(e) => {
        e.preventDefault();
        if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`);
      }}
    >
      <Search className="m-3 h-5 w-5 shrink-0 text-ash" aria-hidden="true" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        autoFocus={autoFocus}
        type="search"
        name="q"
        aria-label={copy.search}
        placeholder={copy.searchPlaceholder}
        data-search-input
        className="min-w-0 flex-1 bg-transparent py-3 text-[17px] font-normal text-white outline-none placeholder:text-ash"
      />
      <button type="submit" className="btn-solid !min-h-0 !border-0 !px-5">
        {copy.searchGo}
      </button>
    </form>
  );
}

function SearchOverlay({ open, onClose, copy }: { open: boolean; onClose: () => void; copy: HeaderCopy }) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence>
      {open && (
        <m.div
          role="dialog"
          aria-modal="true"
          aria-label={copy.search}
          data-search-dialog
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-navy/95 backdrop-blur-xl"
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <div className="mx-auto max-w-[860px] px-6 pt-[18vh]">
            <div className="mb-6 flex items-center justify-between">
              <p className="eyebrow chev">{copy.search}</p>
              <button type="button" onClick={onClose} aria-label={copy.close} className="grid h-11 w-11 place-items-center text-white hover:text-gold">
                <X className="h-7 w-7" />
              </button>
            </div>
            <m.div initial={reduce ? false : { y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.3 }}>
              <SearchForm copy={copy} autoFocus />
            </m.div>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
