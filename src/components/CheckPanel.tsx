"use client";

import { CATEGORIES, type Category, type CheckResult, type Status, type Verdict } from "@/lib/check";

export const VERDICT: Record<Verdict, { label: string; note: string; cls: string }> = {
  go: { label: "Go", note: "No permission needed for this flight.", cls: "bg-go/15 text-go ring-go/40" },
  permission: { label: "Needs permission", note: "Apply on DigitalSky before you fly.", cls: "bg-permit/15 text-permit ring-permit/40" },
  "no-fly": { label: "No fly", note: "This flight is not allowed as planned.", cls: "bg-nofly/15 text-nofly ring-nofly/40" },
};

const DOT: Record<Status, string> = { pass: "bg-go", warn: "bg-permit", fail: "bg-nofly" };

export function VerdictBadge({ verdict, small = false }: { verdict: Verdict; small?: boolean }) {
  const v = VERDICT[verdict];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full ring-1 ${v.cls} ${small ? "px-2 py-0.5 text-[11px]" : "px-3 py-1 text-xs"} font-semibold uppercase tracking-wider`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {v.label}
    </span>
  );
}

export function CheckList({ result }: { result: CheckResult }) {
  return (
    <ul className="divide-y divide-line rounded-xl bg-panel ring-1 ring-line">
      {result.items.map((i) => (
        <li key={i.id} className="flex gap-3 px-4 py-3">
          <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${DOT[i.status]}`} aria-hidden />
          <div className="min-w-0">
            <p className="text-sm font-medium">
              {i.label}
              <span className="sr-only">: {i.status}</span>
            </p>
            <p className="mt-0.5 text-[13px] leading-snug text-muted">{i.detail}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export type Settings = { altitudeFt: number; category: Category; uin: boolean; rpc: boolean; insurance: boolean };

export const DEFAULT_SETTINGS: Settings = { altitudeFt: 120, category: "micro", uin: true, rpc: true, insurance: true };

/** Altitude, drone category and paperwork: the inputs the check needs besides place and time. */
export function SettingsFields({ value, onChange }: { value: Settings; onChange: (s: Settings) => void }) {
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => onChange({ ...value, [k]: v });
  return (
    <div className="space-y-4">
      <label className="block">
        <span className="flex justify-between text-sm">
          <span>Altitude above ground</span>
          <span className="tabular font-mono text-sky">{value.altitudeFt} ft</span>
        </span>
        <input
          type="range"
          min={0}
          max={600}
          step={10}
          value={value.altitudeFt}
          onChange={(e) => set("altitudeFt", Number(e.target.value))}
          className="mt-2 w-full accent-sky"
        />
      </label>
      <label className="block">
        <span className="text-sm">Drone category</span>
        <select
          value={value.category}
          onChange={(e) => set("category", e.target.value as Category)}
          className="mt-1.5 h-10 w-full rounded-lg bg-raised px-3 text-sm ring-1 ring-line"
        >
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="grid grid-cols-3 gap-2 text-[13px]">
        <legend className="mb-1.5 text-sm">Paperwork</legend>
        {(
          [
            ["uin", "UIN"],
            ["rpc", "Pilot RPC"],
            ["insurance", "Insurance"],
          ] as const
        ).map(([k, label]) => (
          <label key={k} className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-2 ring-1 ${value[k] ? "bg-go/10 text-go ring-go/40" : "bg-raised text-muted ring-line"}`}>
            <input type="checkbox" checked={value[k]} onChange={(e) => set(k, e.target.checked)} className="sr-only" />
            {value[k] ? "✓" : "✕"} {label}
          </label>
        ))}
      </fieldset>
    </div>
  );
}
