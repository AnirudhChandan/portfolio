// One Request World: the Blender-made world (public/3d/world.glb, from blender/world.py) behind every page.
// The camera rides Blender's keyframed journey; the page only says which frame to be at. The request's light
// moves along the gold line: down to the database, then back up as the response.
import {
  AnimationMixer,
  CatmullRomCurve3,
  Fog,
  InstancedMesh,
  LoopOnce,
  Mesh,
  Object3D,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type Camera,
  type Material,
} from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clamp01, up } from "@/lib/figures";
import type { Figure } from "@/lib/gl";
import { lightAt } from "@/lib/journey";
import W from "@/lib/world.json";

export type WorldState = { target: number; frame: number };

let model: GLTF | null = null;
// Loaded before the scene starts, so the world never appears half-built.
export async function prepare() {
  model ??= await new GLTFLoader().loadAsync("/3d/world.glb");
}

const H_FOV = 2 * Math.atan(18 / W.camera.lens); // Blender's horizontal field of view for the lens
const NEAR = Math.hypot(...W.camera.offset); // the camera's usual distance from the line
const TRAIL = 10;
const scale = new Vector3();
const F = W.frames;
const spread = ([a, b]: number[], n: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
// Every stop the request reaches: each case study, each post, and the database.
const STOPS = [...spread(F.work, W.counts.works), ...spread(F.blog, W.counts.posts), F.lab[0]].map((f) => lightAt(f)[0]);

export const figure: Figure<WorldState> = {
  camera: { at: [0, -6, 0], look: [0, 0, 0], fov: 40 },
  pixelRatio: 1.5, // it covers the whole screen
  build({ scene, camera, mat, tokens }) {
    const world = model!;
    const named: Record<string, Material> = { gold: mat.gold, body: mat.body, glow: mat.glow, teal: mat.teal };
    world.scene.traverse((o) => {
      if (o instanceof Mesh) o.material = named[(o.material as Material).name] ?? mat.body;
    });
    scene.add(world.scene);
    const journey = world.cameras[0] as Camera;
    const mixer = new AnimationMixer(world.scene);
    const action = mixer.clipAction(world.animations[0]);
    action.setLoop(LoopOnce, 1);
    action.clampWhenFinished = true;
    action.play();
    const path = new CatmullRomCurve3(W.line.map((p) => new Vector3(...up(p))));
    const light = new Mesh(new SphereGeometry(0.075, 16, 12), mat.glow);
    const trail = new InstancedMesh(new SphereGeometry(0.04, 10, 8), mat.glow, TRAIL);
    // A teal ring opens round the line at each stop while the request is there.
    const rings = new InstancedMesh(new TorusGeometry(0.22, 0.012, 8, 48), mat.teal, STOPS.length);
    const ringAt = STOPS.map((at) => path.getPointAt(at));
    const dummy = new Object3D();
    // Parts of the world far behind the moment you are at fade into the page colour, so the view stays calm.
    const fog = new Fog(tokens.page, 8, 20);
    scene.fog = fog;
    scene.add(light, trail, rings);
    let last = 0;
    let frame = NaN;
    let aspect = 0;

    return (s, t) => {
      const dt = Math.min(0.05, t - last);
      last = t;
      if (Number.isNaN(frame)) frame = s.frame;
      frame += (s.target - frame) * (1 - Math.exp(-dt * 3)); // fly, don't jump, between pages and scroll positions
      s.frame = frame;
      if (camera.aspect !== aspect) {
        aspect = camera.aspect; // keep Blender's width of view on any screen, so the line stays in frame on phones
        camera.fov = Math.min(75, (2 * Math.atan(Math.tan(H_FOV / 2) / aspect) * 180) / Math.PI);
        camera.updateProjectionMatrix();
      }
      mixer.setTime(frame / W.fps);
      journey.updateMatrixWorld(true);
      journey.matrixWorld.decompose(camera.position, camera.quaternion, scale);
      const [along, returning] = lightAt(frame);
      light.position.copy(path.getPointAt(along));
      const away = camera.position.distanceTo(light.position);
      const size = Math.min(2, away / NEAR); // the light keeps its size on screen, even from far back
      light.material = trail.material = returning ? mat.teal : mat.glow;
      light.scale.setScalar(size * (1 + 0.15 * Math.sin(t * 3)));
      for (let k = 0; k < TRAIL; k++) {
        dummy.position.copy(path.getPointAt(clamp01(along + (returning ? 1 : -1) * 0.004 * (k + 1))));
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(size * (1 - k / TRAIL));
        dummy.updateMatrix();
        trail.setMatrixAt(k, dummy.matrix);
      }
      trail.instanceMatrix.needsUpdate = true;
      dummy.rotation.x = Math.PI / 2;
      STOPS.forEach((at, i) => {
        dummy.position.copy(ringAt[i]);
        dummy.scale.setScalar(Math.max(clamp01(1 - Math.abs(along - at) * 25), 0.001));
        dummy.updateMatrix();
        rings.setMatrixAt(i, dummy.matrix);
      });
      rings.instanceMatrix.needsUpdate = true;
      fog.color.copy(tokens.page);
      fog.near = away + 1.5;
      fog.far = away + 12;
    };
  },
};
