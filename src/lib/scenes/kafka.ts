// Exactly-once: messages fall from the queue through the consumer into the database. Teal beads are messages
// delivered again after a restart. Before: they get written twice (the rim flashes). After: the "already
// processed" check (the teal ring) drops them.
import { Color, InstancedMesh, MeshBasicMaterial, Object3D, SphereGeometry, TorusGeometry } from "three";
import type { Held } from "@/components/Figure3D";
import { clamp01 } from "@/lib/figures";
import layout from "@/lib/figures.json";
import type { Figure } from "@/lib/gl";

const { top, consumer, gate, messages, repeatEvery } = layout.kafka;
const S = layout.server;

export const figure: Figure<Held> = {
  camera: layout.camera,
  build({ scene, mat, tokens, add, rod, drum }) {
    rod([0, 0, top], [0, 0, S.top[2]], 0.012, mat.gold);
    add(new TorusGeometry(0.42, 0.03, 16, 96), mat.gold, [0, 0, consumer], true);
    const check = new MeshBasicMaterial({ color: tokens.teal, transparent: true });
    add(new TorusGeometry(0.3, 0.02, 12, 96), check, [0, 0, gate], true);
    const rim = drum(S);

    const beads = new InstancedMesh(new SphereGeometry(0.07, 16, 12), new MeshBasicMaterial(), messages);
    beads.setColorAt(0, new Color());
    scene.add(beads);
    const dummy = new Object3D();

    return ({ mix }, t) => {
      const skip = mix > 0.5;
      check.opacity = mix;
      let landed = false;
      for (let i = 0; i < messages; i++) {
        const repeat = i % repeatEvery === repeatEvery - 1;
        const u = (i / messages + t * 0.16) % 1;
        const z = top + (S.top[2] - top) * u;
        const past = Math.max(0, gate - z);
        const gone = repeat && skip ? clamp01(past / 0.3) : 0;
        if (repeat && !skip && u > 0.93) landed = true;
        dummy.position.set(gone * 0.6, z, 0);
        dummy.scale.setScalar(Math.min(1, u * 12, (1 - u) * 30) * (1 - gone));
        dummy.updateMatrix();
        beads.setMatrixAt(i, dummy.matrix);
        beads.setColorAt(i, repeat ? tokens.teal : tokens.light);
      }
      beads.instanceMatrix.needsUpdate = true;
      beads.instanceColor!.needsUpdate = true;
      rim.color.copy(landed ? tokens.teal : tokens.gold);
    };
  },
};
