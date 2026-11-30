"use client";

import Link from "next/link";
import Figure3D, { swap } from "@/components/Figure3D";
import layout from "@/lib/request-scene.json";

// The one big moment of One Request on the home page. Numbers are the construction ERP fix
// (src/lib/sources.ts, nPlusOne).
const load = () => import("@/lib/scenes/n1");

export default function RequestBeat() {
  const { calls, seconds } = layout;
  return (
    <Figure3D wide load={load} stills="n1">
      <p className="text-sm text-slate-500">Construction ERP, one list page</p>
      <p aria-hidden="true" className="relative h-[2.3em] mt-2 font-display font-bold text-3xl md:text-4xl leading-tight tracking-tight">
        <span className="absolute inset-0 text-slate-50" style={{ opacity: swap("before") }}>
          {calls.before} calls
          <br />
          {seconds.before} s
        </span>
        <span className="absolute inset-0 text-teal-400" style={{ opacity: swap("after") }}>
          {calls.after} calls
          <br />
          {seconds.after} s
        </span>
      </p>
      <p className="text-slate-400 leading-relaxed mt-4">
        It asked the database once for every row. After my fix: {calls.after} calls instead of {calls.before}, and{" "}
        {seconds.after} seconds instead of {seconds.before}.
      </p>
      <Link href="/blog/n-plus-one" className="inline-block mt-4 mr-5 text-sm text-teal-400 hover:text-teal-300">
        How I found it
      </Link>
    </Figure3D>
  );
}
