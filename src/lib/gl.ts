// The one three.js harness behind every 3D figure on the site. Pages import it on demand, so three.js is
// never in a first download, and once one figure has loaded it the browser keeps it for the rest.
// No lights run here: Blender-rendered matcaps (public/3d/matcap-*) give the gold and indigo their look.
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshMatcapMaterial,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  TorusGeometry,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
} from "three";
import { up } from "@/lib/figures";

export type Drum = { top: number[]; radius: number; discs: number; height: number; gap: number };

export type Ctx = {
  scene: Scene;
  camera: PerspectiveCamera; // placed from figure.camera; a figure may move it every frame
  mat: { gold: MeshMatcapMaterial; body: MeshMatcapMaterial; glow: MeshBasicMaterial; teal: MeshBasicMaterial };
  // The site's accent colours, updated in place when the theme changes.
  tokens: { gold: Color; light: Color; teal: Color; page: Color };
  add: (geometry: BufferGeometry, material: Material, at: number[], flat?: boolean) => Mesh;
  // Shapes in layout (Blender) axes: slab size is [width, depth, height].
  slab: (size: number[], material: Material, at: number[]) => Mesh;
  rod: (from: number[], to: number[], radius: number, material: Material) => Mesh;
  // A database: stacked discs with gold rims. Returns the top rim's material so a figure can recolour it.
  drum: (d: Drum) => MeshBasicMaterial;
};
export type Figure<S> = {
  camera: { at: number[]; look: number[]; fov: number };
  pixelRatio?: number; // cap for big canvases; small figures use up to 2
  build: (ctx: Ctx) => (state: S, t: number) => void;
};

const token = (name: string, into: Color) =>
  into.setStyle(`rgb(${getComputedStyle(document.documentElement).getPropertyValue(name).trim().split(/\s+/).join(",")})`);

// Draws figure into canvas until stop() is called. If it can't hold about 30 fps for 2 seconds it stops itself and calls onSlow.
export function start<S>(canvas: HTMLCanvasElement, figure: Figure<S>, read: () => S, onReady: () => void, onSlow: () => void) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, figure.pixelRatio ?? 2));
  const scene = new Scene();
  const camera = new PerspectiveCamera(figure.camera.fov, 1, 0.1, 50);
  camera.position.set(...up(figure.camera.at));
  camera.lookAt(...up(figure.camera.look));

  const loader = new TextureLoader();
  const matcaps = Object.fromEntries(
    ["gold-night", "body-night", "gold-morning", "body-morning"].map((name) => {
      const t = loader.load(`/3d/matcap-${name}.webp`);
      t.colorSpace = SRGBColorSpace;
      return [name, t];
    }),
  );
  const tokens = { gold: new Color(), light: new Color(), teal: new Color(), page: new Color() };
  const mat = {
    gold: new MeshMatcapMaterial(),
    body: new MeshMatcapMaterial(),
    glow: new MeshBasicMaterial({ color: tokens.light }),
    teal: new MeshBasicMaterial({ color: tokens.teal }),
  };
  const theme = () => {
    const t = document.documentElement.dataset.theme === "light" ? "morning" : "night";
    mat.gold.matcap = matcaps[`gold-${t}`];
    mat.body.matcap = matcaps[`body-${t}`];
    mat.gold.needsUpdate = mat.body.needsUpdate = true;
    token("--teal-400", tokens.gold); // the scale names are historical: teal-* is the gold accent
    token("--teal-300", tokens.light);
    token("--gold-400", tokens.teal);
    token("--slate-950", tokens.page);
    mat.glow.color.copy(tokens.light);
    mat.teal.color.copy(tokens.teal);
  };
  theme();
  const themeWatch = new MutationObserver(theme);
  themeWatch.observe(document.documentElement, { attributeFilter: ["data-theme"] });

  const add: Ctx["add"] = (geometry, material, at, flat = false) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(...up(at));
    if (flat) mesh.rotation.x = Math.PI / 2;
    scene.add(mesh);
    return mesh;
  };
  const slab: Ctx["slab"] = ([w, d, h], material, at) => add(new BoxGeometry(w, h, d), material, at);
  const rod: Ctx["rod"] = (from, to, radius, material) => {
    const a = new Vector3(...up(from));
    const dir = new Vector3(...up(to)).sub(a);
    const mesh = add(new CylinderGeometry(radius, radius, dir.length(), 8), material, [0, 0, 0]);
    mesh.position.copy(a).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize());
    return mesh;
  };
  const drum: Ctx["drum"] = ({ top, radius, discs, height, gap }) => {
    for (let i = 0; i < discs; i++) {
      const z = top[2] - height / 2 - i * (height + gap);
      add(new CylinderGeometry(radius, radius, height, 64), mat.body, [top[0], top[1], z]);
      if (i) add(new TorusGeometry(radius, 0.01, 8, 96), mat.gold, [top[0], top[1], z + height / 2], true);
    }
    const rim = new MeshBasicMaterial({ color: tokens.gold });
    add(new TorusGeometry(radius, 0.014, 8, 96), rim, top, true);
    return rim;
  };
  const update = figure.build({ scene, camera, mat, tokens, add, slab, rod, drum });

  let raf = 0;
  let last = 0;
  let t = 0;
  let avg = 16;
  let slowFor = 0;
  let ready = false;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = last && now - last < 250 ? now - last : 16; // a longer gap is a paused tab, not a slow device
    last = now;
    avg += (dt - avg) * 0.1;
    slowFor = avg > 33 ? slowFor + dt : 0;
    if (slowFor > 2000) {
      stop();
      onSlow();
      return;
    }
    t += dt / 1000;
    update(read(), t);
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      onReady();
    }
  };

  const onScreen = new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf);
    last = 0;
    if (e.isIntersecting) raf = requestAnimationFrame(frame);
  });
  onScreen.observe(canvas);
  const resize = new ResizeObserver(() => {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.updateProjectionMatrix();
  });
  resize.observe(canvas);

  function stop() {
    cancelAnimationFrame(raf);
    onScreen.disconnect();
    resize.disconnect();
    themeWatch.disconnect();
    renderer.dispose(); // keeps the canvas's context alive, so turning 3D back on can reuse it
  }
  return stop;
}
