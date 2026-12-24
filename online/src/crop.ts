import { SHAPES, type Look } from './look';

/** the part of the photo that is kept, in pixels of the turned photo */
export interface Frame {
  W: number;
  H: number;
  x: number;
  y: number;
  w: number;
  h: number;
  angle: number;
}
type Crop = Pick<Look, 'shape' | 'turn' | 'straighten' | 'zoom' | 'cx' | 'cy'>;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** always inside the photo, so no empty corners however it is turned */
export function frameOf(pw: number, ph: number, c: Crop): Frame {
  const [W, H] = c.turn % 2 ? [ph, pw] : [pw, ph],
    ratio = SHAPES[c.shape] || W / H,
    angle = (c.straighten * Math.PI) / 180;
  const cos = Math.cos(Math.abs(angle)),
    sin = Math.sin(Math.abs(angle));
  let w = Math.min(W, H * ratio),
    h = w / ratio;
  const k = Math.min(1, W / (w * cos + h * sin), H / (w * sin + h * cos)) / (c.zoom / 100);
  w *= k;
  h *= k;
  const bx = (w * cos + h * sin) / 2,
    by = (w * sin + h * cos) / 2;
  return { W, H, w, h, angle, x: clamp(c.cx * W, bx, W - bx), y: clamp(c.cy * H, by, H - by) };
}

/** from a spot in the crop to the same spot in the untouched photo, both 0 to 1 */
export function toPhoto(u: number, v: number, f: Frame, turn: number): [number, number] {
  const dx = (u - 0.5) * f.w,
    dy = (v - 0.5) * f.h,
    cos = Math.cos(f.angle),
    sin = Math.sin(f.angle);
  const x = (f.x + cos * dx - sin * dy) / f.W,
    y = (f.y + sin * dx + cos * dy) / f.H;
  return (
    [
      [x, y],
      [y, 1 - x],
      [1 - x, 1 - y],
      [1 - y, x],
    ] as const
  )[turn % 4] as [number, number];
}

/** the same spot after a quarter turn to the right */
export const turned = (c: Crop) => ({ turn: (c.turn + 1) % 4, cx: 1 - c.cy, cy: c.cx });
