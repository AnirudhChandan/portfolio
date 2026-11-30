"use client";

import { useEffect, useRef, type RefObject } from "react";
import { use3D } from "@/components/Figure3D";
import type { Bucket } from "@/lib/scenes/jar";

const load = () => import("@/lib/scenes/jar");

// The rate limiter's bucket as a jar of tokens. `reset` is when the real limiter says the bucket is full again.
export default function RateJar({ remaining, limit, reset, near }: { remaining: number; limit: number; reset: number; near: RefObject<HTMLElement | null> }) {
  const state = useRef<Bucket>({ tokens: remaining, limit });
  const { canvas, live } = use3D(load, state, near);

  useEffect(() => {
    state.current = { tokens: remaining, limit };
    const wait = reset - Date.now();
    if (wait <= 0) return;
    const refill = setTimeout(() => (state.current = { tokens: limit, limit }), wait);
    return () => clearTimeout(refill);
  }, [remaining, limit, reset]);

  return (
    <div className="relative w-36 h-36 shrink-0 mx-auto sm:mx-0" aria-hidden="true">
      <div className="absolute inset-0 flex items-center justify-center gap-1.5" style={{ opacity: live ? 0 : 1 }}>
        {Array.from({ length: limit }, (_, i) => (
          <span key={i} className={`w-3 h-3 rounded-full ${i < remaining ? "bg-teal-400" : "border border-slate-600"}`} />
        ))}
      </div>
      <canvas ref={canvas} className="absolute inset-0 w-full h-full transition-opacity duration-500" style={{ opacity: live ? 1 : 0 }} />
    </div>
  );
}
