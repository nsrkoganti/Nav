// Run: npx tsx scripts/selftest.ts — checks the pre-flight verdicts on known spots.
import assert from "node:assert/strict";
import { checkFlight, type Flight } from "../src/lib/check";
import { sampleNotams } from "../src/lib/airspace";
import { crewOptions, crewProblems, missionCheck, type Mission } from "../src/lib/missions";
import { alerts, delay, opsState } from "../src/lib/ops";
import { airworthiness, EMPTY_REGISTRY, paperwork, pilotFindings, type Aircraft, type Defect, type Doc, type Pilot, recordSortie, requiredReading, unread, type Registry } from "../src/lib/registry";

const now = new Date();
const base: Omit<Flight, "at"> = { altitudeFt: 120, start: now, end: new Date(now.getTime() + 3600_000), category: "micro", uin: true, rpc: true, insurance: true };
const calm = { windMs: 3, gustMs: 5, rainMm: 0, isDay: true, source: "open-meteo" as const };
const notams = sampleNotams(now);
const verdict = (at: [number, number], extra: Partial<Flight> = {}) => checkFlight({ ...base, at, ...extra }, notams, calm).verdict;

assert.equal(verdict([79.0, 15.0]), "go", "open countryside, 120 ft");
assert.equal(verdict([79.0, 15.0], { altitudeFt: 500 }), "permission", "above 400 ft");
assert.equal(verdict([80.79, 16.53]), "permission", "next to Vijayawada airport");
assert.equal(verdict([80.2304, 13.7199]), "no-fly", "inside the Sriharikota red zone");
assert.equal(verdict([79.4192, 13.6288]), "no-fly", "inside the active VIP NOTAM");
assert.equal(verdict([79.0, 15.0], { uin: false }), "no-fly", "unregistered micro drone");
assert.equal(verdict([79.0, 15.0], { uin: false, rpc: false, category: "nano" }), "go", "nano drone without UIN/RPC");
// National coverage
assert.equal(verdict([77.1, 28.556]), "permission", "next to Delhi IGI airport");
assert.equal(verdict([72.8678, 19.0896]), "permission", "next to Mumbai airport");
assert.equal(verdict([77.2066, 28.6143]), "no-fly", "Central Vista red zone");
assert.equal(verdict([72.0, 27.0]), "go", "open desert in Rajasthan");
// 8–12 km from Vijayawada (16.5304, 80.7968) plus the 2 km perimeter: about 11 km east
assert.equal(verdict([80.9, 16.5304], { altitudeFt: 150 }), "go", "8–12 km band at 150 ft");
assert.equal(verdict([80.9, 16.5304], { altitudeFt: 300 }), "permission", "8–12 km band above 200 ft");

// Registry: records feed the check
const on = new Date("2026-12-07T10:00:00+05:30");
const pilot: Pilot = { id: "p", name: "P", rpcNumber: "RPC-1", rpcUntil: "2027-06-30", categories: ["micro"] };
const craft: Aircraft = { id: "a", name: "A", model: "", category: "micro", uin: "UA1", insuranceUntil: "2027-06-30", hours: 10, nextServiceHours: 50, batteryCycles: 10, batteryCycleLimit: 300 };
const fromRecords = (p: Pilot, a: Aircraft, defects: Defect[] = []) => checkFlight({ ...base, at: [79.0, 15.0], ...paperwork(p, a, on) }, notams, calm, airworthiness(a, defects)).verdict;
assert.equal(fromRecords(pilot, craft), "go", "valid pilot and aircraft");
assert.equal(fromRecords({ ...pilot, rpcUntil: "2026-12-06" }, craft), "no-fly", "expired RPC");
assert.equal(fromRecords(pilot, { ...craft, category: "small" }), "no-fly", "RPC does not cover the category");
assert.equal(fromRecords(pilot, { ...craft, hours: 50 }), "no-fly", "service overdue");
assert.equal(fromRecords(pilot, { ...craft, batteryCycles: 295 }), "go", "battery near limit only warns");
assert.equal(paperwork(pilot, { ...craft, insuranceUntil: "2026-12-07" }, on).insurance, true, "insurance valid through its last day");
assert.equal(pilotFindings({ ...pilot, rpcUntil: "2026-12-20" }, [], on)[0].status, "warn", "RPC expiring within 30 days");

// Tech log: sorties add hours and cycles; defects ground or warn
const reg: Registry = { ...EMPTY_REGISTRY, pilots: [pilot], aircraft: [craft] };
const flown = recordSortie(reg, { id: "s", aircraftId: "a", pilotId: "p", takeoff: "2026-12-07T09:00:00Z", landing: "2026-12-07T09:45:00Z", batteries: 2, notes: "" });
assert.equal(flown.aircraft[0].hours, 10.8, "45 min adds 0.75 h, rounded to 0.1");
assert.equal(flown.aircraft[0].batteryCycles, 12, "two batteries used");
assert.equal(flown.sorties.length, 1, "sortie logged");
const defect = (grounding: boolean, closed?: string): Defect => ({ id: "d", aircraftId: "a", reported: "2026-12-07T10:00:00Z", text: "Prop chipped", grounding, closed });
assert.equal(fromRecords(pilot, craft, [defect(true)]), "no-fly", "open grounding defect");
assert.equal(fromRecords(pilot, craft, [defect(false)]), "go", "open minor defect only warns");
assert.equal(fromRecords(pilot, craft, [defect(true, "2026-12-07T12:00:00Z")]), "go", "closed defect no longer grounds");
assert.equal(fromRecords(pilot, craft, [{ ...defect(true), aircraftId: "other" }]), "go", "defect on another aircraft");

// Documents: a new version needs a fresh acknowledgement
const manual: Doc = { id: "m", title: "Ops manual", kind: "manual", reference: "", version: "3", validUntil: "", mustRead: true, acks: [{ pilotId: "p", version: "3", at: "" }] };
assert.equal(unread(pilot, [manual]).length, 0, "current version acknowledged");
assert.equal(unread(pilot, [{ ...manual, version: "4" }]).length, 1, "new version not yet acknowledged");
assert.equal(unread(pilot, [{ ...manual, version: "4", mustRead: false }]).length, 0, "optional document");
const withReading = checkFlight({ ...base, at: [79.0, 15.0], ...paperwork(pilot, craft, on) }, notams, calm, [requiredReading(pilot, [{ ...manual, version: "4" }])]);
assert.equal(withReading.verdict, "go", "unread manual warns but does not block");
assert.equal(withReading.items.find((i) => i.id === "read")?.status, "warn", "unread manual shows as a warning");

// Missions: eligibility, clashes, and the tech log closing a mission
const mission: Mission = { id: "m", client: "C", kind: "survey", lat: 15.0, lng: 79.0, start: "2026-12-08T04:00:00Z", minutes: 60, altitudeFt: 120, notes: "", status: "requested" };
const big: Aircraft = { ...craft, id: "b", name: "B", category: "small" };
const fleet: Registry = { ...EMPTY_REGISTRY, pilots: [pilot], aircraft: [craft, big], missions: [mission] };
assert.deepEqual(crewProblems(fleet, mission, pilot, craft), [], "eligible pair");
assert.match(crewProblems(fleet, mission, pilot, big)[0], /does not cover small/, "RPC category mismatch");
assert.equal(crewOptions(fleet, mission)[0].aircraft.id, "a", "eligible pair listed first");
const busy: Mission = { ...mission, id: "other", client: "Other", start: "2026-12-08T04:30:00Z", status: "scheduled", pilotId: "p", aircraftId: "b" };
const booked = { ...fleet, missions: [mission, busy] };
assert.match(crewProblems(booked, mission, pilot, craft).join(), /P is flying for Other/, "pilot busy at the same time");
assert.deepEqual(crewProblems({ ...booked, missions: [mission, { ...busy, start: "2026-12-08T05:00:00Z" }] }, mission, pilot, craft), [], "back-to-back missions do not clash");
assert.deepEqual(crewProblems({ ...booked, missions: [mission, { ...busy, status: "cancelled" }] }, mission, pilot, craft), [], "cancelled missions do not clash");
assert.equal(missionCheck({ ...fleet, missions: [] }, { ...mission, pilotId: "p", aircraftId: "a" }).verdict, "go", "mission check with crew");
assert.equal(missionCheck(fleet, { ...mission, lat: 13.7199, lng: 80.2304 }).verdict, "no-fly", "mission inside a red zone");
const done = recordSortie({ ...fleet, missions: [{ ...mission, status: "scheduled" }] }, { id: "s2", aircraftId: "a", pilotId: "p", takeoff: "2026-12-08T04:00:00Z", landing: "2026-12-08T04:50:00Z", batteries: 1, notes: "", missionId: "m" });
assert.equal(done.missions[0].status, "flown", "tech log entry closes the mission");

// Operations: states, alerts and delays
const sched: Mission = { ...mission, status: "scheduled", pilotId: "p", aircraftId: "a" }; // 04:00–05:00 UTC
const at = (iso: string) => new Date(iso);
assert.equal(opsState(sched, at("2026-12-08T03:00:00Z")), "upcoming");
assert.equal(opsState(sched, at("2026-12-08T04:30:00Z")), "in-progress");
assert.equal(opsState(sched, at("2026-12-08T05:00:00Z")), "overdue", "ended without a recorded flight");
assert.equal(opsState(mission, at("2026-12-08T03:00:00Z")), "unassigned");
const ops = (missions: Mission[], now: string, extra: Partial<Registry> = {}) => alerts({ ...EMPTY_REGISTRY, pilots: [pilot], aircraft: [craft], missions, ...extra }, at(now));
assert.equal(ops([sched], "2026-12-08T03:00:00Z").length, 0, "healthy schedule raises nothing");
assert.equal(ops([sched], "2026-12-08T06:00:00Z")[0].title, "C: no flight recorded");
assert.equal(ops([mission], "2026-12-08T03:00:00Z")[0].status, "fail", "unassigned, starting within 2 h");
assert.equal(ops([mission], "2026-12-07T10:00:00Z")[0].status, "warn", "unassigned, starting within 24 h");
assert.equal(ops([mission], "2026-12-05T10:00:00Z").length, 0, "unassigned but days away");
assert.equal(ops([{ ...sched, status: "flown" }], "2026-12-08T06:00:00Z").length, 0, "flown missions are done");
const grounded = ops([sched], "2026-12-08T03:00:00Z", { defects: [defect(true)] });
assert.deepEqual(grounded.map((a) => a.status), ["fail", "warn"], "grounding defect: crew alert first, then aircraft");
assert.equal(ops([], "2027-06-25T10:00:00Z")[0].title, "P: RPC expires within a week");
assert.equal(ops([], "2027-07-01T10:00:00Z")[0].title, "P: no valid RPC");
assert.equal(delay(sched, 90).start, "2026-12-08T05:30:00.000Z");
console.log("selftest: all pre-flight verdicts as expected");
