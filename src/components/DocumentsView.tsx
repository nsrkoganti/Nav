"use client";

import { useState, type FormEvent } from "react";
import { Buttons, Findings, input, label, read, upsert } from "@/components/RegistryView";
import { DOC_KINDS, docFinding, loadRegistry, saveRegistry, unread, type Doc, type DocKind, type Registry } from "@/lib/registry";

export function DocumentsView() {
  const [reg, setReg] = useState<Registry>(loadRegistry);
  const [edit, setEdit] = useState<Doc | null>(null);
  const [pilotId, setPilotId] = useState(reg.pilots[0]?.id ?? "");
  const today = new Date();
  const pilot = reg.pilots.find((p) => p.id === pilotId);
  const toRead = pilot ? unread(pilot, reg.docs) : [];

  const save = (next: Registry) => {
    setReg(next);
    saveRegistry(next);
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const { d, f } = read(e);
    const doc: Doc = {
      id: edit?.id ?? crypto.randomUUID(),
      title: f("title"),
      kind: f("kind") as DocKind,
      reference: f("reference"),
      version: f("version"),
      validUntil: f("validUntil"),
      mustRead: d.get("mustRead") === "on",
      // Acknowledgements are kept per version, so raising the version asks everyone to read it again.
      acks: edit?.acks ?? [],
    };
    save({ ...reg, docs: upsert(reg.docs, doc) });
    setEdit(null);
    e.currentTarget.reset();
  };

  const acknowledge = (doc: Doc) => {
    if (!pilot) return;
    const ack = { pilotId: pilot.id, version: doc.version, at: new Date().toISOString() };
    save({ ...reg, docs: reg.docs.map((d) => (d.id === doc.id ? { ...d, acks: [...d.acks, ack] } : d)) });
  };

  const readBy = (doc: Doc) => reg.pilots.filter((p) => doc.acks.some((a) => a.pilotId === p.id && a.version === doc.version)).length;
  const th = "py-2.5 pr-4 font-normal";

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6">
      <header className="grid gap-6 border-b border-hair pb-10 pt-12 lg:grid-cols-12">
        <p className="font-mono text-[10.5px] text-muted lg:col-span-3">07 / DOCUMENTS</p>
        <div className="lg:col-span-9">
          <h1 className="wide text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[0.95]">Manuals, permissions, policies.</h1>
          <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-graphite">
            One register of the documents an operator is inspected on, with versions and expiry. Pilots acknowledge required reading; a new version asks them again, and the pre-flight check flags anyone behind.
          </p>
        </div>
      </header>

      <section className="grid gap-10 border-b border-hair py-10 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <h2 className="font-mono text-[10.5px] text-muted">
            REGISTER · <span className="text-ink">{String(reg.docs.length).padStart(3, "0")}</span>
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[14px]">
              <thead className="border-y border-hair font-mono text-[10.5px] text-muted">
                <tr>
                  <th className={th}>DOCUMENT</th>
                  <th className={th}>REFERENCE</th>
                  <th className={th}>VER</th>
                  <th className={th}>READ BY</th>
                  <th className={th}>VALIDITY</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {reg.docs.map((doc) => (
                  <tr key={doc.id} className="border-b border-hair align-top">
                    <td className="py-3 pr-4">
                      <span className="font-medium">{doc.title}</span>
                      <span className="block text-[12.5px] text-muted">{DOC_KINDS.find((k) => k.id === doc.kind)?.label}</span>
                    </td>
                    <td className="tabular py-3 pr-4 font-mono text-[12px] text-graphite">{doc.reference || "—"}</td>
                    <td className="tabular py-3 pr-4 font-mono text-[12px]">{doc.version}</td>
                    <td className="tabular py-3 pr-4 font-mono text-[12px]">
                      {doc.mustRead ? (
                        <span className={readBy(doc) < reg.pilots.length ? "text-permit" : "text-go"}>
                          {readBy(doc)}/{reg.pilots.length}
                        </span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      <Findings findings={[docFinding(doc, today)]} />
                    </td>
                    <td className="whitespace-nowrap py-3 text-right text-[13px]">
                      <button type="button" onClick={() => setEdit(doc)} className="border-b border-ink pb-0.5 hover:border-signal hover:text-signal">
                        Edit
                      </button>
                      <button type="button" onClick={() => save({ ...reg, docs: reg.docs.filter((x) => x.id !== doc.id) })} className="ml-4 text-muted hover:text-nofly">
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <form key={edit?.id ?? "new-doc"} onSubmit={submit} className="space-y-4 lg:col-span-4">
          <h2 className="font-mono text-[10.5px] text-muted">{edit ? "EDIT DOCUMENT" : "ADD DOCUMENT"}</h2>
          <label className={label}>
            TITLE
            <input name="title" required defaultValue={edit?.title} className={input} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className={label}>
              KIND
              <select name="kind" defaultValue={edit?.kind ?? "manual"} className={input}>
                {DOC_KINDS.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.label}
                  </option>
                ))}
              </select>
            </label>
            <label className={label}>
              REFERENCE
              <input name="reference" defaultValue={edit?.reference} className={input} />
            </label>
            <label className={label}>
              VERSION
              <input name="version" required defaultValue={edit?.version ?? "1"} className={`${input} tabular`} />
            </label>
            <label className={label}>
              VALID UNTIL
              <input name="validUntil" type="date" defaultValue={edit?.validUntil} className={`${input} tabular`} />
            </label>
          </div>
          <label className="flex items-center gap-2 text-[14px]">
            <input type="checkbox" name="mustRead" defaultChecked={edit?.mustRead} className="h-4 w-4 accent-ink" />
            Every pilot must read and acknowledge it
          </label>
          <Buttons editing={Boolean(edit)} onCancel={() => setEdit(null)} />
        </form>
      </section>

      {/* Acknowledgement, as a pilot would do it on their own device */}
      <section className="grid gap-10 py-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 className="font-mono text-[10.5px] text-muted">REQUIRED READING</h2>
          <label className={`${label} mt-4`}>
            PILOT
            <select value={pilotId} onChange={(e) => setPilotId(e.target.value)} className={input}>
              {reg.pilots.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="lg:col-span-8">
          {!pilot ? (
            <p className="text-[14px] text-muted">Add a pilot in the Registry first.</p>
          ) : toRead.length === 0 ? (
            <p className="text-[14px] text-go">{pilot.name} has acknowledged every required document.</p>
          ) : (
            <ul className="border-t border-hair">
              {toRead.map((doc) => (
                <li key={doc.id} className="flex items-center justify-between gap-4 border-b border-hair py-4">
                  <span>
                    <span className="font-medium">{doc.title}</span>
                    <span className="tabular ml-2 font-mono text-[12px] text-muted">
                      {doc.reference} · V{doc.version}
                    </span>
                  </span>
                  <button type="button" onClick={() => acknowledge(doc)} className="h-10 shrink-0 bg-ink px-4 text-[13px] font-medium text-paper hover:bg-signal">
                    I have read version {doc.version}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
