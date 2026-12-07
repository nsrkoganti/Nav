"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckList, STATUS, VerdictBadge } from "@/components/CheckPanel";
import { fetchWeather, type Weather } from "@/lib/check";
import { missionCheck, missionEnd, type Mission } from "@/lib/missions";
import { alerts, delay, opsState, type Alert, type OpsState } from "@/lib/ops";
import { loadRegistry, saveRegistry, type Registry } from "@/lib/registry";

const HOUR = 3_600_000;
const BEFORE_H = 6; // timeline starts this many hours before now
const SPAN_H = 48;
const FORECAST_DAYS = 16; // how far ahead Open-Meteo forecasts

/** Forecasts are kept per mission, start time and place, so moving a mission fetches a new one. */
const wxKey = (m: Mission) => [m.id, m.start, m.lng, m.lat].join("@");

const ist = (d: Date | string, opts: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" }) => new Date(d).toLocaleString("en-GB", { ...opts, timeZone: "Asia/Kolkata" });

const STATE: Record<OpsState, { label: string; bar: string; text: string }> = {
  "in-progress": { label: "In progress", bar: "bg-signal text-white", text: "text-signal" },
  upcoming: { label: "Upcoming", bar: "bg-ink text-paper", text: "text-ink" },
  overdue: { label: "Overdue", bar: "bg-nofly text-white", text: "text-nofly" },
  unassigned: { label: "No crew", bar: "border border-dashed border-permit bg-paper text-permit", text: "text-permit" },
};

export function OpsView() {
  const [reg, setReg] = useState<Registry>(loadRegistry);
  const [now, setNow] = useState(() => new Date());
  const [weather, setWeather] = useState<Record<string, Weather | null>>({});
  const [selected, setSelected] = useState<string | null>(null);

  const save = (next: Registry) => {
    setReg(next);
    saveRegistry(next);
  };
  const update = (m: Mission) => save({ ...reg, missions: reg.missions.map((x) => (x.id === m.id ? m : x)) });

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  const active = reg.missions.filter((m) => m.status === "requested" || m.status === "scheduled").sort((a, b) => a.start.localeCompare(b.start));

  // Forecast for the hour of each active mission still within the forecast range.
  const wanted = active
    .filter((m) => missionEnd(m) > now && new Date(m.start).getTime() - now.getTime() < FORECAST_DAYS * 24 * HOUR)
    .map(wxKey)
    .join(",");
  useEffect(() => {
    let cancelled = false;
    for (const key of wanted ? wanted.split(",") : []) {
      const [, start, lng, lat] = key.split("@");
      fetchWeather([Number(lng), Number(lat)], new Date(start)).then((w) => !cancelled && setWeather((prev) => ({ ...prev, [key]: w })));
    }
    return () => {
      cancelled = true;
    };
  }, [wanted]);

  const checks = Object.fromEntries(active.map((m) => [m.id, missionCheck(reg, m, weather[wxKey(m)] ?? null)]));
  const weatherAlerts: Alert[] = active.flatMap((m) => {
    const wx = checks[m.id].items.find((i) => i.id === "wx");
    return wx && wx.status === "fail" && weather[wxKey(m)] ? [{ id: `wx-${m.id}`, status: "fail" as const, title: `${m.client}: weather`, detail: wx.detail, missionId: m.id }] : [];
  });
  const queue = [...weatherAlerts, ...alerts(reg, now)].sort((x, y) => (x.status === y.status ? 0 : x.status === "fail" ? -1 : 1));

  const counts = {
    "In progress": active.filter((m) => opsState(m, now) === "in-progress").length,
    "Next 24 h": active.filter((m) => opsState(m, now) === "upcoming" && new Date(m.start).getTime() - now.getTime() < 24 * HOUR).length,
    "No crew": active.filter((m) => m.status === "requested").length,
    "Alerts": queue.filter((a) => a.status === "fail").length,
  };

  // Timeline: one row per aircraft, plus one for missions that have no crew yet.
  const from = now.getTime() - BEFORE_H * HOUR;
  const pct = (t: number) => ((t - from) / (SPAN_H * HOUR)) * 100;
  const inWindow = (m: Mission) => missionEnd(m).getTime() > from && new Date(m.start).getTime() < from + SPAN_H * HOUR;
  const rows = [
    ...reg.aircraft.map((a) => ({ id: a.id, label: a.name, sub: a.category, missions: active.filter((m) => m.aircraftId === a.id && m.status === "scheduled" && inWindow(m)) })),
    { id: "none", label: "No crew", sub: "requested", missions: active.filter((m) => m.status === "requested" && inWindow(m)) },
  ];
  const ticks = Array.from({ length: SPAN_H / 6 + 1 }, (_, i) => Math.ceil(from / (6 * HOUR)) * 6 * HOUR + i * 6 * HOUR).filter((t) => t <= from + SPAN_H * HOUR);

  const sel = active.find((m) => m.id === selected);
  const name = (list: { id: string; name: string }[], id?: string) => list.find((x) => x.id === id)?.name ?? "—";

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6">
      <header className="grid gap-6 border-b border-hair pb-10 pt-12 lg:grid-cols-12">
        <p className="font-mono text-[10.5px] text-muted lg:col-span-3">09 / OPERATIONS</p>
        <div className="lg:col-span-9">
          <h1 className="wide text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[0.95]">Control, today.</h1>
          <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-graphite">
            The duty desk: every mission in the next two days by aircraft, what is in the air or overdue, and an alert queue for anything that stops a flight. Weather is the forecast for each mission&apos;s hour.
          </p>
        </div>
      </header>

      <dl className="grid grid-cols-2 border-b border-hair sm:grid-cols-4">
        {Object.entries(counts).map(([k, v], i) => (
          <div key={k} className={`py-6 ${i ? "sm:border-l sm:border-hair sm:pl-6" : ""}`}>
            <dt className="font-mono text-[10.5px] uppercase text-muted">{k}</dt>
            <dd className={`tabular wide mt-2 text-[2.4rem] font-semibold leading-none ${k === "Alerts" && v ? "text-nofly" : ""}`}>{String(v).padStart(2, "0")}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-10 py-10 lg:grid-cols-12">
        <section className="min-w-0 lg:col-span-8">
          <h2 className="flex justify-between font-mono text-[10.5px] text-muted">
            <span>TIMELINE · 48 H</span>
            <span className="tabular">IST {ist(now)}</span>
          </h2>
          <div className="mt-4 overflow-x-auto">
            <div className="relative min-w-[720px]">
              {/* Hour ticks */}
              <div className="relative ml-32 h-6 border-b border-hair">
                {ticks.map((t) => (
                  <span key={t} className="tabular absolute -translate-x-1/2 font-mono text-[10px] text-muted" style={{ left: `${pct(t)}%` }}>
                    {ist(new Date(t), { weekday: "short", hour: "2-digit" })}
                  </span>
                ))}
              </div>
              {rows.map((r) => (
                <div key={r.id} className="flex h-14 border-b border-hair">
                  <div className="w-32 shrink-0 pr-3 pt-2">
                    <p className="truncate text-[13.5px] font-medium">{r.label}</p>
                    <p className="font-mono text-[10px] uppercase text-muted">{r.sub}</p>
                  </div>
                  <div className="relative flex-1">
                    {ticks.map((t) => (
                      <span key={t} className="absolute inset-y-0 w-px bg-hair" style={{ left: `${pct(t)}%` }} />
                    ))}
                    {r.missions.map((m) => {
                      const s = STATE[opsState(m, now)];
                      const left = Math.max(0, pct(new Date(m.start).getTime()));
                      const right = Math.min(100, pct(missionEnd(m).getTime()));
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setSelected(m.id)}
                          title={`${m.client} · ${ist(m.start)}–${ist(missionEnd(m))}`}
                          className={`absolute top-2 flex h-10 items-center gap-1.5 overflow-hidden px-2 text-left text-[11.5px] font-medium ${s.bar} ${selected === m.id ? "ring-2 ring-signal ring-offset-1" : ""}`}
                          style={{ left: `${left}%`, width: `max(${right - left}%, 6px)` }}
                        >
                          {checks[m.id].verdict === "no-fly" && <span aria-label="No fly" className="h-2 w-2 shrink-0 bg-nofly ring-1 ring-white" />}
                          <span className="truncate">{m.client}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              {/* Now */}
              <span className="pointer-events-none absolute bottom-0 top-6 w-px bg-signal" style={{ left: `calc(8rem + (100% - 8rem) * ${pct(now.getTime()) / 100})` }} />
            </div>
          </div>
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 font-mono text-[10.5px] text-muted">
            {Object.values(STATE).map((s) => (
              <span key={s.label} className={s.text}>
                ■ {s.label.toUpperCase()}
              </span>
            ))}
            <span className="text-nofly">■ IN BAR: CHECK SAYS NO FLY</span>
          </p>

          {/* Selected mission */}
          {sel && (
            <div className="mt-8 border border-hair bg-paper p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <p>
                  <span className="wide text-[1.4rem] font-semibold">{sel.client}</span>
                  <span className="ml-2 text-[13px] capitalize text-muted">{sel.kind}</span>
                </p>
                <p className="flex items-center gap-4">
                  <span className={`font-mono text-[10.5px] font-medium uppercase ${STATE[opsState(sel, now)].text}`}>{STATE[opsState(sel, now)].label}</span>
                  <VerdictBadge verdict={checks[sel.id].verdict} />
                </p>
              </div>
              <p className="tabular mt-1 font-mono text-[11.5px] text-graphite">
                {ist(sel.start, { weekday: "short", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}–{ist(missionEnd(sel))} · {sel.lat.toFixed(4)}°N {sel.lng.toFixed(4)}°E · {sel.altitudeFt} FT
              </p>
              <p className="mt-1 text-[13.5px]">
                {sel.status === "scheduled" ? `${name(reg.pilots, sel.pilotId)} · ${name(reg.aircraft, sel.aircraftId)}` : <span className="text-permit">No crew assigned</span>}
              </p>
              <div className="mt-4">
                <CheckList result={checks[sel.id]} />
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px]">
                <span className="font-mono text-[10.5px] text-muted">DELAY</span>
                {[30, 60, 120].map((min) => (
                  <button key={min} type="button" onClick={() => update(delay(sel, min))} className="tabular border border-ink px-3 py-1.5 font-mono text-[12px] hover:border-signal hover:text-signal">
                    +{min} MIN
                  </button>
                ))}
                {sel.status === "scheduled" && (
                  <Link href={`/techlog?mission=${sel.id}`} className="border-b border-ink pb-0.5 font-medium hover:border-signal hover:text-signal">
                    Record flight
                  </Link>
                )}
                <Link href="/missions" className="border-b border-ink pb-0.5 hover:border-signal hover:text-signal">
                  {sel.status === "scheduled" ? "Change crew" : "Assign crew"}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    update({ ...sel, status: "cancelled" });
                    setSelected(null);
                  }}
                  className="text-muted hover:text-nofly"
                >
                  Cancel mission
                </button>
              </div>
            </div>
          )}
        </section>

        <section className="lg:col-span-4">
          <h2 className="font-mono text-[10.5px] text-muted">
            ALERT QUEUE · <span className={queue.length ? "text-nofly" : "text-ink"}>{String(queue.length).padStart(3, "0")}</span>
          </h2>
          {queue.length === 0 ? (
            <p className="mt-4 text-[14px] text-go">Nothing needs attention.</p>
          ) : (
            <ul className="mt-4 border-t border-hair">
              {queue.map((a) => (
                <li key={a.id} className="border-b border-hair">
                  <button type="button" disabled={!a.missionId} onClick={() => a.missionId && setSelected(a.missionId)} className="w-full py-3 text-left enabled:hover:bg-paper">
                    <p className="flex items-baseline justify-between gap-3">
                      <span className="text-[14px] font-medium">{a.title}</span>
                      <span className={`font-mono text-[10.5px] font-medium ${STATUS[a.status].cls}`}>{STATUS[a.status].code}</span>
                    </p>
                    <p className="mt-0.5 text-[13px] leading-snug text-muted">{a.detail}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
