"use client";

import { useState, type ReactNode } from "react";
import Figure3D, { swap } from "@/components/Figure3D";
import layout from "@/lib/figures.json";
import { moved, owners } from "@/lib/rehash";

// One 3D figure per post. Each scene lives in src/lib/scenes and loads only when the reader gets near it;
// the stills come from blender/figures.py. Every number here is from the post it sits in.

function Lines({ label, before, after, children }: { label: string; before: string; after: string; children: ReactNode }) {
  return (
    <>
      <p className="text-sm text-slate-500">{label}</p>
      <p aria-hidden="true" className="relative h-[1.3em] mt-1 font-display font-bold text-2xl md:text-3xl leading-tight tracking-tight">
        <span className="absolute inset-0 text-slate-50" style={{ opacity: swap("before") }}>{before}</span>
        <span className="absolute inset-0 text-teal-400" style={{ opacity: swap("after") }}>{after}</span>
      </p>
      <p className="text-slate-400 leading-relaxed mt-3">{children}</p>
    </>
  );
}

function Choice<T extends string | number>({ options, value, onChange }: { options: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex gap-2 mt-3">
      {options.map(([v, label]) => (
        <button
          key={label}
          aria-pressed={v === value}
          onClick={() => onChange(v)}
          className={`rounded-lg border px-3 py-1.5 text-sm ${v === value ? "border-teal-400 text-teal-400" : "border-white/15 text-slate-400 hover:text-slate-200"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

const loadN1 = () => import("@/lib/scenes/n1");
export function NPlusOneFigure() {
  const [rows, setRows] = useState(100);
  return (
    <Figure3D load={loadN1} stills="n1b" param={rows}>
      <Lines label={`One page, ${rows} rows`} before={`${rows + 1} queries`} after="1 query">
        One query for the list, then one more for every row. The fix fetches the rows and their relations together.
      </Lines>
      <Choice options={[[10, "10 rows"], [100, "100 rows"]]} value={rows} onChange={setRows} />
    </Figure3D>
  );
}

const loadRing = () => import("@/lib/scenes/ring");
const o = owners();
export function RingFigure() {
  const [strategy, setStrategy] = useState<"modulo" | "ring">("modulo");
  const { keys, servers } = layout.ring;
  return (
    <Figure3D load={loadRing} stills="ring" param={strategy === "ring" ? 1 : 0}>
      <Lines label={`${keys} keys on ${servers} servers. Add one more.`} before={`${servers} servers`} after={`${moved(o[strategy])} of ${keys} keys moved`}>
        Teal keys changed server. With hash % N almost every key moves. With the ring, only the slice the new server takes.
      </Lines>
      <Choice options={[["modulo", "hash % N"], ["ring", "Hash ring"]]} value={strategy} onChange={setStrategy} />
    </Figure3D>
  );
}

const loadKafka = () => import("@/lib/scenes/kafka");
export function KafkaFigure() {
  return (
    <Figure3D load={loadKafka} stills="kafka">
      <Lines label="A restart delivers some messages again" before="Written twice" after="Skipped">
        Each message has an id. The consumer records it in the same transaction as the write, so a repeat changes nothing.
      </Lines>
    </Figure3D>
  );
}

const loadPolling = () => import("@/lib/scenes/polling");
export function PollingFigure() {
  return (
    <Figure3D load={loadPolling} stills="polling">
      <Lines label="Open dashboards and one API" before="Asking every 3 seconds" after="Told only on change">
        Polling traffic grows with the number of open pages. Push traffic grows with real changes: about 80% less.
      </Lines>
    </Figure3D>
  );
}

const loadLost = () => import("@/lib/scenes/lost");
export function LostUpdateFigure() {
  return (
    <Figure3D load={loadLost} stills="lost">
      <Lines label="Two saves, one row" before="A's edit is lost" after="Both edits kept">
        With a version check the write only lands if the row is still the version you read. If not, read again and retry.
      </Lines>
    </Figure3D>
  );
}

const loadRetry = () => import("@/lib/scenes/retry");
export function RetryFigure() {
  return (
    <Figure3D load={loadRetry} stills="retry">
      <Lines label="A service hiccups and every client retries" before="Retries in waves" after="Backoff with jitter">
        Each client waits a random part of its backoff, so the retries spread out instead of landing together.
      </Lines>
    </Figure3D>
  );
}

const loadCrash = () => import("@/lib/scenes/crash");
export function CrashFigure() {
  return (
    <Figure3D load={loadCrash} stills="crash">
      <Lines label="50 committed rows, then the process is killed" before="0 of 50 came back" after="Every committed row is back">
        The first recovery skipped committed work. The fix replays every committed entry in the log, in order.
      </Lines>
    </Figure3D>
  );
}
