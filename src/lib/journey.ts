// One Request World: which moment of the journey (a frame on Blender's camera timeline) each page and scroll
// position shows, and where the request's light is at that moment. Pure, so it is tested without a browser.
import { posts } from "@/lib/posts";
import { works } from "@/lib/work";
import W from "@/lib/world.json";

export type Anchor = [where: string, frame: number]; // where: a CSS selector, "top" or "bottom" of the page
const F = W.frames;
const at = ([a, b]: number[], i: number, n: number) => a + ((b - a) * i) / Math.max(1, n - 1);

export function anchors(path: string): Anchor[] {
  const [, section, slug] = path.split("/");
  if (section === "work" && slug) {
    const f = at(F.work, Math.max(0, works.findIndex((w) => w.slug === slug)), works.length);
    return [["top", f], ["bottom", f + 4]];
  }
  if (section === "blog" && slug) {
    const f = at(F.blog, Math.max(0, posts.findIndex((p) => p.slug === slug)), posts.length);
    return [["top", f], ["bottom", f + 3]];
  }
  if (section === "blog") return [["top", F.blog[0]], ["bottom", F.blog[1]]];
  if (section === "lab") return [["top", F.lab[0]], ["bottom", F.lab[1]]];
  if (!section || section === "for") {
    return [["top", F.home[0]], ["#work", F.work[0]], ["#experience", F.work[1]], ["#writing", F.blog[0]], ["#contact", F.contact[0]], ["bottom", F.contact[1]]];
  }
  return [["top", F.home[0]], ["bottom", F.home[1]]];
}

// Interpolates between (document position, frame) pairs for the point at the middle of the screen.
export function frameAt(points: [y: number, frame: number][], y: number) {
  const ok = points.filter(([py]) => Number.isFinite(py)).sort((a, b) => a[0] - b[0]);
  if (!ok.length) return 0;
  if (y <= ok[0][0]) return ok[0][1];
  for (let i = 1; i < ok.length; i++) {
    const [y0, f0] = ok[i - 1];
    const [y1, f1] = ok[i];
    if (y <= y1) return f0 + ((f1 - f0) * (y - y0)) / Math.max(1, y1 - y0);
  }
  return ok[ok.length - 1][1];
}

// Where the light is along the line (0 the browser, 1 the database), and whether it is the response heading back.
export function lightAt(frame: number): [along: number, returning: boolean] {
  const table = W.light;
  const i = Math.max(1, table.findIndex(([f]) => f >= frame));
  const [f0, s0] = table[Math.min(i, table.length - 1) - 1];
  const [f1, s1] = table[Math.min(i, table.length - 1)];
  const s = frame >= f1 ? s1 : s0 + ((s1 - s0) * (frame - f0)) / Math.max(1, f1 - f0);
  return [Math.min(1, Math.max(0, s)), frame > F.contact[0]];
}

// The nearest stop that has a Blender still, for when the live world can't run.
export const stops = { home: 0, work: 105, blog: 220, lab: 300, contact: 400 };
export const nearestStop = (frame: number) =>
  (Object.entries(stops) as [keyof typeof stops, number][]).reduce((a, b) => (Math.abs(b[1] - frame) < Math.abs(a[1] - frame) ? b : a))[0];
