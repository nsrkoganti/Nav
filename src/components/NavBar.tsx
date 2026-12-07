"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Overview" },
  { href: "/airspace", label: "Airspace" },
  { href: "/flights", label: "Flights" },
  { href: "/fleet", label: "Fleet" },
  { href: "/registry", label: "Registry" },
  { href: "/techlog", label: "Tech log" },
  { href: "/documents", label: "Documents" },
  { href: "/missions", label: "Missions" },
  { href: "/ops", label: "Operations" },
];

/** Local time in India, the way an ops room shows it. */
function useIstClock() {
  const [time, setTime] = useState<string | null>(null);
  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  return time;
}

export function NavBar() {
  const path = usePathname();
  const time = useIstClock();
  return (
    <header className="sticky top-0 z-30 border-b border-hair bg-bone/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-4 px-4 sm:gap-10 sm:px-6">
        <Link href="/" className="flex items-center gap-2" aria-label="Nav, home">
          <span aria-hidden className="h-2.5 w-2.5 bg-signal" />
          <span className="wide text-[17px] font-bold">NAV</span>
        </Link>
        <nav aria-label="Main" className="flex flex-1 items-center gap-1 overflow-x-auto [scrollbar-width:none] sm:gap-6">
          {LINKS.map((l, i) => {
            const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-baseline gap-1.5 whitespace-nowrap px-1.5 py-1 text-[14px] transition-colors ${active ? "text-ink" : "text-muted hover:text-ink"}`}
              >
                <span className={`hidden font-mono text-[10px] sm:inline ${active ? "text-signal" : "text-muted"}`}>0{i + 1}</span>
                <span className={`border-b ${active ? "border-ink" : "border-transparent"}`}>{l.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="hidden items-center gap-5 font-mono text-[11px] text-muted md:flex">
          <span className="tabular">IST {time ?? "--:--:--"}</span>
          <span className="flex items-center gap-1.5 text-ink">
            <span aria-hidden className="h-1.5 w-1.5 bg-signal" />
            SAMPLE DATA
          </span>
        </div>
      </div>
    </header>
  );
}
