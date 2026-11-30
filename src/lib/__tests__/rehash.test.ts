import { describe, expect, it } from "vitest";
import layout from "@/lib/figures.json";
import { moved, owners } from "@/lib/rehash";

describe("consistent-hashing figure", () => {
  const o = owners();
  const { keys, servers } = layout.ring;

  it("moves most keys with % N and about one in ten with the ring, as the post measured", () => {
    expect(moved(o.modulo) / keys).toBeGreaterThan(0.8);
    expect(moved(o.ring) / keys).toBeLessThan(0.2);
  });

  it("only ever moves ring keys onto the new server", () => {
    o.ring[0].forEach((before, i) => {
      if (before !== o.ring[1][i]) expect(o.ring[1][i]).toBe(servers);
    });
  });
});
