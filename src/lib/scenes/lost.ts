// Lost update, told in two passes as you scroll. First half: A and B both read the row, A writes, B writes over
// it and A's edit falls away. Second half, with a version check: B's stale write bounces, B re-reads, and both
// edits stay. The bead on the row's edge is the version number.
import { SphereGeometry } from "three";
import type { Held } from "@/components/Figure3D";
import { lerp, span, up, type V } from "@/lib/figures";
import layout from "@/lib/figures.json";
import type { Figure } from "@/lib/gl";

const { row, size, a, b } = layout.lost;
const [w, , h] = size;
const L = [row[0] - 0.42, row[1] - 0.09, row[2]];
const R = [row[0] + 0.42, row[1] - 0.09, row[2]];

export const figure: Figure<Held> = {
  camera: layout.camera,
  build({ mat, add, slab, rod }) {
    slab(size, mat.body, row);
    slab([w + 0.04, 0.03, h + 0.04], mat.gold, [row[0], row[1] + 0.06, row[2]]);
    add(new SphereGeometry(0.07, 16, 12), mat.glow, a);
    add(new SphereGeometry(0.07, 16, 12), mat.teal, b);
    const readA = rod([row[0] - 0.3, 0, row[2] + h / 2], a, 0.006, mat.glow);
    const readB = rod([row[0] + 0.3, 0, row[2] + h / 2], b, 0.006, mat.teal);
    const tileA = slab([0.6, 0.04, 0.34], mat.glow, a);
    const tileB = slab([0.6, 0.04, 0.34], mat.teal, b);
    const version = add(new SphereGeometry(0.045, 12, 10), mat.glow, row);
    const place = (mesh: typeof tileA, at: V) => mesh.position.set(...at);

    return ({ progress: p }) => {
      const checked = p >= 0.5;
      const q = checked ? (p - 0.5) / 0.5 : p / 0.5;
      readA.visible = q < 0.18;
      readB.visible = q < 0.18 || (checked && q > 0.7 && q < 0.8);
      tileA.rotation.z = 0;
      tileA.scale.setScalar(1);
      place(tileA, lerp(up(a), up(L), span(q, 0.2, 0.4)));
      version.visible = checked;
      if (!checked) {
        place(tileB, lerp(up(b), up([L[0], L[1] - 0.03, L[2]]), span(q, 0.45, 0.65)));
        const fall = span(q, 0.62, 0.85);
        if (fall > 0) {
          place(tileA, lerp(up(L), up([L[0] - 0.4, L[1] - 0.6, L[2] - 1.5]), fall));
          tileA.rotation.z = fall * 2;
          tileA.scale.setScalar(Math.max(1 - fall, 0.001));
        }
        return;
      }
      const toward = lerp(up(b), up(L), 0.8 * span(q, 0.45, 0.58));
      place(tileB, span(q, 0.8, 0.95) > 0 ? lerp(up(b), up(R), span(q, 0.8, 0.95)) : lerp(toward, up(b), span(q, 0.58, 0.7)));
      const v = span(q, 0.36, 0.42) + span(q, 0.9, 0.96);
      place(version, up([row[0] - 0.3 + 0.3 * v, row[1] - 0.06, row[2] + h / 2 + 0.07]));
    };
  },
};
