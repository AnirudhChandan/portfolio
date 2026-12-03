// Client-only (hooks, canvas): import it from client components, which can pass the `load` function.
import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { mixAt } from "@/lib/figures";
import type { Figure } from "@/lib/gl";

// A 3D figure that holds the screen while you scroll through it: the text and the Blender stills work
// for everyone; capable devices get the live three.js scene on top, loaded only when it is a screen away.

export type Held = { progress: number; mix: number; param: number };
type Load<S> = () => Promise<{ figure: Figure<S> }>;

// The visitor's "3D off" choice, remembered and shared by every figure on the page.
// ponytail: if storage is blocked the switch can't take effect; keep an in-memory flag if anyone hits that.
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const readOff = () => {
  try {
    return localStorage.getItem("3d") === "off";
  } catch {
    return false;
  }
};
const setOff = (off: boolean) => {
  try {
    localStorage.setItem("3d", off ? "off" : "on");
  } catch {}
  listeners.forEach((fn) => fn());
};

// Figures holding the screen right now; while any does, the background world dims (see globals.css).
const holding = new Set<Element>();
const hold = (el: Element, on: boolean) => {
  if (on) holding.add(el);
  else holding.delete(el);
  document.documentElement.toggleAttribute("data-held", holding.size > 0);
};

const stillOnly = () => {
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return (
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !!n.connection?.saveData ||
    (n.deviceMemory ?? 8) < 4 ||
    new URLSearchParams(location.search).has("static")
  );
};

// Runs a figure in `canvas` once `near` is a screen away, unless this device or visitor wants stills.
export function use3D<S>(load: Load<S>, state: RefObject<S>, near: RefObject<Element | null>) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);
  const [slow, setSlow] = useState(false);
  const off = useSyncExternalStore(subscribe, readOff, () => false);

  useEffect(() => {
    if (off || slow || stillOnly()) return;
    let stop: (() => void) | undefined;
    let gone = false;
    const watch = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting) return;
        watch.disconnect();
        const [{ figure }, { start }] = await Promise.all([load(), import("@/lib/gl")]);
        if (gone) return;
        try {
          stop = start(canvas.current!, figure, () => state.current, () => setLive(true), () => {
            stop = undefined;
            setLive(false);
            setSlow(true);
          });
        } catch {
          setSlow(true); // no WebGL on this device: the stills stay
        }
      },
      { rootMargin: "100% 0px" },
    );
    watch.observe(near.current!);
    return () => {
      gone = true;
      watch.disconnect();
      stop?.();
      setLive(false);
    };
  }, [off, slow, load, state, near]);

  return { canvas, live, off, toggle: () => setOff(!off) };
}

// Text that swaps at the midpoint of the held screen instead of crossfading, so the two never overlap.
export const swap = (s: "before" | "after") =>
  s === "before" ? "clamp(0, (0.5 - var(--mix, 0)) * 20, 1)" : "clamp(0, (var(--mix, 0) - 0.5) * 20, 1)";
const fade = (s: "before" | "after") => (s === "before" ? "calc(1 - var(--mix, 0))" : "var(--mix, 0)");

export default function Figure3D({
  load,
  stills,
  param = 0,
  wide = false,
  children,
}: {
  load: Load<Held>;
  stills: string; // public/3d/<stills>-<before|after>-<night|morning>.webp, from blender/
  param?: number; // a figure option, such as the number of rows
  wide?: boolean; // text beside the scene instead of under it
  children: ReactNode;
}) {
  const outer = useRef<HTMLDivElement>(null);
  const state = useRef<Held>({ progress: 0, mix: 0, param });
  const { canvas, live, off, toggle } = use3D(load, state, outer);

  useEffect(() => {
    state.current.param = param;
  }, [param]);

  // How far through the held screen you are -> --mix (0 before, 1 after), read by the text and the stills.
  useEffect(() => {
    const el = outer.current!;
    let frame = 0;
    const update = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
      state.current.progress = progress;
      state.current.mix = mixAt(progress);
      el.style.setProperty("--mix", String(state.current.mix));
      hold(el, progress > 0 && progress < 1);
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
      hold(el, false);
    };
  }, []);

  return (
    <div ref={outer} className="relative h-[200svh] my-16">
      <div className="sticky top-0 h-svh flex items-center">
        <div className={`grid w-full gap-6 items-center ${wide ? "md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:gap-10" : ""}`}>
          <div className={wide ? "order-2 md:order-1" : "order-2"}>
            {children}
            {(live || off) && (
              <button onClick={toggle} className="mt-3 text-sm text-slate-500 hover:text-slate-300">
                {off ? "Turn 3D on" : "Turn 3D off"}
              </button>
            )}
          </div>
          <div
            className={`relative order-1 w-full mx-auto aspect-square ${wide ? "max-w-sm md:max-w-none md:order-2" : "max-w-[min(100%,56svh)]"}`}
          >
            {(["night", "morning"] as const).flatMap((theme) =>
              (["before", "after"] as const).map((s) => (
                <Image
                  key={`${theme}-${s}`}
                  src={`/3d/${stills}-${s}-${theme}.webp`}
                  alt=""
                  fill
                  sizes="(min-width: 768px) 30rem, 24rem"
                  className={`${theme}-only object-contain`}
                  style={{ opacity: live ? 0 : fade(s) }}
                />
              )),
            )}
            <canvas
              ref={canvas}
              aria-hidden="true"
              className="absolute inset-0 w-full h-full transition-opacity duration-500"
              style={{ opacity: live ? 1 : 0 }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
