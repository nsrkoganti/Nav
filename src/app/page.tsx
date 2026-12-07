import Link from "next/link";
import { HeroMap } from "@/components/HeroMap";

const FACTS = [
  { value: "38,575", unit: "", label: "Drones registered in India", note: "DGCA, Feb 2026" },
  { value: "1,000", unit: "ft", label: "Ceiling of the planned national drone traffic airspace", note: "AAI, 2026" },
  { value: "₹500", unit: "cr", label: "Andhra Pradesh Drone Policy 4.0", note: "2024–29" },
];

const CAPABILITIES = [
  {
    n: "01",
    title: "Pre-flight check",
    body: "Pick a point anywhere in India. Nav answers go, needs permission or no fly, and shows every reason: zone, NOTAM, registration, pilot certificate, insurance, wind, rain, daylight.",
    href: "/airspace",
  },
  {
    n: "02",
    title: "Flight log",
    body: "Plan for a time and place, check against the forecast for that hour, and keep a record that stands up to an inspection.",
    href: "/flights",
  },
  {
    n: "03",
    title: "Fleet and separation",
    body: "Every aircraft of an operator on one display, with alerts when two flights converge or one approaches a red zone or NOTAM area.",
    href: "/fleet",
  },
];

const AUTHORITIES = [
  ["DGCA · DigitalSky", "Flight permissions; green, yellow and red airspace"],
  ["DGCA · eGCA", "Drone registration (UIN), remote pilot certificates"],
  ["AAI", "NOTAMs; the planned national drone traffic system"],
  ["APDC", "Andhra Pradesh Drones Corporation, partner for the launch state"],
];

const PHASES = [
  { when: "M0 – M6", title: "Pre-flight and compliance", body: "Airspace, NOTAMs, the check, planning and the log, for pilots and operators." },
  { when: "M6 – M12", title: "Fleet and separation", body: "Shared flight intent between operators, conflict and geofence alerts. A corridor with APDC." },
  { when: "M12 – M24", title: "Traffic service provider", body: "Licensed provider when the national framework opens, connected to AAI and DigitalSky." },
  { when: "M24 +", title: "Passenger air mobility", body: "eVTOL air taxis carrying people: vertiports, fixed corridors, passenger flight planning and separation from drone traffic." },
];

export default function Overview() {
  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6">
      {/* Headline */}
      <section className="grid gap-10 border-b border-hair pb-14 pt-14 sm:pt-20 lg:grid-cols-12">
        <p className="font-mono text-[11px] leading-relaxed text-muted lg:col-span-3">
          NAV / INDIA
          <br />
          LAUNCH STATE: ANDHRA PRADESH
          <br />
          LOW-ALTITUDE OPERATIONS
          <br />
          <span className="text-ink">PROTOTYPE, DEC 2026</span>
        </p>
        <div className="lg:col-span-9">
          <h1 className="wide text-[clamp(2.75rem,7.5vw,7rem)] font-semibold leading-[0.92]">
            The low sky,
            <br />
            in order.
          </h1>
          <div className="mt-10 grid gap-8 sm:grid-cols-[1fr_auto] sm:items-end">
            <p className="max-w-xl text-[17px] leading-relaxed text-graphite">
              Nav is the operating layer for low-altitude aviation in India, starting in Andhra Pradesh, drones today and passenger air taxis next: one check across zones, NOTAMs, paperwork and weather before every flight, a log that holds up to inspection, and every aircraft of a fleet on one display.
            </p>
            <div className="flex items-center gap-6">
              <Link href="/airspace" className="inline-flex h-12 items-center gap-3 bg-ink px-6 text-[14px] font-medium text-paper transition-colors hover:bg-signal">
                Open airspace <span aria-hidden>→</span>
              </Link>
              <Link href="/fleet" className="border-b border-ink pb-0.5 text-[14px] font-medium hover:border-signal hover:text-signal">
                Fleet view
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Map plate: on the same grid as the headline */}
      <section className="grid gap-8 border-b border-hair py-10 lg:grid-cols-12">
        <div className="font-mono text-[11px] leading-relaxed text-muted lg:col-span-3">
          <p>PLATE 01</p>
          <p className="mt-3 max-w-[16rem]">Airspace of India: 319 airports and airstrips with the yellow zones around them, red zones and active NOTAM areas. Airports from OurAirports; zones and NOTAMs are sample data until the DGCA and AAI feeds are connected.</p>
        </div>
      <div className="relative h-[60vh] min-h-[380px] overflow-hidden border border-hair bg-paper lg:col-span-9">
        <HeroMap />
        <p className="pointer-events-none absolute left-3 top-3 bg-paper/95 px-2 py-1 font-mono text-[10.5px] ring-1 ring-hair">PLATE 01 · INDIA AIRSPACE · SAMPLE ZONES</p>
        <p className="tabular pointer-events-none absolute bottom-3 right-3 hidden bg-paper/95 px-2 py-1 font-mono text-[10.5px] text-muted ring-1 ring-hair sm:block">
          6.7°N – 35.6°N · 68.1°E – 97.4°E
        </p>
        <div className="pointer-events-none absolute bottom-3 left-3 flex gap-3 bg-paper/95 px-2 py-1 font-mono text-[10.5px] ring-1 ring-hair">
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 bg-nofly" />RED</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 bg-permit" />YELLOW</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 bg-notam" />NOTAM</span>
        </div>
      </div>
      </section>

      {/* Figures */}
      <section className="grid border-b border-hair sm:grid-cols-3">
        {FACTS.map((f, i) => (
          <div key={f.label} className={`py-10 sm:px-8 ${i ? "border-t border-hair sm:border-l sm:border-t-0" : "sm:pl-0"}`}>
            <p className="wide tabular text-5xl font-semibold">
              {f.value}
              {f.unit && <span className="ml-1 text-2xl text-muted">{f.unit}</span>}
            </p>
            <p className="mt-3 text-[15px]">{f.label}</p>
            <p className="mt-1 font-mono text-[11px] text-muted">{f.note}</p>
          </div>
        ))}
      </section>

      {/* Capabilities */}
      <section className="grid gap-8 border-b border-hair py-16 lg:grid-cols-12">
        <h2 className="font-mono text-[11px] text-muted lg:col-span-3">CAPABILITIES</h2>
        <ol className="lg:col-span-9">
          {CAPABILITIES.map((c) => (
            <li key={c.n} className="border-t border-hair first:border-t-0">
              <Link href={c.href} className="group grid gap-3 py-7 sm:grid-cols-[4rem_1fr_2fr_2rem] sm:items-baseline">
                <span className="font-mono text-[12px] text-signal">{c.n}</span>
                <span className="wide text-2xl font-semibold">{c.title}</span>
                <span className="text-[15px] leading-relaxed text-graphite">{c.body}</span>
                <span aria-hidden className="hidden text-xl transition-transform group-hover:translate-x-1 sm:block">→</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      {/* Principle */}
      <section className="grid gap-8 border-b border-hair py-16 lg:grid-cols-12">
        <h2 className="font-mono text-[11px] text-muted lg:col-span-3">PRINCIPLE</h2>
        <div className="lg:col-span-9">
          <p className="wide max-w-4xl text-[clamp(1.6rem,3vw,2.6rem)] font-semibold leading-[1.1]">
            Nav never grants permission. It makes the official answer impossible to miss.
          </p>
          <dl className="mt-10 grid border-t border-hair sm:grid-cols-2">
            {AUTHORITIES.map(([k, v], i) => (
              <div key={k} className={`border-b border-hair py-5 ${i % 2 ? "sm:border-l sm:pl-6" : "sm:pr-6"}`}>
                <dt className="font-mono text-[12px]">{k}</dt>
                <dd className="mt-1.5 text-[15px] text-graphite">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Roadmap */}
      <section className="grid gap-8 py-16 lg:grid-cols-12">
        <h2 className="font-mono text-[11px] text-muted lg:col-span-3">ROADMAP</h2>
        <ol className="grid gap-8 sm:grid-cols-2 xl:grid-cols-4 lg:col-span-9">
          {PHASES.map((p, i) => (
            <li key={p.when} className="border-t-2 border-ink pt-5">
              <p className="flex items-center justify-between font-mono text-[11px]">
                <span>{p.when}</span>
                <span className={i === 0 ? "text-signal" : "text-muted"}>{i === 0 ? "NOW" : `PHASE ${i + 1}`}</span>
              </p>
              <h3 className="wide mt-4 text-xl font-semibold">{p.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-graphite">{p.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <footer className="flex flex-wrap justify-between gap-4 border-t border-hair py-6 font-mono text-[10.5px] leading-relaxed text-muted">
        <span>NAV · PROTOTYPE FOR DISCUSSION · AIRSPACE AND FLEET ARE SAMPLE DATA · WEATHER OPEN-METEO · © OPENSTREETMAP, © CARTO</span>
        <span className="tabular">DRONE CITY ORVAKAL 15.6900°N 78.1350°E</span>
      </footer>
    </div>
  );
}
