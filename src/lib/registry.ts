import type { Category, CheckItem, Status } from "./check";

export type Pilot = {
  id: string;
  name: string;
  rpcNumber: string; // remote pilot certificate, empty if none
  rpcUntil: string; // YYYY-MM-DD
  categories: Category[]; // categories the RPC covers
};

export type Aircraft = {
  id: string;
  name: string;
  model: string;
  category: Category;
  uin: string; // DigitalSky registration, empty if none
  insuranceUntil: string; // YYYY-MM-DD, empty if none
  hours: number;
  nextServiceHours: number;
  batteryCycles: number;
  batteryCycleLimit: number;
};

/** One flight actually flown, as entered in the tech log after landing. */
export type Sortie = {
  id: string;
  aircraftId: string;
  pilotId: string;
  takeoff: string; // ISO
  landing: string; // ISO
  batteries: number; // battery cycles used
  notes: string;
};

export type Defect = {
  id: string;
  aircraftId: string;
  reported: string; // ISO
  text: string;
  grounding: boolean; // aircraft may not fly until closed
  closed?: string; // ISO
  action?: string; // what was done to close it
};

export type Registry = { pilots: Pilot[]; aircraft: Aircraft[]; sorties: Sortie[]; defects: Defect[] };

export type Finding = { status: Status; detail: string };

const SOON_DAYS = 30;
const DAY = 86_400_000;

/** Days from `on` until the end of the given date; negative once it has passed. */
const daysLeft = (until: string, on: Date) => Math.floor((new Date(`${until}T23:59:59+05:30`).getTime() - on.getTime()) / DAY);

function expiry(what: string, until: string, on: Date): Finding {
  if (!until) return { status: "fail", detail: `No ${what} on record.` };
  const d = daysLeft(until, on);
  if (d < 0) return { status: "fail", detail: `${what} expired ${until}.` };
  if (d < SOON_DAYS) return { status: "warn", detail: `${what} expires ${until}, in ${d} days.` };
  return { status: "pass", detail: `${what} valid until ${until}.` };
}

export function pilotFindings(p: Pilot, on: Date): Finding[] {
  if (!p.rpcNumber) return [{ status: "fail", detail: "No remote pilot certificate (RPC)." }];
  return [expiry(`RPC ${p.rpcNumber}`, p.rpcUntil, on)];
}

export function aircraftFindings(a: Aircraft, defects: Defect[], on: Date): Finding[] {
  const out: Finding[] = [];
  if (!a.uin) out.push(a.category === "nano" ? { status: "pass", detail: "Nano: UIN not needed for non-commercial use." } : { status: "fail", detail: "Not registered: no UIN." });
  out.push(expiry("Insurance", a.insuranceUntil, on));
  return [...out, ...airworthiness(a, defects)];
}

/** Service hours, battery life and open defects: can this aircraft fly, regardless of paperwork? */
export function airworthiness(a: Aircraft, defects: Defect[]): CheckItem[] {
  const toService = a.nextServiceHours - a.hours;
  const cyclesLeft = a.batteryCycleLimit - a.batteryCycles;
  const service = { id: "svc", label: `Maintenance · ${a.name}` };
  const battery = { id: "bat", label: `Battery · ${a.name}` };
  const open = defects.filter((d) => d.aircraftId === a.id && !d.closed);
  const grounding = open.filter((d) => d.grounding);
  const defect = { id: "def", label: `Defects · ${a.name}` };
  return [
    grounding.length
      ? { ...defect, status: "fail", detail: `Grounded: ${grounding.map((d) => d.text).join("; ")}` }
      : open.length
        ? { ...defect, status: "warn", detail: `Open: ${open.map((d) => d.text).join("; ")}` }
        : { ...defect, status: "pass", detail: "No open defects." },
    toService <= 0
      ? { ...service, status: "fail", detail: `Service overdue by ${(-toService).toFixed(1)} h.` }
      : toService < 5
        ? { ...service, status: "warn", detail: `Service due in ${toService.toFixed(1)} h.` }
        : { ...service, status: "pass", detail: `Next service in ${toService.toFixed(1)} h.` },
    cyclesLeft <= 0
      ? { ...battery, status: "fail", detail: `Battery past its ${a.batteryCycleLimit}-cycle limit.` }
      : cyclesLeft < 0.1 * a.batteryCycleLimit
        ? { ...battery, status: "warn", detail: `Battery has ${cyclesLeft} cycles left.` }
        : { ...battery, status: "pass", detail: `Battery ${a.batteryCycles}/${a.batteryCycleLimit} cycles.` },
  ];
}

/** The worst status among findings: fail beats warn beats pass. */
export const worst = (fs: Finding[]): Status => (fs.some((f) => f.status === "fail") ? "fail" : fs.some((f) => f.status === "warn") ? "warn" : "pass");

/** What the pre-flight check needs from the records, for a flight on the given date. */
export function paperwork(p: Pilot, a: Aircraft, on: Date) {
  return {
    category: a.category,
    uin: Boolean(a.uin),
    rpc: Boolean(p.rpcNumber) && daysLeft(p.rpcUntil, on) >= 0 && p.categories.includes(a.category),
    insurance: Boolean(a.insuranceUntil) && daysLeft(a.insuranceUntil, on) >= 0,
  };
}

/** Flight time of a sortie in hours. */
export const sortieHours = (s: Sortie) => (new Date(s.landing).getTime() - new Date(s.takeoff).getTime()) / 3_600_000;

/** Enter a flown sortie: it goes in the log and adds its hours and battery cycles to the aircraft. */
export function recordSortie(r: Registry, s: Sortie): Registry {
  const h = sortieHours(s);
  return {
    ...r,
    sorties: [s, ...r.sorties],
    aircraft: r.aircraft.map((a) =>
      a.id === s.aircraftId ? { ...a, hours: Math.round((a.hours + h) * 10) / 10, batteryCycles: a.batteryCycles + s.batteries } : a,
    ),
  };
}

const STORE = "nav-registry";

export function loadRegistry(): Registry {
  const raw = localStorage.getItem(STORE);
  if (!raw) return SAMPLE;
  // Registries saved before the tech log existed have no sorties or defects.
  return { sorties: [], defects: [], ...JSON.parse(raw) };
}

export function saveRegistry(r: Registry) {
  localStorage.setItem(STORE, JSON.stringify(r));
}

const SAMPLE: Registry = {
  sorties: [],
  defects: [{ id: "d1", aircraftId: "a2", reported: "2026-12-05T09:30:00+05:30", text: "Left spray nozzle drips after shut-off", grounding: false }],
  pilots: [
    { id: "p1", name: "K. Lakshmi", rpcNumber: "RPC-AP-0412", rpcUntil: "2034-03-31", categories: ["nano", "micro", "small"] },
    { id: "p2", name: "S. Ravi Teja", rpcNumber: "RPC-AP-0977", rpcUntil: "2027-01-02", categories: ["nano", "micro"] },
  ],
  aircraft: [
    { id: "a1", name: "Survey 1", model: "Quad mapping drone", category: "micro", uin: "UA00AP1042", insuranceUntil: "2027-09-30", hours: 112.5, nextServiceHours: 150, batteryCycles: 180, batteryCycleLimit: 300 },
    { id: "a2", name: "Sprayer 2", model: "10 L agri sprayer", category: "small", uin: "UA00AP2210", insuranceUntil: "2026-12-20", hours: 248, nextServiceHours: 250, batteryCycles: 290, batteryCycleLimit: 300 },
    { id: "a3", name: "Trainer", model: "Mini quad", category: "nano", uin: "", insuranceUntil: "2027-06-30", hours: 31, nextServiceHours: 100, batteryCycles: 60, batteryCycleLimit: 300 },
  ],
};
