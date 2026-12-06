"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Overview" },
  { href: "/airspace", label: "Airspace" },
  { href: "/flights", label: "Flights" },
  { href: "/fleet", label: "Fleet" },
];

export function NavBar() {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-night/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-3 sm:gap-6 sm:px-4">
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
          <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6 text-sky" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
            <path d="M12 3 20 20l-8-4-8 4z" />
          </svg>
          Nav
          <span className="hidden text-sm font-normal text-muted sm:inline">Andhra Pradesh</span>
        </Link>
        <nav aria-label="Main" className="flex flex-1 items-center gap-1 overflow-x-auto [scrollbar-width:none]">
          {LINKS.map((l) => {
            const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm transition-colors sm:px-3 ${active ? "bg-raised text-text" : "text-muted hover:text-text"}`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
        <span className="hidden rounded-full border border-permit/40 px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wider text-permit md:inline">
          Prototype · sample data
        </span>
      </div>
    </header>
  );
}
