// Consistent hashing: keys sit by the server that owns them. Scrolling adds a 10th server; the keys that change
// owner glow teal and fly. param 0 is hash % N (most keys fly), 1 is the ring (one slice flies).
import { Color, CylinderGeometry, InstancedMesh, MeshBasicMaterial, Object3D, SphereGeometry, TorusGeometry, type Mesh } from "three";
import type { Held } from "@/components/Figure3D";
import { lerp, span, TAU, up } from "@/lib/figures";
import layout from "@/lib/figures.json";
import type { Figure } from "@/lib/gl";
import { mulberry32 } from "@/lib/pydb/prng";
import { owners } from "@/lib/rehash";

const { center, radius: R, servers, keys: count } = layout.ring;
const slot = (k: number) => Math.PI / 2 - (k * TAU) / (servers + 1);
const around = (a: number, r: number, y = 0) => [center[0] + r * Math.cos(a), y, center[2] + r * Math.sin(a)];

export const figure: Figure<Held> = {
  camera: layout.camera,
  build({ scene, mat, tokens, add }) {
    add(new TorusGeometry(R, 0.012, 8, 160), mat.gold, center);
    const fresh: Mesh[] = [];
    for (let k = 0; k <= servers; k++) {
      const at = around(slot(k), R);
      const parts = [
        add(new CylinderGeometry(0.12, 0.12, 0.08, 32), mat.body, at, true),
        add(new TorusGeometry(0.12, 0.012, 8, 48), mat.gold, [at[0], -0.045, at[2]]),
      ];
      if (k === servers) fresh.push(...parts);
    }

    const o = owners();
    const rnd = mulberry32(layout.seed);
    const spot = Array.from({ length: count }, () => ({ da: (rnd() - 0.5) * 0.42, r: 0.5 + rnd() * 0.36, delay: rnd() * 0.5 }));
    const at = (owner: number, i: number) => up(around(slot(owner) + spot[i].da, R * spot[i].r));
    const keys = new InstancedMesh(new SphereGeometry(0.02, 8, 6), new MeshBasicMaterial(), count);
    keys.setColorAt(0, new Color());
    scene.add(keys);
    const dummy = new Object3D();

    return ({ mix, param }) => {
      const [before, after] = param ? o.ring : o.modulo;
      for (const part of fresh) part.scale.setScalar(Math.max(mix, 0.001));
      for (let i = 0; i < count; i++) {
        const moves = before[i] !== after[i];
        const f = moves ? span(mix, spot[i].delay, spot[i].delay + 0.4) : 0;
        const p = lerp(at(before[i], i), at(after[i], i), f);
        p[2] += Math.sin(Math.PI * f) * 0.5; // arc toward the viewer while flying
        dummy.position.set(...p);
        dummy.updateMatrix();
        keys.setMatrixAt(i, dummy.matrix);
        keys.setColorAt(i, moves && mix > spot[i].delay ? tokens.teal : tokens.light);
      }
      keys.instanceMatrix.needsUpdate = true;
      keys.instanceColor!.needsUpdate = true;
    };
  },
};
