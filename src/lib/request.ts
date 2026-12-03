// The N+1 figure: where each spark (one database call) is at a given scroll mix and time.
// Pure maths, shared by the three.js scene and its test. Layout and the home numbers live in
// request-scene.json, which blender/request.py reads too.
import { mulberry32 } from "@/lib/pydb/prng";
import { lerp, TAU, up, type V } from "@/lib/figures";
import layout from "@/lib/request-scene.json";

export type Spark = { from: V; to: V; bulge: V; beamFrom: V; beamTo: V; phase: number; slot: number };

const SPEED = 0.35; // trips per second
const ring = (c: number[], r: number, a: number) => up([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), c[2]]);

// One spark per call before the fix. Each folds into one of the calls after it.
export function sparks(before = layout.calls.before, after = layout.calls.after): Spark[] {
  const rnd = mulberry32(layout.seed);
  const server = layout.server.at;
  const top = layout.database.top;
  const per = Math.ceil(before / after);
  return Array.from({ length: before }, (_, i) => {
    const a = (TAU * (i % after)) / after;
    const r = after > 1 ? 1 : 0; // a single batched call runs straight down the middle
    const c = rnd() * TAU;
    return {
      from: ring(server, 0.3, rnd() * TAU),
      to: ring(top, 0.65, rnd() * TAU),
      bulge: up([Math.cos(c) * (0.5 + rnd()), 0.6 * Math.sin(c) * (0.5 + rnd()), 0]),
      beamFrom: ring(server, 0.22 * r, a),
      beamTo: ring(top, 0.45 * r, a),
      phase: rnd(),
      slot: (Math.floor(i / after) + 0.5) / per,
    };
  });
}

// Position and size of one spark. Sizes shrink to 0 at both ends of a trip, so the wrap-around never pops.
export function sparkAt(s: Spark, mix: number, t: number): [V, number] {
  const u = (s.phase + t * SPEED) % 1;
  const w = (s.slot + t * SPEED * 0.5) % 1;
  const storm = lerp(s.from, s.to, u).map((v, i) => v + s.bulge[i] * Math.sin(Math.PI * u)) as V;
  const edge = (x: number) => Math.min(1, x * 8, (1 - x) * 8);
  return [lerp(storm, lerp(s.beamFrom, s.beamTo, w), mix), edge(u) * (1 - mix) + edge(w) * mix];
}
