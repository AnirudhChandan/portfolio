import { describe, expect, it } from "vitest";
import layout from "@/lib/request-scene.json";
import { mixAt } from "@/lib/figures";
import { sparkAt, sparks } from "@/lib/request";

describe("N+1 moment", () => {
  const all = sparks();

  it("draws one spark per call, folding into the batched calls", () => {
    expect(all).toHaveLength(layout.calls.before);
    expect(new Set(all.map((s) => s.beamFrom.join())).size).toBe(layout.calls.after);
  });

  it("is a storm at the top of the held screen and batched at the bottom", () => {
    expect(mixAt(0)).toBe(0);
    expect(mixAt(1)).toBe(1);
    expect(mixAt(0.5)).toBeCloseTo(0.5);
  });

  it("puts every spark on its batched line once the fix is in", () => {
    for (const s of all) {
      const [p] = sparkAt(s, 1, 3.7);
      const d = s.beamTo.map((v, i) => v - s.beamFrom[i]);
      const q = p.map((v, i) => v - s.beamFrom[i]);
      const cross = [q[1] * d[2] - q[2] * d[1], q[2] * d[0] - q[0] * d[2], q[0] * d[1] - q[1] * d[0]];
      expect(Math.hypot(...cross) / Math.hypot(...d)).toBeLessThan(1e-9);
    }
  });
});
