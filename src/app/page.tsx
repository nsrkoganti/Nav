import Link from "next/link";

const FEATURES = [
  {
    title: "Can I fly here?",
    body: "Click a spot in Andhra Pradesh and get go, needs permission or no fly, with the reason: zones, NOTAMs, UIN, pilot certificate, insurance, wind, rain and daylight.",
    href: "/airspace",
    cta: "Open the airspace map",
  },
  {
    title: "Plan and log",
    body: "Plan a flight for a time and place, check it against the forecast for that hour, and keep a logbook that is ready for an inspection.",
    href: "/flights",
    cta: "Plan a flight",
  },
  {
    title: "Fleet and conflicts",
    body: "See every drone of an operator on one map, with alerts when two flights come too close or a drone nears a red zone or NOTAM area.",
    href: "/fleet",
    cta: "See the live fleet",
  },
];

const FACTS = [
  { value: "38,575", label: "drones registered in India (Feb 2026)" },
  { value: "1,000 ft", label: "ceiling of the planned national drone traffic airspace" },
  { value: "₹500 cr", label: "AP Drone Policy 4.0 outlay, 2024–29" },
];

const PHASES = [
  { n: "01", title: "Pre-flight and compliance", time: "Months 0–6", body: "Airspace map of AP, NOTAM layer, one-tap check, flight planning and logbook for pilots and operators." },
  { n: "02", title: "Fleet and deconfliction", time: "Months 6–12", body: "Live fleet view, shared flight intent between operators, conflict and geofence alerts. A pilot corridor with APDC." },
  { n: "03", title: "Traffic service provider", time: "Months 12–24", body: "Apply as a private drone traffic service provider when the national framework opens, connected to AAI and DigitalSky." },
];

const CHECK_EXAMPLE = [
  ["Red zone", "Not inside a red zone", "bg-go"],
  ["NOTAMs", "Drone City test window applies", "bg-permit"],
  ["Airspace zone", "Green, up to 400 ft", "bg-go"],
  ["UIN and pilot RPC", "Valid", "bg-go"],
  ["Weather", "Wind 4 m/s, no rain", "bg-go"],
];

const SOURCES = [
  ["DGCA DigitalSky", "Flight permissions and the green, yellow and red airspace map"],
  ["DGCA eGCA", "Drone registration (UIN) and remote pilot certificates"],
  ["AAI", "NOTAMs and the planned national drone traffic system"],
  ["APDC", "Andhra Pradesh Drones Corporation, the state's nodal agency"],
];

export default function Overview() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4">
      <section className="grid gap-10 py-16 lg:grid-cols-[1.2fr_1fr] lg:items-center lg:py-24">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky">Andhra Pradesh · low-altitude operations</p>
          <h1 className="mt-4 text-4xl font-semibold leading-[1.08] tracking-tight text-balance sm:text-6xl">Every drone flight in Andhra Pradesh, checked before take-off.</h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">
            Nav brings airspace zones, NOTAMs, paperwork and weather into one pre-flight check, keeps the records, and gives operators one view of their fleet. Permissions stay with DGCA and AAI.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/airspace" className="rounded-lg bg-sky px-5 py-3 text-sm font-semibold text-night hover:brightness-110">
              Open the airspace map
            </Link>
            <Link href="/fleet" className="rounded-lg px-5 py-3 text-sm font-semibold ring-1 ring-line hover:bg-raised">
              See the live fleet
            </Link>
          </div>
        </div>
        <div className="rounded-2xl bg-panel p-6 ring-1 ring-line">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Pre-flight check · example</p>
          <div className="mt-4 space-y-2.5 text-sm">
            {CHECK_EXAMPLE.map(([k, v, dot]) => (
              <p key={k} className="flex items-center gap-3 rounded-lg bg-raised px-3 py-2.5">
                <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} />
                <span className="w-32 shrink-0 font-medium">{k}</span>
                <span className="text-muted">{v}</span>
              </p>
            ))}
          </div>
          <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-go/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-go ring-1 ring-go/40">
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            Go
          </p>
        </div>
      </section>

      <section className="grid gap-px overflow-hidden rounded-2xl bg-line ring-1 ring-line sm:grid-cols-3">
        {FACTS.map((f) => (
          <div key={f.label} className="bg-panel p-6">
            <p className="tabular text-3xl font-semibold tracking-tight">{f.value}</p>
            <p className="mt-1 text-sm text-muted">{f.label}</p>
          </div>
        ))}
      </section>

      <section className="py-20">
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">What Nav does</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {FEATURES.map((f) => (
            <Link key={f.title} href={f.href} className="group flex flex-col rounded-2xl bg-panel p-6 ring-1 ring-line transition-shadow hover:ring-sky/60">
              <h3 className="text-lg font-semibold">{f.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{f.body}</p>
              <span className="mt-5 text-sm font-semibold text-sky">
                {f.cta} <span aria-hidden className="inline-block transition-transform group-hover:translate-x-0.5">→</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid gap-8 rounded-2xl bg-panel p-8 ring-1 ring-line lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Built on the official sources</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">Nav sits on top of the official systems. It warns, guides and keeps records; it never grants permission.</p>
        </div>
        <ul className="grid gap-3 text-sm sm:grid-cols-2">
          {SOURCES.map(([k, v]) => (
            <li key={k} className="rounded-xl bg-raised p-4">
              <p className="font-semibold">{k}</p>
              <p className="mt-1 text-muted">{v}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="py-20">
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Roadmap</h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {PHASES.map((p) => (
            <li key={p.n} className="rounded-2xl p-6 ring-1 ring-line">
              <p className="font-mono text-sm text-sky">{p.n}</p>
              <h3 className="mt-3 text-lg font-semibold">{p.title}</h3>
              <p className="mt-1 text-xs uppercase tracking-wider text-muted">{p.time}</p>
              <p className="mt-3 text-sm leading-relaxed text-muted">{p.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <footer className="border-t border-line py-8 text-xs leading-relaxed text-muted">
        Prototype for discussion. Airspace zones, NOTAMs and fleet data are sample data; weather comes from Open-Meteo. Figures: DGCA via press reports (drone registrations), AAI expression of
        interest for a national UTM system (2026), AP Drone Policy 4.0 (G.O.Ms. No. 18, 2024). Map data © OpenStreetMap contributors, © CARTO.
      </footer>
    </div>
  );
}
