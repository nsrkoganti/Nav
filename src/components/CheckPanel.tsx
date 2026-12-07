"use client";

import { CATEGORIES, type Category, type CheckResult, type Status, type Verdict } from "@/lib/check";

export const VERDICT: Record<Verdict, { label: string; note: string; text: string; bg: string }> = {
  go: { label: "Go", note: "No permission needed for this flight.", text: "text-go", bg: "bg-go" },
  permission: { label: "Permission", note: "Apply on DigitalSky before you fly.", text: "text-permit", bg: "bg-permit" },
  "no-fly": { label: "No fly", note: "This flight is not allowed as planned.", text: "text-nofly", bg: "bg-nofly" },
};

export const STATUS: Record<Status, { code: string; cls: string }> = {
  pass: { code: "PASS", cls: "text-go" },
  warn: { code: "CHECK", cls: "text-permit" },
  fail: { code: "FAIL", cls: "text-nofly" },
};

/** A small status mark: a coloured square and the word, in mono. */
export function VerdictBadge({ verdict }: { verdict: Verdict }) {
  const v = VERDICT[verdict];
  return (
    <span className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase ${v.text}`}>
      <span className={`h-2 w-2 ${v.bg}`} />
      {v.label}
    </span>
  );
}

/** The verdict as a large typographic readout. */
export function VerdictBlock({ verdict, coords }: { verdict: Verdict | null; coords: string }) {
  const v = verdict ? VERDICT[verdict] : null;
  return (
    <div className="border border-hair bg-paper">
      <div className={`h-1 ${v ? v.bg : "bg-hair"}`} />
      <div className="p-5">
        <p className="flex justify-between font-mono text-[10.5px] text-muted">
          <span>VERDICT</span>
          <span className="tabular">{coords}</span>
        </p>
        <p className={`wide mt-3 text-[2.6rem] font-semibold uppercase leading-none ${v ? v.text : "text-muted"}`}>{v ? v.label : "Checking"}</p>
        {v && <p className="mt-3 text-[14px] text-graphite">{v.note}</p>}
      </div>
    </div>
  );
}

export function CheckList({ result }: { result: CheckResult }) {
  return (
    <ul className="border-y border-hair">
      {result.items.map((i) => (
        <li key={i.id} className="grid grid-cols-[1fr_auto] gap-x-4 border-b border-hair py-3 last:border-b-0">
          <p className="text-[14px] font-medium">{i.label}</p>
          <p className={`font-mono text-[10.5px] font-medium ${STATUS[i.status].cls}`}>{STATUS[i.status].code}</p>
          <p className="col-span-2 mt-0.5 text-[13px] leading-snug text-muted">{i.detail}</p>
        </li>
      ))}
    </ul>
  );
}

export type Settings = { altitudeFt: number; category: Category; uin: boolean; rpc: boolean; insurance: boolean };

export const DEFAULT_SETTINGS: Settings = { altitudeFt: 120, category: "micro", uin: true, rpc: true, insurance: true };

/**
 * Altitude, drone category and paperwork: the inputs the check needs besides place and time.
 * With `altitudeOnly`, category and paperwork come from the registry instead.
 */
export function SettingsFields({ value, onChange, altitudeOnly = false }: { value: Settings; onChange: (s: Settings) => void; altitudeOnly?: boolean }) {
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => onChange({ ...value, [k]: v });
  return (
    <div className="space-y-5">
      <label className="block">
        <span className="flex items-baseline justify-between">
          <span className="font-mono text-[10.5px] text-muted">ALTITUDE AGL</span>
          <span className="tabular font-mono text-[15px] font-medium">{value.altitudeFt} ft</span>
        </span>
        <input
          type="range"
          min={0}
          max={600}
          step={10}
          value={value.altitudeFt}
          onChange={(e) => set("altitudeFt", Number(e.target.value))}
          className="mt-2 w-full accent-ink"
        />
        <span className="tabular mt-1 flex justify-between font-mono text-[10px] text-muted">
          <span>0</span>
          <span>200</span>
          <span>400</span>
          <span>600</span>
        </span>
      </label>
      {!altitudeOnly && (
        <>
          <label className="block">
            <span className="font-mono text-[10.5px] text-muted">DRONE CATEGORY</span>
            <select
              value={value.category}
              onChange={(e) => set("category", e.target.value as Category)}
              className="mt-1.5 h-10 w-full border border-hair bg-paper px-3 text-[14px]"
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <fieldset>
            <legend className="font-mono text-[10.5px] text-muted">PAPERWORK</legend>
            <div className="mt-1.5 grid grid-cols-3 border border-hair">
              {(
                [
                  ["uin", "UIN"],
                  ["rpc", "Pilot RPC"],
                  ["insurance", "Insurance"],
                ] as const
              ).map(([k, label], i) => (
                <label
                  key={k}
                  className={`flex cursor-pointer items-center justify-center gap-1.5 py-2.5 text-[13px] transition-colors ${i ? "border-l border-hair" : ""} ${value[k] ? "bg-ink text-paper" : "bg-paper text-muted hover:text-ink"}`}
                >
                  <input type="checkbox" checked={value[k]} onChange={(e) => set(k, e.target.checked)} className="sr-only" />
                  <span aria-hidden className={`h-1.5 w-1.5 ${value[k] ? "bg-signal" : "border border-muted"}`} />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
        </>
      )}
    </div>
  );
}
