// Retry storms: every client retries on the same clock, so requests hit the server in waves (its rim flares).
// Scrolling adds jitter: each client waits a random part of its backoff, and the waves smooth into a trickle.
import { InstancedMesh, Object3D, SphereGeometry } from "three";
import type { Held } from "@/components/Figure3D";
import { clamp01, lerp, up } from "@/lib/figures";
import layout from "@/lib/figures.json";
import type { Figure } from "@/lib/gl";
import { mulberry32 } from "@/lib/pydb/prng";

const { clients, width, z, period } = layout.retry;
const S = layout.server;
const TRAVEL = 0.4; // share of each period a request spends on its way down

export const figure: Figure<Held> = {
  camera: layout.camera,
  build({ scene, mat, tokens, drum }) {
    const rim = drum(S);
    const rnd = mulberry32(layout.seed);
    const from = Array.from({ length: clients }, (_, i) => {
      const x = -width / 2 + (width * i) / (clients - 1);
      return up([x, 0, z + 0.2 * (1 - (x / (width / 2)) ** 2)]);
    });
    const to = from.map(([x]) => up([x * 0.2, 0, S.top[2] + 0.02]));
    const wait = from.map(() => rnd());
    const sources = new InstancedMesh(new SphereGeometry(0.025, 8, 6), mat.gold, clients);
    const asks = new InstancedMesh(new SphereGeometry(0.03, 10, 8), mat.glow, clients);
    scene.add(sources, asks);
    const dummy = new Object3D();
    from.forEach((p, i) => {
      dummy.position.set(...p);
      dummy.updateMatrix();
      sources.setMatrixAt(i, dummy.matrix);
    });

    return ({ mix }, t) => {
      let arriving = 0;
      for (let i = 0; i < clients; i++) {
        const u = (t / period + wait[i] * mix) % 1;
        const d = u / TRAVEL;
        if (d > 0.85 && d <= 1) arriving++;
        dummy.position.set(...lerp(from[i], to[i], Math.min(d, 1)));
        dummy.scale.setScalar(d <= 1 ? Math.min(1, d * 8, (1 - d) * 20) : 0);
        dummy.updateMatrix();
        asks.setMatrixAt(i, dummy.matrix);
      }
      asks.instanceMatrix.needsUpdate = true;
      // Spread evenly, about 6% of clients arrive at once; in a wave it is all of them.
      rim.color.lerpColors(tokens.teal, tokens.light, clamp01((arriving / clients / 0.06 - 1.5) / 4));
    };
  },
};
