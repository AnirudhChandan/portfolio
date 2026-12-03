// Lab: the in-browser PyDB B-Tree in 3D. Pages come from the real engine snapshot; the ribbon is the log of
// acknowledged writes. Pulling the plug drops the pages (memory is gone); recovery rebuilds them from the log.
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  Object3D,
} from "three";
import { clamp01, up, type V } from "@/lib/figures";
import layout from "@/lib/figures.json";
import type { Figure } from "@/lib/gl";
import { mulberry32 } from "@/lib/pydb/prng";
import type { BTreeNodeSnapshot } from "@/lib/pydb";

export type DbState = { nodes: BTreeNodeSnapshot[]; rootId: number; version: number; crashed: boolean; recovered: boolean; logged: number };

const PAGES = 48;
const LOG = 40;
const H = 0.3;

// Left-to-right order per depth, walking child pointers from the root.
function place(nodes: BTreeNodeSnapshot[], rootId: number) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const rows: BTreeNodeSnapshot[][] = [];
  let level = [byId.get(rootId)!].filter(Boolean);
  while (level.length) {
    rows.push(level);
    level = level.flatMap((n) => n.childIds.map((c) => byId.get(c)!).filter(Boolean));
  }
  const at = new Map<number, { x: number; z: number; w: number }>();
  rows.forEach((row, d) => {
    const w = Math.min(0.6, 3.8 / row.length - 0.06);
    row.forEach((n, i) => at.set(n.id, { x: -1.9 + (3.8 * (i + 0.5)) / row.length, z: 1.6 - d * 0.8, w }));
  });
  return at;
}

export const figure: Figure<DbState> = {
  camera: layout.camera,
  build({ scene, mat, tokens }) {
    const rnd = mulberry32(layout.seed);
    const pages = Array.from({ length: PAGES }, () => {
      const g = new Group();
      const body = new Mesh(new BoxGeometry(1, H, 0.05), mat.body);
      const frame = new Mesh(new BoxGeometry(1, H + 0.03, 0.02), mat.gold);
      frame.position.z = -0.03;
      g.add(body, frame);
      g.visible = false;
      scene.add(g);
      return { g, body, frame, fall: [rnd() - 0.5, -1.2 - rnd(), rnd() * 0.8] as V, spin: rnd() - 0.5 };
    });
    const edges = new LineSegments(new BufferGeometry(), new LineBasicMaterial({ color: tokens.gold }));
    const marks = new InstancedMesh(new BoxGeometry(0.07, 0.03, 0.01), new MeshBasicMaterial(), PAGES * 4);
    const ribbon = new InstancedMesh(new BoxGeometry(0.07, 0.05, 0.02), mat.teal, LOG);
    marks.setColorAt(0, new Color());
    scene.add(edges, marks, ribbon);
    const dummy = new Object3D();
    let laidOut = -1;
    let crashedAt = -1;
    let spots = new Map<number, { x: number; z: number; w: number }>();

    return (s, t) => {
      if (s.crashed && crashedAt < 0) crashedAt = t;
      if (!s.crashed) crashedAt = -1;
      const f = crashedAt < 0 ? 0 : clamp01((t - crashedAt) / 1.2);
      if (s.version !== laidOut) {
        laidOut = s.version;
        spots = place(s.nodes, s.rootId);
        const line: number[] = [];
        for (const n of s.nodes) {
          const p = spots.get(n.id);
          for (const c of n.childIds) {
            const q = spots.get(c);
            if (p && q) line.push(...up([p.x, 0.02, p.z - H / 2]), ...up([q.x, 0.02, q.z + H / 2]));
          }
        }
        edges.geometry.setAttribute("position", new BufferAttribute(new Float32Array(line), 3));
      }
      edges.visible = f === 0;
      edges.material.color.copy(tokens.gold);

      let m = 0;
      s.nodes.slice(0, PAGES).forEach((n, i) => {
        const p = spots.get(n.id);
        const page = pages[i];
        page.g.visible = !!p && f < 1;
        if (!p) return;
        page.body.scale.x = p.w;
        page.frame.scale.x = p.w + 0.03;
        page.g.position.set(...up([p.x + page.fall[0] * f, page.fall[2] * f, p.z + page.fall[1] * f]));
        page.g.rotation.set(page.spin * 3 * f, page.spin * 2 * f, page.spin * 4 * f);
        n.keys.forEach((_, k) => {
          dummy.position.set(...up([p.x - p.w / 2 + (p.w * (k + 1)) / (n.keys.length + 1), -0.04, p.z]));
          dummy.scale.setScalar(f === 0 ? 1 : 0.001);
          dummy.updateMatrix();
          marks.setMatrixAt(m, dummy.matrix);
          marks.setColorAt(m++, s.recovered ? tokens.teal : tokens.light);
        });
      });
      for (let i = s.nodes.length; i < PAGES; i++) pages[i].g.visible = false;
      marks.count = m;
      for (let i = 0; i < LOG; i++) {
        dummy.position.set(...up([-1.8 + (3.6 * i) / (LOG - 1), -0.15 * Math.cos(i / 3), -1.45 + 0.07 * Math.sin(i / 2.2)]));
        dummy.scale.setScalar(i < s.logged ? 1 : 0.001);
        dummy.updateMatrix();
        ribbon.setMatrixAt(i, dummy.matrix);
      }
      marks.instanceMatrix.needsUpdate = ribbon.instanceMatrix.needsUpdate = true;
      if (marks.instanceColor) marks.instanceColor.needsUpdate = true;
    };
  },
};
