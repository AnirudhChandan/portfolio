"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { use3D } from "@/components/Figure3D";
import { anchors, frameAt, nearestStop } from "@/lib/journey";
import type { WorldState } from "@/lib/scenes/world";

// One Request World: one Blender world behind every page, on unless the visitor turns it off.
// Pages and scrolling only choose a moment on Blender's camera timeline; the scene flies there.

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const readOn = () => {
  try {
    return localStorage.getItem("world") !== "off";
  } catch {
    return false;
  }
};
export function setWorld(on: boolean) {
  try {
    localStorage.setItem("world", on ? "on" : "off");
  } catch {}
  listeners.forEach((fn) => fn());
}
export const useWorld = () => useSyncExternalStore(subscribe, readOn, () => false);

const load = () => import("@/lib/scenes/world").then(async (m) => (await m.prepare(), m));
// Where the journey was on the last page, so a new page flies on from there instead of starting over.
const saved = () => {
  try {
    return Number(sessionStorage.getItem("world-frame")) || 0;
  } catch {
    return 0;
  }
};

export default function World() {
  const on = useWorld();
  useEffect(() => {
    document.documentElement.dataset.world = readOn() ? "on" : ""; // not `on`: that is false while hydrating
  }, [on]);
  return on ? <Journey /> : null;
}

function Journey() {
  const path = usePathname();
  const box = useRef<HTMLDivElement>(null);
  const state = useRef<WorldState>({ target: 0, frame: 0 });
  const [stop, setStop] = useState<string>("home");
  const { canvas, live } = use3D(load, state, box);

  useEffect(() => {
    state.current.frame = state.current.target = saved();
    const keep = () => {
      try {
        sessionStorage.setItem("world-frame", String(state.current.frame));
      } catch {}
    };
    addEventListener("pagehide", keep);
    return () => removeEventListener("pagehide", keep);
  }, []);

  useEffect(() => {
    const plan = anchors(path);
    let frame = 0;
    const update = () => {
      frame = 0;
      const bottom = document.documentElement.scrollHeight - innerHeight / 2;
      const points = plan.map(([where, f]): [number, number] => {
        if (where === "top") return [innerHeight / 2, f];
        if (where === "bottom") return [bottom, f];
        const el = document.querySelector(where);
        return [el ? el.getBoundingClientRect().top + scrollY : NaN, f];
      });
      state.current.target = frameAt(points, scrollY + innerHeight / 2);
      setStop(nearestStop(state.current.target));
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [path]);

  return (
    <div ref={box} aria-hidden="true" className="world-layer fixed inset-0 -z-10 pointer-events-none">
      {!live &&
        (["night", "morning"] as const).map((theme) => (
          <Image key={theme} src={`/3d/world-${stop}-${theme}.webp`} alt="" fill sizes="100vw" className={`${theme}-only object-cover`} />
        ))}
      <canvas ref={canvas} className="absolute inset-0 w-full h-full transition-opacity duration-700" style={{ opacity: live ? 1 : 0 }} />
      {/* keeps the text readable: dark under the text column, the world shows on the right */}
      <div className="absolute inset-0 bg-slate-950/75 md:bg-transparent md:bg-gradient-to-r md:from-slate-950 md:via-slate-950/70 md:to-transparent" />
    </div>
  );
}
