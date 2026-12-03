// Pure helpers shared by the 3D figures, their tests and the text beside them. No three.js here,
// so importing this never pulls the 3D engine into a page's first download.
export type V = [number, number, number];

export const TAU = Math.PI * 2;
// Layout files use Blender's axes (metres, Z up) so blender/*.py can read them too; three.js is Y up.
export const up = ([x, y, z]: number[]): V => [x, z, -y];
export const lerp = (a: V, b: V, t: number) => a.map((v, i) => v + (b[i] - v) * t) as V;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const ease = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};
// Progress through a span of the scroll: 0 before a, 1 after b.
export const span = (p: number, a: number, b: number) => ease((p - a) / (b - a));
// Scroll progress through a held screen -> 0 (before) .. 1 (after), eased in the middle third.
export const mixAt = (progress: number) => span(progress, 0.3, 0.7);
