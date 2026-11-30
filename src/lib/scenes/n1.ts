// N+1: one call per row storms the database, then folds into the batched calls. Home page and the N+1 post.
import { InstancedMesh, Object3D, SphereGeometry, TorusGeometry } from "three";
import type { Held } from "@/components/Figure3D";
import type { Figure } from "@/lib/gl";
import { sparkAt, sparks } from "@/lib/request";
import layout from "@/lib/request-scene.json";

// param: rows in the N+1 post's example (rows + 1 calls, then 1); 0 means the home page's real numbers.
const counts = (param: number) => (param ? [param + 1, 1] : [layout.calls.before, layout.calls.after]);

export const figure: Figure<Held> = {
  camera: layout.camera,
  build({ scene, mat, tokens, add, rod, drum }) {
    const { server, database: db } = layout;
    const top = db.top;
    const bottom = top[2] - db.discs * (db.height + db.gap);
    rod(server.at, [server.at[0], server.at[1], server.at[2] + 3], 0.012, mat.gold);
    add(new TorusGeometry(server.radius, 0.03, 16, 96), mat.gold, server.at, true);
    const rim = drum(db);
    rod([top[0], top[1], bottom], [top[0], top[1], bottom - 3], 0.012, mat.gold);

    const dots = new InstancedMesh(new SphereGeometry(0.022, 10, 8), mat.glow, Math.max(layout.calls.before, 101));
    scene.add(dots);
    const dummy = new Object3D();
    let shown = -1;
    let list = sparks();

    return ({ mix, param }, t) => {
      if (param !== shown) {
        shown = param;
        const [before, after] = counts(param);
        list = sparks(before, after);
        dots.count = list.length;
      }
      list.forEach((s, i) => {
        const [p, size] = sparkAt(s, mix, t);
        dummy.position.set(...p);
        dummy.scale.setScalar(size);
        dummy.updateMatrix();
        dots.setMatrixAt(i, dummy.matrix);
      });
      dots.instanceMatrix.needsUpdate = true;
      rim.color.lerpColors(tokens.gold, tokens.teal, mix);
    };
  },
};
