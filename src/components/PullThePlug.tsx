"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { use3D } from "@/components/Figure3D";
import SpotlightCard from "@/components/SpotlightCard";
import { StorageEngine, type RowValue } from "@/lib/pydb";
import type { DbState } from "@/lib/scenes/pydb";

const load = () => import("@/lib/scenes/pydb");
const ROWS = 30;

// The TypeScript port of PyDB keeps its pages in memory. Pulling the plug throws them away. Recovery does what
// the crash-test post's fix does: redo every committed write from the log, in order, then check each row.
export default function PullThePlug() {
  const [engine] = useState(() => new StorageEngine({ seed: 7 }));
  const snap = useSyncExternalStore(engine.subscribe, engine.getSnapshot, engine.getSnapshot);
  const log = useRef<{ key: number; value: RowValue }[]>([]);
  const [phase, setPhase] = useState<"writing" | "crashed" | "recovered">("writing");
  const [back, setBack] = useState<number | null>(null);
  const [count, setCount] = useState({ logged: 0, rows: 0 });
  const section = useRef<HTMLElement>(null);
  const state = useRef<DbState>({ nodes: [], rootId: 0, version: 0, crashed: false, recovered: false, logged: 0 });
  const { canvas, live } = use3D(load, state, section);

  useEffect(() => {
    state.current = { nodes: snap.nodes, rootId: snap.rootId, version: snap.version, crashed: phase === "crashed", recovered: phase === "recovered", logged: count.logged };
  }, [snap, phase, count]);

  // Writes one row about every 0.7 s, logging it once the engine has acknowledged it.
  useEffect(() => {
    if (phase !== "writing") return;
    const tick = setInterval(() => {
      if (log.current.length >= ROWS) return clearInterval(tick);
      const { key } = engine.insertRandom();
      log.current.push({ key, value: engine.select(key)! });
      setCount({ logged: log.current.length, rows: new Set(log.current.map((e) => e.key)).size });
    }, 700);
    return () => clearInterval(tick);
  }, [phase, engine]);

  const pull = () => {
    setPhase("crashed");
    setBack(null);
    setTimeout(() => engine.reset(), 1300); // memory is gone; only the log survives
  };
  const recover = () => {
    engine.reset();
    for (const { key, value } of log.current) engine.insert(key, value);
    const latest = new Map(log.current.map((e) => [e.key, e.value]));
    setBack([...latest].filter(([k, v]) => engine.select(k)?.email === v.email).length);
    setPhase("recovered");
  };
  const again = () => {
    engine.reset();
    log.current = [];
    setCount({ logged: 0, rows: 0 });
    setBack(null);
    setPhase("writing");
  };
  const { rows } = count;
  const button = "px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-40";

  return (
    <section ref={section} id="crash" className="py-24 px-6 md:px-12 max-w-7xl mx-auto scroll-mt-32">
      <div className="mb-12">
        <h2 className="text-3xl md:text-5xl font-display font-bold text-slate-100 mb-6 flex items-center gap-4 tracking-tight">
          <span className="text-teal-400 font-display font-black text-2xl">05.</span> Pull the Plug
        </h2>
        <p className="text-slate-400 max-w-2xl text-lg leading-relaxed">
          PyDB writing rows in your browser, in 3D. Each write goes into the log (the teal ribbon) before it counts.
          Pull the plug and the pages in memory are gone. Recover and it redoes every logged write, then checks each
          row is really there.
        </p>
      </div>
      <SpotlightCard className="p-6 md:p-8">
        <div className="grid md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-8 items-center">
          <div className="relative aspect-square w-full max-w-md mx-auto">
            {!live &&
              (["night", "morning"] as const).map((theme) => (
                <Image key={theme} src={`/3d/crash-after-${theme}.webp`} alt="" fill sizes="28rem" className={`${theme}-only object-contain rounded-xl`} />
              ))}
            <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 w-full h-full transition-opacity duration-500" style={{ opacity: live ? 1 : 0 }} />
          </div>
          <div>
            <dl className="grid grid-cols-2 gap-4 mb-6" aria-live="polite">
              <div>
                <dt className="text-sm text-slate-500">Rows acknowledged</dt>
                <dd className="font-display font-bold text-3xl text-slate-50">{rows}</dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500">Back after recovery</dt>
                <dd className="font-display font-bold text-3xl text-teal-400">{back === null ? "–" : `${back} of ${rows}`}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-3">
              <button onClick={pull} disabled={phase !== "writing" || rows === 0} className={`${button} bg-teal-500 text-slate-950 hover:bg-teal-400`}>
                Pull the plug
              </button>
              <button onClick={recover} disabled={phase !== "crashed"} className={`${button} border border-white/15 text-slate-100 hover:bg-white/5`}>
                Recover
              </button>
              <button onClick={again} disabled={phase === "writing"} className={`${button} text-slate-400 hover:text-slate-200`}>
                Start again
              </button>
            </div>
            <p className="text-sm text-slate-500 mt-4">
              Runs the TypeScript port of PyDB in this tab. The real Python engine is tested the same way, with SIGKILL.
            </p>
          </div>
        </div>
      </SpotlightCard>
    </section>
  );
}
