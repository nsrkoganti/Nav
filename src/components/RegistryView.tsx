"use client";

import { useState, type FormEvent } from "react";
import { STATUS } from "@/components/CheckPanel";
import { CATEGORIES, type Category } from "@/lib/check";
import { aircraftFindings, loadRegistry, pilotFindings, saveRegistry, worst, type Aircraft, type Finding, type Pilot, type Registry } from "@/lib/registry";

/** Replace the item with the same id, or add it at the end. */
export const upsert = <T extends { id: string }>(list: T[], item: T) => (list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item]);

export const input = "mt-1.5 h-10 w-full border border-hair bg-paper px-3 font-sans text-[14px] text-ink";
export const label = "block font-mono text-[10.5px] text-muted";

export function Findings({ findings }: { findings: Finding[] }) {
  const s = STATUS[worst(findings)];
  return (
    <div>
      <p className={`font-mono text-[10.5px] font-medium ${s.cls}`}>{s.code}</p>
      <ul className="mt-0.5 space-y-0.5 text-[12.5px] leading-snug text-muted">
        {findings.filter((f) => f.status !== "pass").map((f) => (
          <li key={f.detail}>{f.detail}</li>
        ))}
      </ul>
    </div>
  );
}

/** Read a submitted form: text fields trimmed, plus the raw FormData for multi-value fields. */
export const read = (e: FormEvent<HTMLFormElement>) => {
  const d = new FormData(e.currentTarget);
  return { d, f: (k: string) => String(d.get(k) ?? "").trim() };
};

export function RegistryView() {
  const [reg, setReg] = useState<Registry>(loadRegistry);
  const [editPilot, setEditPilot] = useState<Pilot | null>(null);
  const [editAircraft, setEditAircraft] = useState<Aircraft | null>(null);
  const today = new Date();

  const save = (next: Registry) => {
    setReg(next);
    saveRegistry(next);
  };

  const submitPilot = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const { d, f } = read(e);
    const p: Pilot = {
      id: editPilot?.id ?? crypto.randomUUID(),
      name: f("name"),
      rpcNumber: f("rpcNumber"),
      rpcUntil: f("rpcUntil"),
      categories: d.getAll("categories") as Category[],
    };
    save({ ...reg, pilots: upsert(reg.pilots, p) });
    setEditPilot(null);
    e.currentTarget.reset();
  };

  const submitAircraft = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const { f } = read(e);
    const a: Aircraft = {
      id: editAircraft?.id ?? crypto.randomUUID(),
      name: f("name"),
      model: f("model"),
      category: f("category") as Category,
      uin: f("uin"),
      insuranceUntil: f("insuranceUntil"),
      hours: Number(f("hours")),
      nextServiceHours: Number(f("nextServiceHours")),
      batteryCycles: Number(f("batteryCycles")),
      batteryCycleLimit: Number(f("batteryCycleLimit")),
    };
    save({ ...reg, aircraft: upsert(reg.aircraft, a) });
    setEditAircraft(null);
    e.currentTarget.reset();
  };

  const th = "py-2.5 pr-4 font-normal";
  const actions = (onEdit: () => void, onRemove: () => void) => (
    <td className="whitespace-nowrap py-3 text-right text-[13px]">
      <button type="button" onClick={onEdit} className="border-b border-ink pb-0.5 hover:border-signal hover:text-signal">
        Edit
      </button>
      <button type="button" onClick={onRemove} className="ml-4 text-muted hover:text-nofly">
        Remove
      </button>
    </td>
  );

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6">
      <header className="grid gap-6 border-b border-hair pb-10 pt-12 lg:grid-cols-12">
        <p className="font-mono text-[10.5px] text-muted lg:col-span-3">05 / REGISTRY</p>
        <div className="lg:col-span-9">
          <h1 className="wide text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[0.95]">Pilots and aircraft.</h1>
          <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-graphite">
            Certificates, registrations, insurance, service hours and battery cycles, kept once and used by every flight check. Expiries within 30 days are flagged.
          </p>
        </div>
      </header>

      {/* Pilots */}
      <section className="grid gap-10 border-b border-hair py-10 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <h2 className="font-mono text-[10.5px] text-muted">
            PILOTS · <span className="text-ink">{String(reg.pilots.length).padStart(3, "0")}</span>
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[14px]">
              <thead className="border-y border-hair font-mono text-[10.5px] text-muted">
                <tr>
                  <th className={th}>NAME</th>
                  <th className={th}>RPC</th>
                  <th className={th}>CATEGORIES</th>
                  <th className={th}>STATUS</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {reg.pilots.map((p) => (
                  <tr key={p.id} className="border-b border-hair align-top">
                    <td className="py-3 pr-4 font-medium">{p.name}</td>
                    <td className="tabular py-3 pr-4 font-mono text-[12px] text-graphite">
                      {p.rpcNumber || "—"}
                      {p.rpcUntil && <span className="block text-muted">TO {p.rpcUntil}</span>}
                    </td>
                    <td className="py-3 pr-4 font-mono text-[12px] uppercase text-graphite">{p.categories.join(" · ") || "—"}</td>
                    <td className="py-3 pr-4">
                      <Findings findings={pilotFindings(p, reg.docs, today)} />
                    </td>
                    {actions(
                      () => setEditPilot(p),
                      () => save({ ...reg, pilots: reg.pilots.filter((x) => x.id !== p.id) }),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <form key={editPilot?.id ?? "new-pilot"} onSubmit={submitPilot} className="space-y-4 lg:col-span-4">
          <h2 className="font-mono text-[10.5px] text-muted">{editPilot ? "EDIT PILOT" : "ADD PILOT"}</h2>
          <label className={label}>
            NAME
            <input name="name" required defaultValue={editPilot?.name} className={input} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className={label}>
              RPC NUMBER
              <input name="rpcNumber" defaultValue={editPilot?.rpcNumber} className={input} />
            </label>
            <label className={label}>
              VALID UNTIL
              <input name="rpcUntil" type="date" defaultValue={editPilot?.rpcUntil} className={`${input} tabular`} />
            </label>
          </div>
          <fieldset>
            <legend className={label}>CATEGORIES COVERED</legend>
            <div className="mt-1.5 grid grid-cols-4 border border-hair">
              {CATEGORIES.map((c, i) => (
                <label key={c.id} className={`flex cursor-pointer items-center justify-center gap-1.5 py-2.5 text-[13px] capitalize has-checked:bg-ink has-checked:text-paper ${i ? "border-l border-hair" : ""}`}>
                  <input type="checkbox" name="categories" value={c.id} defaultChecked={editPilot?.categories.includes(c.id)} className="sr-only" />
                  {c.id}
                </label>
              ))}
            </div>
          </fieldset>
          <Buttons editing={Boolean(editPilot)} onCancel={() => setEditPilot(null)} />
        </form>
      </section>

      {/* Aircraft */}
      <section className="grid gap-10 py-10 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <h2 className="font-mono text-[10.5px] text-muted">
            AIRCRAFT · <span className="text-ink">{String(reg.aircraft.length).padStart(3, "0")}</span>
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[14px]">
              <thead className="border-y border-hair font-mono text-[10.5px] text-muted">
                <tr>
                  <th className={th}>AIRCRAFT</th>
                  <th className={th}>UIN</th>
                  <th className={th}>HOURS</th>
                  <th className={th}>BATTERY</th>
                  <th className={th}>STATUS</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {reg.aircraft.map((a) => (
                  <tr key={a.id} className="border-b border-hair align-top">
                    <td className="py-3 pr-4">
                      <span className="font-medium">{a.name}</span>
                      <span className="block text-[12.5px] text-muted">
                        {a.model} · <span className="capitalize">{a.category}</span>
                      </span>
                    </td>
                    <td className="tabular py-3 pr-4 font-mono text-[12px] text-graphite">{a.uin || "—"}</td>
                    <td className="tabular py-3 pr-4 font-mono text-[12px] text-graphite">
                      {a.hours.toFixed(1)}
                      <span className="block text-muted">SVC {a.nextServiceHours}</span>
                    </td>
                    <td className="tabular py-3 pr-4 font-mono text-[12px] text-graphite">
                      {a.batteryCycles}/{a.batteryCycleLimit}
                    </td>
                    <td className="py-3 pr-4">
                      <Findings findings={aircraftFindings(a, reg.defects, today)} />
                    </td>
                    {actions(
                      () => setEditAircraft(a),
                      () => save({ ...reg, aircraft: reg.aircraft.filter((x) => x.id !== a.id) }),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <form key={editAircraft?.id ?? "new-aircraft"} onSubmit={submitAircraft} className="space-y-4 lg:col-span-4">
          <h2 className="font-mono text-[10.5px] text-muted">{editAircraft ? "EDIT AIRCRAFT" : "ADD AIRCRAFT"}</h2>
          <div className="grid grid-cols-2 gap-3">
            <label className={label}>
              NAME
              <input name="name" required defaultValue={editAircraft?.name} className={input} />
            </label>
            <label className={label}>
              MODEL
              <input name="model" defaultValue={editAircraft?.model} className={input} />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className={label}>
              CATEGORY
              <select name="category" defaultValue={editAircraft?.category ?? "micro"} className={input}>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label className={label}>
              UIN
              <input name="uin" defaultValue={editAircraft?.uin} className={input} />
            </label>
          </div>
          <label className={label}>
            INSURANCE VALID UNTIL
            <input name="insuranceUntil" type="date" defaultValue={editAircraft?.insuranceUntil} className={`${input} tabular`} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className={label}>
              FLIGHT HOURS
              <input name="hours" type="number" min={0} step="0.1" required defaultValue={editAircraft?.hours ?? 0} className={`${input} tabular`} />
            </label>
            <label className={label}>
              NEXT SERVICE AT H
              <input name="nextServiceHours" type="number" min={0} step="0.1" required defaultValue={editAircraft?.nextServiceHours ?? 50} className={`${input} tabular`} />
            </label>
            <label className={label}>
              BATTERY CYCLES
              <input name="batteryCycles" type="number" min={0} required defaultValue={editAircraft?.batteryCycles ?? 0} className={`${input} tabular`} />
            </label>
            <label className={label}>
              CYCLE LIMIT
              <input name="batteryCycleLimit" type="number" min={1} required defaultValue={editAircraft?.batteryCycleLimit ?? 300} className={`${input} tabular`} />
            </label>
          </div>
          <Buttons editing={Boolean(editAircraft)} onCancel={() => setEditAircraft(null)} />
        </form>
      </section>
    </div>
  );
}

export function Buttons({ editing, onCancel }: { editing: boolean; onCancel: () => void }) {
  return (
    <div className="flex items-center gap-5">
      <button type="submit" className="inline-flex h-11 flex-1 items-center justify-center bg-ink text-[14px] font-medium text-paper transition-colors hover:bg-signal">
        {editing ? "Save changes" : "Add"}
      </button>
      {editing && (
        <button type="button" onClick={onCancel} className="text-[13px] text-muted hover:text-ink">
          Cancel
        </button>
      )}
    </div>
  );
}
