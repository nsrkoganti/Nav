// Run: npx tsx scripts/selftest.ts — checks the pre-flight verdicts on known spots.
import assert from "node:assert/strict";
import { checkFlight, type Flight } from "../src/lib/check";
import { sampleNotams } from "../src/lib/airspace";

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
// 8–12 km from Vijayawada (16.5304, 80.7968) plus the 2 km perimeter: about 11 km east
assert.equal(verdict([80.9, 16.5304], { altitudeFt: 150 }), "go", "8–12 km band at 150 ft");
assert.equal(verdict([80.9, 16.5304], { altitudeFt: 300 }), "permission", "8–12 km band above 200 ft");
console.log("selftest: all pre-flight verdicts as expected");
