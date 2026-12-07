"use client";

import { useState, type FormEvent } from "react";
import { loadRegistry, recordSortie, saveRegistry, sortieHours, type Defect, type Registry, type Sortie } from "@/lib/registry";
import { toLocalInput } from "@/lib/time";

const input = "mt-1.5 h-11 w-full border border-hair bg-paper px-3 font-sans text-[15px] text-ink";
const label = "block font-mono text-[10.5px] text-muted";
const istTime = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });

export function TechLogView() {
  const [reg, setReg] = useState<Registry>(loadRegistry);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  // Arriving from a scheduled mission ("Record flight"): fill the form from it and close it on save.
  const [mission, setMission] = useState(() => {
    const id = new URLSearchParams(window.location.search).get("mission");
    return reg.missions.find((m) => m.id === id && m.status === "scheduled");
  });
  const now = new Date();
  const takeoff = mission ? new Date(mission.start) : new Date(now.getTime() - 30 * 60_000);
  const landing = mission ? new Date(takeoff.getTime() + mission.minutes * 60_000) : now;

  const save = (next: Registry) => {
    setReg(next);
    saveRegistry(next);
  };
  const aircraftName = (id: string) => reg.aircraft.find((a) => a.id === id)?.name ?? "Removed aircraft";
  const pilotName = (id: string) => reg.pilots.find((p) => p.id === id)?.name ?? "Removed pilot";
  const openDefects = reg.defects.filter((d) => !d.closed);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const f = (k: string) => String(d.get(k) ?? "").trim();
    const sortie: Sortie = {
      id: crypto.randomUUID(),
      aircraftId: f("aircraft"),
      pilotId: f("pilot"),
      takeoff: new Date(f("takeoff")).toISOString(),
      landing: new Date(f("landing")).toISOString(),
      batteries: Number(f("batteries")),
      notes: f("notes"),
      missionId: mission?.id,
    };
    if (sortieHours(sortie) <= 0) {
      setError("Landing must be after take-off.");
      return;
    }
    let next = recordSortie(reg, sortie);
    if (f("defect")) {
      const defect: Defect = { id: crypto.randomUUID(), aircraftId: sortie.aircraftId, reported: sortie.landing, text: f("defect"), grounding: d.get("grounding") === "on" };
      next = { ...next, defects: [defect, ...next.defects] };
    }
    save(next);
    setError("");
    setSaved(`Logged ${Math.round(sortieHours(sortie) * 60)} min on ${aircraftName(sortie.aircraftId)}${mission ? `; mission for ${mission.client} closed` : ""}.`);
    e.currentTarget.reset();
    setMission(undefined);
  };

  const close = (e: FormEvent<HTMLFormElement>, id: string) => {
    e.preventDefault();
    const action = String(new FormData(e.currentTarget).get("action") ?? "").trim();
    save({ ...reg, defects: reg.defects.map((d) => (d.id === id ? { ...d, closed: new Date().toISOString(), action } : d)) });
  };

  if (!reg.aircraft.length || !reg.pilots.length) {
    return (
      <div className="mx-auto w-full max-w-[1400px] px-4 py-16 sm:px-6">
        <p className="text-[15px] text-graphite">Add at least one pilot and one aircraft in the Registry before using the tech log.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6">
      <header className="grid gap-6 border-b border-hair pb-10 pt-12 lg:grid-cols-12">
        <p className="font-mono text-[10.5px] text-muted lg:col-span-3">06 / TECH LOG</p>
        <div className="lg:col-span-9">
          <h1 className="wide text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[0.95]">After every flight.</h1>
          <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-graphite">
            Record what was actually flown and anything found wrong. Hours and battery cycles go onto the aircraft; a grounding defect stops it passing the pre-flight check until it is closed.
          </p>
        </div>
      </header>

      <div className="grid gap-10 py-10 lg:grid-cols-12">
        {/* Entry form: built to be filled in on a phone in the field */}
        <form key={mission?.id ?? "free"} onSubmit={submit} className="space-y-4 lg:col-span-5">
          <h2 className="font-mono text-[10.5px] text-muted">RECORD A FLIGHT</h2>
          {mission && (
            <p className="border-l-2 border-signal pl-3 text-[14px]">
              Mission for <span className="font-medium">{mission.client}</span>, <span className="capitalize">{mission.kind}</span>. It is marked flown when you record this.
            </p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <label className={label}>
              AIRCRAFT
              <select name="aircraft" required defaultValue={mission?.aircraftId} className={input}>
                {reg.aircraft.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={label}>
              PILOT
              <select name="pilot" required defaultValue={mission?.pilotId} className={input}>
                {reg.pilots.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={label}>
              TAKE-OFF
              <input name="takeoff" type="datetime-local" required defaultValue={toLocalInput(takeoff)} className={`${input} tabular`} />
            </label>
            <label className={label}>
              LANDING
              <input name="landing" type="datetime-local" required defaultValue={toLocalInput(landing)} className={`${input} tabular`} />
            </label>
          </div>
          <label className={label}>
            BATTERY CYCLES USED
            <input name="batteries" type="number" min={0} max={20} required defaultValue={1} className={`${input} tabular`} />
          </label>
          <label className={label}>
            NOTES
            <input name="notes" placeholder="Area covered, payload, anything unusual" defaultValue={mission ? [mission.client, mission.notes].filter(Boolean).join(": ") : undefined} className={input} />
          </label>
          <fieldset className="space-y-3 border-t border-hair pt-4">
            <legend className="font-mono text-[10.5px] text-muted">DEFECT FOUND (OPTIONAL)</legend>
            <textarea name="defect" rows={2} placeholder="e.g. Rear-left propeller chipped" className="w-full border border-hair bg-paper px-3 py-2 text-[15px]" />
            <label className="flex items-center gap-2 text-[14px]">
              <input type="checkbox" name="grounding" className="h-4 w-4 accent-nofly" />
              Grounding: the aircraft must not fly until this is fixed
            </label>
          </fieldset>
          {error && <p className="text-[14px] text-nofly">{error}</p>}
          {saved && !error && <p className="text-[14px] text-go">{saved}</p>}
          <button type="submit" className="inline-flex h-12 w-full items-center justify-center gap-3 bg-ink text-[14px] font-medium text-paper transition-colors hover:bg-signal">
            Record flight <span aria-hidden>→</span>
          </button>
        </form>

        {/* Open defects */}
        <section className="lg:col-span-7">
          <h2 className="font-mono text-[10.5px] text-muted">
            OPEN DEFECTS · <span className={openDefects.length ? "text-nofly" : "text-ink"}>{String(openDefects.length).padStart(3, "0")}</span>
          </h2>
          {openDefects.length === 0 ? (
            <p className="mt-4 text-[14px] text-muted">No open defects.</p>
          ) : (
            <ul className="mt-4 border-t border-hair">
              {openDefects.map((d) => (
                <li key={d.id} className="border-b border-hair py-4">
                  <p className="flex items-baseline justify-between gap-4">
                    <span className="font-medium">{aircraftName(d.aircraftId)}</span>
                    <span className={`font-mono text-[10.5px] font-medium ${d.grounding ? "text-nofly" : "text-permit"}`}>{d.grounding ? "GROUNDED" : "OPEN"}</span>
                  </p>
                  <p className="mt-1 text-[14px] text-graphite">{d.text}</p>
                  <p className="tabular mt-1 font-mono text-[11px] text-muted">REPORTED {istTime(d.reported)}</p>
                  <form onSubmit={(e) => close(e, d.id)} className="mt-3 flex gap-2">
                    <input name="action" required placeholder="Action taken, e.g. propeller replaced" aria-label="Action taken" className="h-10 flex-1 border border-hair bg-paper px-3 text-[14px]" />
                    <button type="submit" className="h-10 border border-ink px-4 text-[13px] font-medium hover:border-signal hover:text-signal">
                      Close
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Flown sorties */}
      <section className="border-t border-hair py-10">
        <h2 className="font-mono text-[10.5px] text-muted">
          FLOWN · <span className="text-ink">{String(reg.sorties.length).padStart(3, "0")}</span> SORTIES
        </h2>
        {reg.sorties.length === 0 ? (
          <p className="mt-4 text-[14px] text-muted">No flights recorded yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-[14px]">
              <thead className="border-y border-hair font-mono text-[10.5px] text-muted">
                <tr>
                  <th className="py-2.5 pr-4 font-normal">TAKE-OFF</th>
                  <th className="py-2.5 pr-4 font-normal">AIRCRAFT</th>
                  <th className="py-2.5 pr-4 font-normal">PILOT</th>
                  <th className="py-2.5 pr-4 font-normal">TIME</th>
                  <th className="py-2.5 pr-4 font-normal">CYCLES</th>
                  <th className="py-2.5 font-normal">NOTES</th>
                </tr>
              </thead>
              <tbody>
                {reg.sorties.map((s) => (
                  <tr key={s.id} className="border-b border-hair">
                    <td className="tabular py-3 pr-4 font-mono text-[12px] text-graphite">{istTime(s.takeoff)}</td>
                    <td className="py-3 pr-4 font-medium">{aircraftName(s.aircraftId)}</td>
                    <td className="py-3 pr-4">{pilotName(s.pilotId)}</td>
                    <td className="tabular py-3 pr-4 font-mono text-[12px]">{Math.round(sortieHours(s) * 60)} MIN</td>
                    <td className="tabular py-3 pr-4 font-mono text-[12px]">{s.batteries}</td>
                    <td className="py-3 text-[13px] text-muted">{s.notes || "—"}</td>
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
