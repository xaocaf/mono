import { MIX } from './grade';

export type Rgb = readonly [number, number, number];
export type HueName = 'reds' | 'yellows' | 'greens' | 'blues';
/** a colour slider: its name, and which way that colour lies from grey */
export interface Hue {
  name: HueName;
  dir: Rgb;
}

const STRENGTH = 1.5; // a slider at 100 moves a colour this many times its own strength
const GREY = 7; // less colour than this is grey
const towards = (degrees: number): Rgb => {
  const at = (d: number) => Math.cos(((degrees - d) * Math.PI) / 180) * Math.sqrt(2 / 3);
  return [at(0), at(120), at(240)];
};
export const HUES: readonly Hue[] = [
  { name: 'reds', dir: towards(5) },
  { name: 'yellows', dir: towards(50) },
  { name: 'greens', dir: towards(130) },
  { name: 'blues', dir: towards(225) },
];
export type Amounts = Readonly<Record<HueName, number>>;

/** the four directions with their amounts, ready for the shader */
export const packed = (a: Amounts): number[] => HUES.flatMap(h => [...h.dir, (a[h.name] / 100) * STRENGTH]);

/** the grey a colour becomes. greys, and colours on the other side of the wheel, never move.
 *  the shader in render.ts does the same sum: change both together */
export function greyOf([r, g, b]: Rgb, amounts: Amounts): number {
  const mean = (r + g + b) / 3,
    strength = Math.hypot(r - mean, g - mean, b - mean);
  let v = (r * MIX[0] + g * MIX[1] + b * MIX[2]) / 100;
  for (const h of HUES) {
    const along = r * h.dir[0] + g * h.dir[1] + b * h.dir[2],
      near = Math.min(1, Math.max(0, along / (strength + 0.001) / 0.8));
    v += (amounts[h.name] / 100) * STRENGTH * Math.max(0, along) * near * near * (3 - 2 * near);
  }
  return Math.min(255, Math.max(0, v));
}

/** the slider a colour belongs to, or null when it is grey */
export function hueOf([r, g, b]: Rgb): HueName | null {
  const mean = (r + g + b) / 3;
  if (Math.hypot(r - mean, g - mean, b - mean) < GREY) return null;
  const along = (h: Hue) => r * h.dir[0] + g * h.dir[1] + b * h.dir[2];
  return HUES.reduce((a, h) => (along(h) > along(a) ? h : a)).name;
}

/** the hue at a spot, averaged a little. x and y go from 0 to 1 across the photo */
export function sample(px: Uint8ClampedArray, w: number, h: number, x: number, y: number): HueName | null {
  const at = (v: number, n: number) => Math.min(n - 1, Math.max(0, Math.floor(v * n))),
    i0 = at(x, w),
    j0 = at(y, h),
    c: [number, number, number] = [0, 0, 0];
  let n = 0;
  for (let j = Math.max(0, j0 - 1); j <= Math.min(h - 1, j0 + 1); j++)
    for (let i = Math.max(0, i0 - 1); i <= Math.min(w - 1, i0 + 1); i++, n++)
      for (let k = 0; k < 3; k++) c[k] += px[(j * w + i) * 4 + k];
  return hueOf([c[0] / n, c[1] / n, c[2] / n]);
}
