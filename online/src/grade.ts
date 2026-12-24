import { CURVE } from './curve';

export type Mix = readonly [number, number, number];
export const MIX: Mix = [45, 42, 13]; // how much red, green and blue make up each grey
const MATCH = 0.85; // how far each photo moves toward the curve
const WHITE = 236; // highlights stay below a hard white
const KNEE = WHITE - 30;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** how many pixels sit at each grey, using the starting mix. touching a colour later never moves this */
export function histogram(rgba: Uint8ClampedArray): Float64Array {
  const h = new Float64Array(256);
  for (let i = 0; i < rgba.length; i += 4)
    h[Math.min(255, Math.round((rgba[i] * MIX[0] + rgba[i + 1] * MIX[1] + rgba[i + 2] * MIX[2]) / 100))]++;
  return h;
}

export interface Tones {
  exposure: number;
  highlights: number;
  shadows: number;
  contrast: number;
  whites: number;
  blacks: number;
}

/** the tone sliders on one grey, 0 to 1. each step keeps the order of tones, so nothing ever turns negative */
function shape(v: number, t: Tones): number {
  const gain = 2 ** (Math.abs(t.exposure) / 50);
  v = t.exposure >= 0 ? 1 - (1 - v) ** gain : v / gain; // lighter rolls off softly instead of burning out
  const hi = t.highlights / 100,
    lo = t.shadows / 100;
  for (let i = 0; i < 2; i++) v = clamp(v + 0.92 * v * (1 - v) * (hi * v + lo * (1 - v)), 0, 1);
  const s = 2 ** (Math.max(0, t.contrast) / 80);
  v = v < 0.4 ? 0.4 * (v / 0.4) ** s : 1 - 0.6 * ((1 - v) / 0.6) ** s;
  v += (0.4 - v) * (Math.max(0, -t.contrast) / 160);
  v *= 1 + t.whites / 300;
  const b = t.blacks / 100;
  return clamp(b >= 0 ? v + b * 0.2 * (1 - v) : (v + b * 0.2) / (1 + b * 0.2), 0, 1);
}

/** where every grey ends up, 0 to 1 */
export function makeLut(hist: Float64Array, t: Tones): Float32Array {
  const total = hist.reduce((a, b) => a + b, 0) || 1;
  const pulled = new Float64Array(256),
    lut = new Float32Array(256);
  let below = 0;
  for (let x = 0; x < 256; x++) {
    below += hist[x];
    const at = (below / total) * 256,
      i = Math.min(255, Math.floor(at));
    pulled[x] = (1 - MATCH) * x + MATCH * (CURVE[i] + (CURVE[i + 1] - CURVE[i]) * (at - i));
  }
  let top = 0,
    black = 0;
  for (let x = 0; x < 256; x++) {
    let sum = 0;
    for (let d = -4; d <= 4; d++) sum += pulled[clamp(x + d, 0, 255)]; // smooth, so there is no banding
    top = Math.max(top, sum / 9);
    if (x === 0) black = top;
    let v = top - black;
    if (v > KNEE) v = KNEE + 30 * Math.tanh((v - KNEE) / 30);
    lut[x] = shape(clamp(v / 255, 0, 1), t);
  }
  return lut;
}
