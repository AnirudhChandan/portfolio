// Which server owns each key, with 9 servers and then 10, under hash % N and under the consistent-hash ring.
// Same hash and ring code as the Lab demo, so the figure on the consistent-hashing post measures, not guesses.
import layout from "@/lib/figures.json";
import { fnv1a, HashRing } from "@/lib/sharding";

export type Owners = { modulo: [number[], number[]]; ring: [number[], number[]] };

export function owners(): Owners {
  const { servers, keys: count, vnodes } = layout.ring;
  const keys = Array.from({ length: count }, (_, i) => `key:${i}`);
  const ring = new HashRing({ vnodesPerNode: vnodes });
  for (let i = 0; i < servers; i++) ring.addNode(`node-${i}`);
  const owner = (k: string) => Number(ring.getNode(k)!.slice(5));
  const ringBefore = keys.map(owner);
  ring.addNode(`node-${servers}`);
  return {
    modulo: [keys.map((k) => fnv1a(k) % servers), keys.map((k) => fnv1a(k) % (servers + 1))],
    ring: [ringBefore, keys.map(owner)],
  };
}

export const moved = ([before, after]: [number[], number[]]) => before.filter((o, i) => o !== after[i]).length;
