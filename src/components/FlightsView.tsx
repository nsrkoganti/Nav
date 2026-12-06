"use client";

import { useEffect, useState } from "react";
import { CheckList, DEFAULT_SETTINGS, SettingsFields, VerdictBadge, type Settings } from "@/components/CheckPanel";
import { DRONE_CITY, sampleNotams } from "@/lib/airspace";
import { checkFlight, fetchWeather, type CheckResult } from "@/lib/check";

type LoggedFlight = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  start: string;
  minutes: number;
  settings: Settings;
  result: CheckResult;
  checkedAt: string;
};

const STORE = "nav-flights";

const todayLocal = () => {
  const d = new Date();
  d.setMinutes(0, 0, 0);
  d.setHours(d.getHours() + 1);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
};

export function FlightsView() {
  const [name, setName] = useState("Crop survey, block 7");
  const [lat, setLat] = useState(DRONE_CITY.at[1]);
  const [lng, setLng] = useState(DRONE_CITY.at[0]);
  const [start, setStart] = useState(todayLocal);
  const [minutes, setMinutes] = useState(30);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<LoggedFlight[]>([]);

  // Coming from the Airspace map: take the point and altitude from the link, and load the logbook.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const saved = JSON.parse(localStorage.getItem(STORE) ?? "[]") as LoggedFlight[];
    // Reading the URL and storage can only happen in the browser, after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLog(saved);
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
    const r = checkFlight({ at: [lng, lat], start: from, end: to, ...settings }, sampleNotams(), weather);
    setResult(r);
    setBusy(false);
    save([{ id: crypto.randomUUID(), name, lat, lng, start: from.toISOString(), minutes, settings, result: r, checkedAt: new Date().toISOString() }, ...log]);
  };

  const exportCsv = () => {
    const rows = [
      ["Name", "Start", "Minutes", "Latitude", "Longitude", "Altitude ft", "Category", "Verdict", "Checked at"],
      ...log.map((f) => [f.name, f.start, f.minutes, f.lat, f.lng, f.settings.altitudeFt, f.settings.category, f.result.verdict, f.checkedAt]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "nav-flight-log.csv";
    a.click();
  };

  const input = "mt-1.5 h-10 w-full rounded-lg bg-raised px-3 text-sm ring-1 ring-line";

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sky">Flights</p>
      <h1 className="mt-1.5 text-3xl font-semibold tracking-tight">Plan, check and log</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        Every planned flight is checked against zones, NOTAMs, paperwork and the forecast for its time, then kept in the logbook as a compliance record.
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1fr]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run();
          }}
          className="space-y-4 rounded-2xl bg-panel p-5 ring-1 ring-line"
        >
          <h2 className="font-semibold">Flight plan</h2>
          <label className="block text-sm">
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} required className={input} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm">
              Latitude
              <input type="number" step="0.0001" value={lat} onChange={(e) => setLat(Number(e.target.value))} className={`${input} tabular font-mono`} />
            </label>
            <label className="block text-sm">
              Longitude
              <input type="number" step="0.0001" value={lng} onChange={(e) => setLng(Number(e.target.value))} className={`${input} tabular font-mono`} />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm">
              Start
              <input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} required className={input} />
            </label>
            <label className="block text-sm">
              Duration (minutes)
              <input type="number" min={5} max={480} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className={input} />
            </label>
          </div>
          <SettingsFields value={settings} onChange={setSettings} />
          <button type="submit" disabled={busy} className="h-11 w-full rounded-lg bg-sky text-sm font-semibold text-night hover:brightness-110 disabled:opacity-60">
            {busy ? "Checking…" : "Check and add to logbook"}
          </button>
        </form>

        <div>
          {result ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">Result</h2>
                <VerdictBadge verdict={result.verdict} />
              </div>
              <CheckList result={result} />
            </div>
          ) : (
            <div className="flex h-full min-h-48 items-center justify-center rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted">
              Fill in the plan and run the check. The forecast for the flight&apos;s time comes from Open-Meteo.
            </div>
          )}
        </div>
      </div>

      <section className="mt-12">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold">Logbook</h2>
          {log.length > 0 && (
            <div className="flex gap-2">
              <button type="button" onClick={exportCsv} className="rounded-lg px-3 py-1.5 text-sm ring-1 ring-line hover:bg-raised">
                Export CSV
              </button>
              <button type="button" onClick={() => save([])} className="rounded-lg px-3 py-1.5 text-sm text-muted ring-1 ring-line hover:text-nofly">
                Clear
              </button>
            </div>
          )}
        </div>
        {log.length === 0 ? (
          <p className="mt-4 text-sm text-muted">No flights logged yet. Checked flights are stored in this browser only.</p>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-xl ring-1 ring-line">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-panel text-xs uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Flight</th>
                  <th className="px-4 py-3 font-medium">Start</th>
                  <th className="px-4 py-3 font-medium">Position</th>
                  <th className="px-4 py-3 font-medium">Altitude</th>
                  <th className="px-4 py-3 font-medium">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {log.map((f) => (
                  <tr key={f.id} className="hover:bg-panel/60">
                    <td className="px-4 py-3 font-medium">{f.name}</td>
                    <td className="tabular px-4 py-3 text-muted">
                      {new Date(f.start).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} · {f.minutes} min
                    </td>
                    <td className="tabular px-4 py-3 font-mono text-xs text-muted">
                      {f.lat.toFixed(4)}, {f.lng.toFixed(4)}
                    </td>
                    <td className="tabular px-4 py-3">{f.settings.altitudeFt} ft</td>
                    <td className="px-4 py-3">
                      <VerdictBadge verdict={f.result.verdict} small />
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
