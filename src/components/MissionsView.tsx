"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { STATUS, VerdictBadge } from "@/components/CheckPanel";
import { input, label, read } from "@/components/RegistryView";
import { DRONE_CITY } from "@/lib/airspace";
import { crewOptions, crewProblems, missionCheck, MISSION_KINDS, type Mission, type MissionKind, type MissionStatus } from "@/lib/missions";
import { loadRegistry, saveRegistry, type Registry } from "@/lib/registry";
import { toLocalInput } from "@/lib/time";

const istTime = (iso: string) => new Date(iso).toLocaleString("en-GB", { weekday: "short", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });

const TAG: Record<MissionStatus, string> = {
  requested: "text-permit",
  scheduled: "text-go",
  flown: "text-muted",
  cancelled: "text-muted line-through",
};

export function MissionsView() {
  const [reg, setReg] = useState<Registry>(loadRegistry);
  const [tomorrow] = useState(() => {
    const d = new Date(Date.now() + 86_400_000);
    d.setHours(9, 0, 0, 0);
    return d;
  });
  const save = (next: Registry) => {
    setReg(next);
    saveRegistry(next);
  };
  const update = (id: string, change: Partial<Mission>) => save({ ...reg, missions: reg.missions.map((m) => (m.id === id ? { ...m, ...change } : m)) });
  const pilotName = (id?: string) => reg.pilots.find((p) => p.id === id)?.name ?? "Removed pilot";
  const aircraftName = (id?: string) => reg.aircraft.find((a) => a.id === id)?.name ?? "Removed aircraft";

  const byStart = [...reg.missions].sort((a, b) => a.start.localeCompare(b.start));
  const active = byStart.filter((m) => m.status === "requested" || m.status === "scheduled");
  const done = byStart.filter((m) => m.status === "flown" || m.status === "cancelled").reverse();

  const create = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const { f } = read(e);
    const m: Mission = {
      id: crypto.randomUUID(),
      client: f("client"),
      kind: f("kind") as MissionKind,
      lat: Number(f("lat")),
      lng: Number(f("lng")),
      start: new Date(f("start")).toISOString(),
      minutes: Number(f("minutes")),
      altitudeFt: Number(f("altitude")),
      notes: f("notes"),
      status: "requested",
    };
    save({ ...reg, missions: [...reg.missions, m] });
    e.currentTarget.reset();
  };

  const assign = (e: FormEvent<HTMLFormElement>, id: string) => {
    e.preventDefault();
    const [pilotId, aircraftId] = String(new FormData(e.currentTarget).get("crew")).split("|");
    update(id, { pilotId, aircraftId, status: "scheduled" });
  };


  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6">
      <header className="grid gap-6 border-b border-hair pb-10 pt-12 lg:grid-cols-12">
        <p className="font-mono text-[10.5px] text-muted lg:col-span-3">08 / MISSIONS</p>
        <div className="lg:col-span-9">
          <h1 className="wide text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[0.95]">Jobs, crews, schedule.</h1>
          <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-graphite">
            Each client job is checked against the airspace and assigned to a pilot and aircraft that can legally fly it and are free at that time. Recording the flight in the tech log closes it.
          </p>
        </div>
      </header>

      <div className="grid gap-10 py-10 lg:grid-cols-12">
        <form onSubmit={create} className="space-y-4 lg:col-span-4">
          <h2 className="font-mono text-[10.5px] text-muted">NEW MISSION</h2>
          <div className="grid grid-cols-2 gap-3">
            <label className={`${label} col-span-2`}>
              CLIENT
              <input name="client" required className={input} />
            </label>
            <label className={label}>
              KIND
              <select name="kind" className={`${input} capitalize`}>
                {MISSION_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </label>
            <label className={label}>
              ALTITUDE FT
              <input name="altitude" type="number" min={0} max={1000} required defaultValue={120} className={`${input} tabular`} />
            </label>
            <label className={label}>
              LATITUDE °N
              <input name="lat" type="number" step="0.0001" required defaultValue={DRONE_CITY.at[1]} className={`${input} tabular`} />
            </label>
            <label className={label}>
              LONGITUDE °E
              <input name="lng" type="number" step="0.0001" required defaultValue={DRONE_CITY.at[0]} className={`${input} tabular`} />
            </label>
            <label className={label}>
              START
              <input name="start" type="datetime-local" required defaultValue={toLocalInput(tomorrow)} className={`${input} tabular`} />
            </label>
            <label className={label}>
              MINUTES
              <input name="minutes" type="number" min={5} max={480} required defaultValue={60} className={`${input} tabular`} />
            </label>
          </div>
          <label className={label}>
            NOTES
            <input name="notes" placeholder="Area, crop, asset, payload" className={input} />
          </label>
          <button type="submit" className="inline-flex h-11 w-full items-center justify-center bg-ink text-[14px] font-medium text-paper transition-colors hover:bg-signal">
            Add mission
          </button>
        </form>

        <section className="lg:col-span-8">
          <h2 className="font-mono text-[10.5px] text-muted">
            ACTIVE · <span className="text-ink">{String(active.length).padStart(3, "0")}</span>
          </h2>
          {active.length === 0 && <p className="mt-4 text-[14px] text-muted">No missions waiting.</p>}
          <ul className="mt-4 border-t border-hair">
            {active.map((m) => {
              const check = missionCheck(reg, m);
              // Weather is checked on the day; here it only says there is no forecast yet.
              const issues = check.items.filter((i) => i.status !== "pass" && i.id !== "wx");
              const options = m.status === "requested" ? crewOptions(reg, m) : [];
              // A scheduled crew can stop being valid later: an expired RPC, a grounding defect, a removed record.
              const pilot = reg.pilots.find((p) => p.id === m.pilotId);
              const craft = reg.aircraft.find((a) => a.id === m.aircraftId);
              const crewNow = m.status !== "scheduled" ? [] : pilot && craft ? crewProblems(reg, m, pilot, craft) : ["Crew record removed"];
              return (
                <li key={m.id} className="border-b border-hair py-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <p>
                      <span className="font-medium">{m.client}</span>
                      <span className="ml-2 text-[13px] capitalize text-muted">{m.kind}</span>
                    </p>
                    <p className="flex items-center gap-4">
                      <span className={`font-mono text-[10.5px] font-medium uppercase ${TAG[m.status]}`}>{m.status}</span>
                      <VerdictBadge verdict={check.verdict} />
                    </p>
                  </div>
                  <p className="tabular mt-1 font-mono text-[11.5px] text-graphite">
                    {istTime(m.start)} · {m.minutes} MIN · {m.lat.toFixed(4)}°N {m.lng.toFixed(4)}°E · {m.altitudeFt} FT
                  </p>
                  {m.notes && <p className="mt-1 text-[13.5px] text-muted">{m.notes}</p>}

                  {issues.length > 0 && (
                    <ul className="mt-3 space-y-1">
                      {issues.map((i) => (
                        <li key={i.id} className="text-[13px] leading-snug">
                          <span className={`font-mono text-[10.5px] font-medium ${STATUS[i.status].cls}`}>{STATUS[i.status].code}</span> <span className="text-graphite">{i.label}:</span> <span className="text-muted">{i.detail}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {m.status === "scheduled" ? (
                    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px]">
                      <span className="font-medium">
                        {pilotName(m.pilotId)} · {aircraftName(m.aircraftId)}
                      </span>
                      {crewNow.map((p) => (
                        <span key={p} className="text-nofly">
                          {p}
                        </span>
                      ))}
                      <Link href={`/techlog?mission=${m.id}`} className="border-b border-ink pb-0.5 hover:border-signal hover:text-signal">
                        Record flight
                      </Link>
                      <button type="button" onClick={() => update(m.id, { status: "requested", pilotId: undefined, aircraftId: undefined })} className="text-muted hover:text-ink">
                        Change crew
                      </button>
                      <button type="button" onClick={() => update(m.id, { status: "cancelled" })} className="text-muted hover:text-nofly">
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={(e) => assign(e, m.id)} className="mt-3 flex flex-wrap gap-2">
                      <select name="crew" aria-label="Pilot and aircraft" className="h-10 min-w-0 flex-1 border border-hair bg-paper px-3 text-[13.5px]">
                        {options.map(({ pilot, aircraft, problems }) => (
                          <option key={`${pilot.id}|${aircraft.id}`} value={`${pilot.id}|${aircraft.id}`} disabled={problems.length > 0}>
                            {pilot.name} · {aircraft.name} ({aircraft.category}){problems.length ? ` — ${problems[0]}` : ""}
                          </option>
                        ))}
                      </select>
                      <button type="submit" disabled={!options.some((o) => !o.problems.length)} className="h-10 bg-ink px-4 text-[13px] font-medium text-paper hover:bg-signal disabled:opacity-40">
                        Assign
                      </button>
                      <button type="button" onClick={() => update(m.id, { status: "cancelled" })} className="px-2 text-[13px] text-muted hover:text-nofly">
                        Cancel
                      </button>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {done.length > 0 && (
        <section className="border-t border-hair py-10">
          <h2 className="font-mono text-[10.5px] text-muted">
            DONE · <span className="text-ink">{String(done.length).padStart(3, "0")}</span>
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[14px]">
              <tbody>
                {done.map((m) => (
                  <tr key={m.id} className="border-b border-hair">
                    <td className="tabular py-3 pr-4 font-mono text-[12px] text-graphite">{istTime(m.start)}</td>
                    <td className="py-3 pr-4 font-medium">{m.client}</td>
                    <td className="py-3 pr-4 capitalize text-muted">{m.kind}</td>
                    <td className="py-3 pr-4 text-[13px]">{m.pilotId ? `${pilotName(m.pilotId)} · ${aircraftName(m.aircraftId)}` : "—"}</td>
                    <td className={`py-3 font-mono text-[10.5px] font-medium uppercase ${TAG[m.status]}`}>{m.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
