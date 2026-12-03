// PyDB crash test, as the post tells it. Rows are written (gold marks), each logged first (the ribbon). The
// process is killed: pages fall and memory is gone, the log survives. The old recovery brings back empty pages.
// The fixed recovery replays every committed entry, and the rows come back (teal).
import { BoxGeometry, Color, Group, InstancedMesh, Mesh, MeshBasicMaterial, Object3D } from "three";
import type { Held } from "@/components/Figure3D";
import { lerp, span, up, type V } from "@/lib/figures";
import layout from "@/lib/figures.json";
import type { Figure } from "@/lib/gl";
import { mulberry32 } from "@/lib/pydb/prng";

const { pages, parent, log } = layout.crash;
const marks = pages.flatMap(([x, z, w, , keys], i) =>
  Array.from({ length: keys }, (_, k) => ({ page: i, at: up([x - w / 2 + (w * (k + 1)) / (keys + 1), -0.04, z]) })),
);
const entries = Array.from({ length: log.entries }, (_, i) => {
  const x = -1.8 + (3.6 * i) / (log.entries - 1);
  return up([x, -0.15 * Math.cos(i / 3), log.z + 0.08 * Math.sin(i / 2.2)]);
});

export const figure: Figure<Held> = {
  camera: layout.camera,
  build({ scene, mat, tokens, rod }) {
    const rnd = mulberry32(layout.seed);
    const groups = pages.map(([x, z, w, h]) => {
      const g = new Group();
      const frame = new Mesh(new BoxGeometry(w + 0.035, h + 0.035, 0.02), mat.gold);
      frame.position.z = -0.03;
      g.add(new Mesh(new BoxGeometry(w, h, 0.05), mat.body), frame);
      g.position.set(...up([x, 0, z]));
      scene.add(g);
      return { g, home: g.position.clone(), fall: [(rnd() - 0.5), -1.1 - rnd() * 1.2, rnd() * 0.8] as V, spin: [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5] as V };
    });
    const edges = parent.flatMap((p, i) => {
      if (p < 0) return [];
      const [px, pz, , ph] = pages[p];
      const [cx, cz, , ch] = pages[i];
      return [rod([px, 0.02, pz - ph / 2], [cx, 0.02, cz + ch / 2], 0.006, mat.gold)];
    });

    const dummy = new Object3D();
    const rowMarks = new InstancedMesh(new BoxGeometry(0.06, 0.022, 0.01), new MeshBasicMaterial(), marks.length);
    const ribbon = new InstancedMesh(new BoxGeometry(0.09, 0.05, 0.02), mat.teal, entries.length);
    const replay = new InstancedMesh(new BoxGeometry(0.03, 0.03, 0.03), mat.teal, marks.length);
    rowMarks.setColorAt(0, new Color());
    scene.add(rowMarks, ribbon, replay);
    const set = (mesh: InstancedMesh, i: number, at: V, size: number) => {
      dummy.position.set(...at);
      dummy.scale.setScalar(Math.max(size, 0.001));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    };

    return ({ progress: p }) => {
      const written = span(p, 0.02, 0.3);
      const down = span(p, 0.3, 0.42) * (1 - span(p, 0.42, 0.55));
      for (const { g, home, fall, spin } of groups) {
        g.position.set(home.x + fall[0] * down, home.y + fall[1] * down, home.z + fall[2] * down);
        g.rotation.set(spin[0] * 3 * down, spin[1] * 3 * down, spin[2] * 3 * down);
      }
      for (const e of edges) e.visible = p < 0.3 || p > 0.55;
      entries.forEach((at, i) => set(ribbon, i, at, i < written * entries.length ? 1 : 0));
      marks.forEach((m, i) => {
        const order = i / marks.length;
        const back = span(p, 0.68 + 0.25 * order, 0.72 + 0.25 * order);
        const shown = p < 0.3 ? order < written : back >= 1;
        set(rowMarks, i, m.at, shown ? 1 : 0);
        rowMarks.setColorAt(i, p < 0.3 ? tokens.light : tokens.teal);
        set(replay, i, lerp(entries[i % entries.length], m.at, back), back > 0 && back < 1 ? 1 : 0);
      });
      rowMarks.instanceMatrix.needsUpdate = ribbon.instanceMatrix.needsUpdate = replay.instanceMatrix.needsUpdate = true;
      rowMarks.instanceColor!.needsUpdate = true;
    };
  },
};
