import type { Status } from "./check";
import { crewProblems, missionEnd, type Mission } from "./missions";
import { airworthiness, docFinding, pilotFindings, type Registry } from "./registry";

export type OpsState = "unassigned" | "upcoming" | "in-progress" | "overdue";

/** Where an active mission stands at `now`. Overdue: it should have landed but no flight is recorded. */
export function opsState(m: Mission, now: Date): OpsState {
  if (m.status === "requested") return "unassigned";
  if (now >= missionEnd(m)) return "overdue";
  return now >= new Date(m.start) ? "in-progress" : "upcoming";
}

export type Alert = { id: string; status: Exclude<Status, "pass">; title: string; detail: string; missionId?: string };

const HOUR = 3_600_000;

/**
 * Everything the duty officer should act on, worst first: overdue or unassigned missions,
 * crews that are no longer valid, grounded aircraft and documents about to lapse.
 */
export function alerts(reg: Registry, now: Date): Alert[] {
  const out: Alert[] = [];
  const active = reg.missions.filter((m) => m.status === "requested" || m.status === "scheduled");

  for (const m of active) {
    const state = opsState(m, now);
    const startsIn = (new Date(m.start).getTime() - now.getTime()) / HOUR;
    if (state === "overdue") out.push({ id: `over-${m.id}`, status: "fail", title: `${m.client}: no flight recorded`, detail: "The mission should have landed. Record it in the tech log or cancel it.", missionId: m.id });
    if (state === "unassigned" && startsIn < 24)
      out.push({ id: `crew-${m.id}`, status: startsIn < 2 ? "fail" : "warn", title: `${m.client}: no crew`, detail: startsIn < 0 ? "Start time has passed without a crew." : `Starts in ${startsIn.toFixed(0)} h without a pilot and aircraft.`, missionId: m.id });
    if (m.status === "scheduled" && state !== "overdue") {
      const p = reg.pilots.find((x) => x.id === m.pilotId);
      const a = reg.aircraft.find((x) => x.id === m.aircraftId);
      const problems = p && a ? crewProblems(reg, m, p, a) : ["Crew record removed"];
      if (problems.length) out.push({ id: `bad-${m.id}`, status: "fail", title: `${m.client}: crew can no longer fly it`, detail: problems.join("; "), missionId: m.id });
    }
  }

  for (const a of reg.aircraft) {
    const grounded = airworthiness(a, reg.defects).filter((i) => i.status === "fail");
    if (grounded.length) out.push({ id: `gnd-${a.id}`, status: "warn", title: `${a.name} unserviceable`, detail: grounded.map((i) => i.detail).join(" ") });
  }

  // Lapses in the coming week; further out the registry and documents pages show them.
  const week = new Date(now.getTime() + 7 * 24 * HOUR);
  for (const p of reg.pilots) {
    const today = pilotFindings(p, [], now)[0];
    if (today.status === "fail") out.push({ id: `rpc-${p.id}`, status: "fail", title: `${p.name}: no valid RPC`, detail: today.detail });
    else if (pilotFindings(p, [], week)[0].status === "fail") out.push({ id: `rpc-${p.id}`, status: "warn", title: `${p.name}: RPC expires within a week`, detail: `Valid until ${p.rpcUntil}.` });
  }
  for (const d of reg.docs.filter((x) => x.validUntil)) {
    if (docFinding(d, now).status === "fail") out.push({ id: `doc-${d.id}`, status: "fail", title: `${d.title} has expired`, detail: `${d.reference} was valid until ${d.validUntil}.` });
    else if (docFinding(d, week).status === "fail") out.push({ id: `doc-${d.id}`, status: "warn", title: `${d.title} expires within a week`, detail: `${d.reference} valid until ${d.validUntil}.` });
  }

  return out.sort((x, y) => (x.status === y.status ? 0 : x.status === "fail" ? -1 : 1));
}

/** Push a mission later (or earlier, with a negative delay). */
export const delay = (m: Mission, minutes: number): Mission => ({ ...m, start: new Date(new Date(m.start).getTime() + minutes * 60_000).toISOString() });
