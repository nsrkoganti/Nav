"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckList, DEFAULT_SETTINGS, SettingsFields, VerdictBadge, VerdictBlock, type Settings } from "@/components/CheckPanel";
import { DRONE_CITY, sampleNotams } from "@/lib/airspace";
import { checkFlight, fetchWeather, type CheckResult } from "@/lib/check";
import { toLocalInput } from "@/lib/time";
import { airworthiness, loadRegistry, paperwork, requiredReading, type Registry } from "@/lib/registry";

type LoggedFlight = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  start: string;
  minutes: number;
  settings: Settings;
  pilot?: string;
  aircraft?: string;
  result: CheckResult;
  checkedAt: string;
};

const STORE = "nav-flights";

/** The start of the next hour, for the plan form. */
const nextHour = () => {
  const d = new Date();
  d.setMinutes(0, 0, 0);
  d.setHours(d.getHours() + 1);
  return toLocalInput(d);
};

export function FlightsView() {
  const [name, setName] = useState("Crop survey, block 7");
  const [lat, setLat] = useState(DRONE_CITY.at[1]);
  const [lng, setLng] = useState(DRONE_CITY.at[0]);
  const [start, setStart] = useState(nextHour);
  const [minutes, setMinutes] = useState(30);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<LoggedFlight[]>([]);
  const [reg, setReg] = useState<Registry>({ pilots: [], aircraft: [], sorties: [], defects: [], docs: [] });
  const [pilotId, setPilotId] = useState("");
  const [aircraftId, setAircraftId] = useState("");
  const pilot = reg.pilots.find((p) => p.id === pilotId);
  const craft = reg.aircraft.find((a) => a.id === aircraftId);
  const fromRecords = Boolean(pilot && craft);

  // Coming from the Airspace map: take the point and altitude from the link, and load the logbook.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const saved = JSON.parse(localStorage.getItem(STORE) ?? "[]") as LoggedFlight[];
    // Reading the URL and storage can only happen in the browser, after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLog(saved);
    const r = loadRegistry();
    setReg(r);
    setPilotId(r.pilots[0]?.id ?? "");
    setAircraftId(r.aircraft[0]?.id ?? "");
    if (q.get("lat") && q.get("lng")) {
      setLat(Number(q.get("lat")));
      setLng(Number(q.get("lng")));
      setSettings((s) => ({ ...s, altitudeFt: Number(q.get("alt")) || s.altitudeFt }));
      setName("New flight");
    }
  }, []);

  const save = (next: LoggedFlight[]) => {
    setLog(next);
    localStorage.setItem(STORE, JSON.stringify(next));
  };

  const run = async () => {
    setBusy(true);
    const from = new Date(start);
    const to = new Date(from.getTime() + minutes * 60_000);
    const weather = await fetchWeather([lng, lat], from);
    const used = pilot && craft ? { ...settings, ...paperwork(pilot, craft, from) } : settings;
    const r = checkFlight({ at: [lng, lat], start: from, end: to, ...used }, sampleNotams(), weather, craft && pilot ? [...airworthiness(craft, reg.defects), requiredReading(pilot, reg.docs)] : []);
    setResult(r);
    setBusy(false);
    const entry = { id: crypto.randomUUID(), name, lat, lng, start: from.toISOString(), minutes, settings: used, pilot: pilot?.name, aircraft: craft?.name, result: r, checkedAt: new Date().toISOString() };
    save([entry, ...log]);
  };

  const exportCsv = () => {
    const rows = [
      ["Name", "Start", "Minutes", "Latitude", "Longitude", "Altitude ft", "Category", "Pilot", "Aircraft", "Verdict", "Checked at"],
      ...log.map((f) => [f.name, f.start, f.minutes, f.lat, f.lng, f.settings.altitudeFt, f.settings.category, f.pilot ?? "", f.aircraft ?? "", f.result.verdict, f.checkedAt]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "nav-flight-log.csv";
    a.click();
  };

  const input = "mt-1.5 h-10 w-full border border-hair bg-paper px-3 text-[14px]";
  const label = "block font-mono text-[10.5px] text-muted";

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6">
      <header className="grid gap-6 border-b border-hair pb-10 pt-12 lg:grid-cols-12">
        <p className="font-mono text-[10.5px] text-muted lg:col-span-3">03 / FLIGHTS</p>
        <div className="lg:col-span-9">
          <h1 className="wide text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[0.95]">Plan, check, log.</h1>
          <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-graphite">
            Each planned flight is checked against zones, NOTAMs, paperwork and the forecast for its hour, and kept as a compliance record.
          </p>
        </div>
      </header>

      <div className="grid gap-10 py-10 lg:grid-cols-12">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run();
          }}
          className="space-y-5 lg:col-span-5"
        >
          <h2 className="font-mono text-[10.5px] text-muted">FLIGHT PLAN</h2>
          <label className={label}>
            NAME
            <input value={name} onChange={(e) => setName(e.target.value)} required className={`${input} font-sans text-ink`} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className={label}>
              LATITUDE °N
              <input type="number" step="0.0001" value={lat} onChange={(e) => setLat(Number(e.target.value))} className={`${input} tabular text-ink`} />
            </label>
            <label className={label}>
              LONGITUDE °E
              <input type="number" step="0.0001" value={lng} onChange={(e) => setLng(Number(e.target.value))} className={`${input} tabular text-ink`} />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className={label}>
              START (IST)
              <input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} required className={`${input} tabular text-ink`} />
            </label>
            <label className={label}>
              DURATION MIN
              <input type="number" min={5} max={480} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className={`${input} tabular text-ink`} />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className={label}>
              PILOT
              <select value={pilotId} onChange={(e) => setPilotId(e.target.value)} className={`${input} text-ink`}>
                <option value="">Enter by hand</option>
                {reg.pilots.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={label}>
              AIRCRAFT
              <select value={aircraftId} onChange={(e) => setAircraftId(e.target.value)} className={`${input} text-ink`}>
                <option value="">Enter by hand</option>
                {reg.aircraft.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} · {a.category}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {fromRecords && (
            <p className="text-[13px] text-muted">
              Category, UIN, certificate, insurance, service hours and battery come from the{" "}
              <Link href="/registry" className="border-b border-muted hover:text-ink">
                registry
              </Link>
              .
            </p>
          )}
          <SettingsFields value={settings} onChange={setSettings} altitudeOnly={fromRecords} />
          <button type="submit" disabled={busy} className="inline-flex h-12 w-full items-center justify-center gap-3 bg-ink text-[14px] font-medium text-paper transition-colors hover:bg-signal disabled:opacity-60">
            {busy ? "Checking…" : <>Check and log <span aria-hidden>→</span></>}
          </button>
        </form>

        <div className="lg:col-span-7">
          {result ? (
            <div className="space-y-6">
              <VerdictBlock verdict={result.verdict} coords={`${lat.toFixed(4)}°N ${lng.toFixed(4)}°E`} />
              <CheckList result={result} />
            </div>
          ) : (
            <div className="flex h-full min-h-56 flex-col justify-between border border-dashed border-hair p-6">
              <p className="font-mono text-[10.5px] text-muted">VERDICT · AWAITING PLAN</p>
              <p className="max-w-sm text-[15px] text-graphite">Fill in the plan and run the check. The forecast for the flight&apos;s hour comes from Open-Meteo.</p>
            </div>
          )}
        </div>
      </div>

      <section className="border-t border-hair py-10">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-mono text-[10.5px] text-muted">
            LOGBOOK · <span className="text-ink">{String(log.length).padStart(3, "0")}</span> ENTRIES
          </h2>
          {log.length > 0 && (
            <div className="flex gap-5 text-[13px]">
              <button type="button" onClick={exportCsv} className="border-b border-ink pb-0.5 font-medium hover:border-signal hover:text-signal">
                Export CSV
              </button>
              <button type="button" onClick={() => save([])} className="text-muted hover:text-nofly">
                Clear
              </button>
            </div>
          )}
        </div>
        {log.length === 0 ? (
          <p className="mt-4 text-[14px] text-muted">No flights logged yet. Checked flights are kept in this browser only.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-[14px]">
              <thead className="border-y border-hair font-mono text-[10.5px] text-muted">
                <tr>
                  <th className="py-2.5 pr-4 font-normal">FLIGHT</th>
                  <th className="py-2.5 pr-4 font-normal">START</th>
                  <th className="py-2.5 pr-4 font-normal">POSITION</th>
                  <th className="py-2.5 pr-4 font-normal">ALT</th>
                  <th className="py-2.5 pr-4 font-normal">CREW</th>
                  <th className="py-2.5 font-normal">VERDICT</th>
                </tr>
              </thead>
              <tbody>
                {log.map((f) => (
                  <tr key={f.id} className="border-b border-hair">
                    <td className="py-3 pr-4 font-medium">{f.name}</td>
                    <td className="tabular py-3 pr-4 font-mono text-[12px] text-graphite">
                      {new Date(f.start).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" })} · {f.minutes} MIN
                    </td>
                    <td className="tabular py-3 pr-4 font-mono text-[12px] text-graphite">
                      {f.lat.toFixed(4)}°N {f.lng.toFixed(4)}°E
                    </td>
                    <td className="tabular py-3 pr-4 font-mono text-[12px]">{f.settings.altitudeFt} FT</td>
                    <td className="py-3 pr-4 text-[13px] text-graphite">{[f.pilot, f.aircraft].filter(Boolean).join(" · ") || "—"}</td>
                    <td className="py-3">
                      <VerdictBadge verdict={f.result.verdict} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
