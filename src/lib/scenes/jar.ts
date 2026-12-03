// Lab rate limiter: a glass jar of tokens. Each allowed request takes one out (it floats away); when the jar is
// empty the endpoint answers 429; when the bucket resets the tokens drop back in. Driven by the real responses.
import { CylinderGeometry, InstancedMesh, MeshMatcapMaterial, Object3D, SphereGeometry, TorusGeometry } from "three";
import type { Figure } from "@/lib/gl";

export type Bucket = { tokens: number; limit: number };
const BASE = -0.55;

export const figure: Figure<Bucket> = {
  camera: { at: [0, -4.6, 1.2], look: [0, 0, 0.35], fov: 34 },
  build({ scene, mat, add }) {
    const glass = new MeshMatcapMaterial({ transparent: true, opacity: 0.16, depthWrite: false });
    add(new CylinderGeometry(0.55, 0.55, 2, 48, 1, true), glass, [0, 0, BASE + 1]);
    add(new TorusGeometry(0.55, 0.02, 12, 64), mat.gold, [0, 0, BASE + 2], true);
    add(new CylinderGeometry(0.58, 0.58, 0.06, 48), mat.gold, [0, 0, BASE - 0.03]);
    const balls = new InstancedMesh(new SphereGeometry(0.2, 24, 16), mat.glow, 12);
    scene.add(balls);
    const dummy = new Object3D();
    const inJar = Array.from({ length: 12 }, () => 1);
    let last = 0;

    return ({ tokens, limit }, t) => {
      glass.matcap = mat.body.matcap; // follows the theme
      const dt = Math.min(0.05, t - last);
      last = t;
      balls.count = limit;
      for (let i = 0; i < limit; i++) {
        const step = (i < tokens ? 1 : 0) - inJar[i];
        inJar[i] += Math.max(-dt * 2.5, Math.min(dt * 2.5, step));
        const out = 1 - inJar[i];
        dummy.position.set((i % 2 ? 0.17 : -0.17) + out * 0.5, BASE + 0.22 + i * 0.34 + out * 2.2, 0);
        dummy.scale.setScalar(Math.max(1 - out, 0.001));
        dummy.updateMatrix();
        balls.setMatrixAt(i, dummy.matrix);
      }
      balls.instanceMatrix.needsUpdate = true;
    };
  },
};
