import { sampleNotams } from "./airspace";
import { checkFlight, type CheckResult, type Weather } from "./check";
import { airworthiness, paperwork, requiredReading, type Aircraft, type Pilot, type Registry } from "./registry";

export type MissionKind = "survey" | "spraying" | "inspection" | "delivery";
export const MISSION_KINDS: MissionKind[] = ["survey", "spraying", "inspection", "delivery"];

export type MissionStatus = "requested" | "scheduled" | "flown" | "cancelled";

/** A job for a client: what, where and when, and once scheduled, who flies it on what. */
export type Mission = {
  id: string;
  client: string;
  kind: MissionKind;
  lat: number;
  lng: number;
  start: string; // ISO
  minutes: number;
  altitudeFt: number;
  notes: string;
  status: MissionStatus;
  pilotId?: string;
  aircraftId?: string;
};

export const missionEnd = (m: Mission) => new Date(new Date(m.start).getTime() + m.minutes * 60_000);
const overlaps = (a: Mission, b: Mission) => new Date(a.start) < missionEnd(b) && new Date(b.start) < missionEnd(a);

/** Why this pilot and aircraft cannot take the mission; empty when they can. */
export function crewProblems(reg: Registry, m: Mission, p: Pilot, a: Aircraft): string[] {
  const on = new Date(m.start);
  const pw = paperwork(p, a, on);
  const out: string[] = [];
  if (!pw.rpc) out.push(p.categories.includes(a.category) ? `${p.name}'s RPC is not valid on the day` : `${p.name}'s RPC does not cover ${a.category} drones`);
  if (!pw.uin && a.category !== "nano") out.push(`${a.name} has no UIN`);
  if (!pw.insurance) out.push(`${a.name} is not insured on the day`);
  for (const i of airworthiness(a, reg.defects)) if (i.status === "fail") out.push(i.detail);
  for (const o of reg.missions) {
    if (o.id === m.id || o.status !== "scheduled" || !overlaps(o, m)) continue;
    if (o.pilotId === p.id) out.push(`${p.name} is flying for ${o.client} then`);
    if (o.aircraftId === a.id) out.push(`${a.name} is booked for ${o.client} then`);
  }
  return out;
}

/** Every pilot–aircraft pair for the mission, the ones that can take it first. */
export function crewOptions(reg: Registry, m: Mission) {
  return reg.pilots
    .flatMap((p) => reg.aircraft.map((a) => ({ pilot: p, aircraft: a, problems: crewProblems(reg, m, p, a) })))
    .sort((x, y) => x.problems.length - y.problems.length);
}

/** The pre-flight check for the mission with its assigned crew; without a forecast, weather is left to the day. */
export function missionCheck(reg: Registry, m: Mission, weather: Weather | null = null): CheckResult {
  const p = reg.pilots.find((x) => x.id === m.pilotId);
  const a = reg.aircraft.find((x) => x.id === m.aircraftId);
  const start = new Date(m.start);
  const crew = p && a ? paperwork(p, a, start) : { category: "micro" as const, uin: true, rpc: true, insurance: true };
  const extra = p && a ? [...airworthiness(a, reg.defects), requiredReading(p, reg.docs)] : [];
  return checkFlight({ at: [m.lng, m.lat], altitudeFt: m.altitudeFt, start, end: missionEnd(m), ...crew }, sampleNotams(), weather, extra);
}
