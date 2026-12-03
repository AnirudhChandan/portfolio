// Polling to push: before, every open page keeps asking the server "anything new?" (dots going back and
// forth). After, each page holds one open line and the server pushes only when something changes: about a
// fifth of the traffic, as in the post (80% less).
import { InstancedMesh, MeshBasicMaterial, Object3D, SphereGeometry } from "three";
import type { Held } from "@/components/Figure3D";
import { lerp, up } from "@/lib/figures";
import layout from "@/lib/figures.json";
import type { Figure } from "@/lib/gl";

const { clients, width, z, arch, pings, pushes } = layout.polling;
const S = layout.server;
const page = (k: number) => {
  const x = -width / 2 + (width * k) / (clients - 1);
  return [x, 0, z + arch * (1 - (x / (width / 2)) ** 2)];
};
const door = (k: number) => [page(k)[0] * 0.25, 0, S.top[2] + 0.02];

export const figure: Figure<Held> = {
  camera: layout.camera,
  build({ scene, mat, tokens, slab, rod, drum }) {
    drum(S);
    const line = new MeshBasicMaterial({ color: tokens.gold, transparent: true });
    for (let k = 0; k < clients; k++) {
      const at = page(k);
      slab([0.26, 0.05, 0.18], mat.body, at);
      slab([0.3, 0.02, 0.22], mat.gold, [at[0], 0.035, at[2]]);
      rod([at[0], 0, at[2] - 0.1], door(k), 0.006, line);
    }
    const asks = new InstancedMesh(new SphereGeometry(0.03, 10, 8), mat.glow, clients * pings);
    const tells = new InstancedMesh(new SphereGeometry(0.035, 10, 8), mat.teal, pushes);
    scene.add(asks, tells);
    const dummy = new Object3D();
    const put = (mesh: InstancedMesh, i: number, from: number[], to: number[], f: number, size: number) => {
      dummy.position.set(...lerp(up(from), up(to), f));
      dummy.scale.setScalar(size);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    };

    return ({ mix }, t) => {
      line.color.copy(tokens.gold);
      line.opacity = mix * 0.6;
      for (let k = 0; k < clients; k++) {
        for (let j = 0; j < pings; j++) {
          const u = (k * 0.37 + j / pings + t / 1.6) % 1;
          put(asks, k * pings + j, page(k), door(k), 1 - Math.abs(2 * u - 1), 1 - mix);
        }
      }
      for (let p = 0; p < pushes; p++) {
        const phase = t * 0.5 + p / pushes;
        const k = (p * 7919 + Math.floor(phase) * 104729) % clients;
        const u = phase % 1;
        put(tells, p, door(k), page(k), u, mix * Math.min(1, u * 8, (1 - u) * 8));
      }
      asks.instanceMatrix.needsUpdate = true;
      tells.instanceMatrix.needsUpdate = true;
    };
  },
};
