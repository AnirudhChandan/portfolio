"use client";

import { setWorld, useWorld } from "@/components/World";

// Turns the One Request World on or off. Off is today's plain site (reader mode).
export default function WorldToggle() {
  const on = useWorld();
  return (
    <button
      onClick={() => setWorld(!on)}
      aria-pressed={on}
      title={on ? "Turn off the 3D world" : "Turn on the 3D world"}
      className={`px-2.5 sm:px-3.5 py-1.5 text-sm rounded-full transition-colors ${on ? "text-teal-400" : "text-slate-300 hover:text-teal-400"}`}
    >
      World
    </button>
  );
}
