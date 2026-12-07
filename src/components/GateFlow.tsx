"use client";

import { DoorOpen, ScanLine, Server, Smartphone, UserCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";

// How one gate pass moves. Steps light up one by one, once, when the diagram scrolls into view
// (5 s in all, so no pause control is needed); "Play again" restarts it. Static under reduced motion.
const steps = [
  { Icon: Smartphone, h: "Parent requests", p: "Android app, Hindi or English" },
  { Icon: UserCheck, h: "Staff approve", p: "Section master, then an officer" },
  { Icon: Server, h: "Server issues the pass", p: "FastAPI on the campus server" },
  { Icon: ScanLine, h: "Pass reaches the readers", p: "Vendor API, one call per gate reader" },
  { Icon: DoorOpen, h: "Barrier opens", p: "On the phone's QR code, logged in and out" },
];

export default function GateFlow() {
  const [run, setRun] = useState(0);
  const ref = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setRun(1);
        io.disconnect();
      },
      { threshold: 0.6 },
    );
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);

  return (
    <figure className="mb-10">
      <ol ref={ref} key={run} className="grid sm:grid-cols-5 gap-3">
        {steps.map(({ Icon, h, p }, i) => (
          <li key={h} className="relative rounded-xl border border-white/[0.07] bg-slate-900 p-4">
            <span
              aria-hidden="true"
              className={`absolute inset-0 rounded-xl border-2 border-teal-400 opacity-0 motion-reduce:hidden ${run ? "animate-[flow-step_1s_ease-out_forwards]" : ""}`}
              style={{ animationDelay: `${i}s` }}
            />
            <div className="flex items-center gap-2 text-teal-400">
              <Icon size={18} aria-hidden="true" />
              <span className="text-xs font-semibold text-slate-500 tabular-nums">{i + 1}</span>
            </div>
            <p className="font-semibold text-slate-100 leading-snug mt-2">{h}</p>
            <p className="text-sm text-slate-400 leading-snug mt-1">{p}</p>
          </li>
        ))}
      </ol>
      <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500 mt-2">
        How one pass moves, from the parent&apos;s phone to the barrier.
        <button onClick={() => setRun((r) => r + 1)} className="font-semibold text-teal-400 hover:text-teal-300 motion-reduce:hidden">
          Play again
        </button>
      </figcaption>
    </figure>
  );
}
