import { HUES } from './colour';

/** every edit is a number, so undo is a copy and any two edits can glide into each other */
export interface Look {
  exposure: number;
  highlights: number;
  shadows: number;
  contrast: number;
  whites: number;
  blacks: number;
  reds: number;
  yellows: number;
  greens: number;
  blues: number;
  sharpness: number;
  clarity: number;
  grain: number;
  vignette: number;
  straighten: number;
  zoom: number;
  /** the middle of the crop, 0 to 1 across the turned photo */
  cx: number;
  cy: number;
  shape: string;
  turn: number;
}
export type Dial = Exclude<keyof Look, 'cx' | 'cy' | 'shape' | 'turn'>;

export const START: Look = {
  exposure: 0,
  highlights: 0,
  shadows: 0,
  contrast: 0,
  whites: 0,
  blacks: 0,
  reds: 0,
  yellows: 0,
  greens: 0,
  blues: 0,
  sharpness: 10,
  clarity: 0,
  grain: 10,
  vignette: 0,
  straighten: 0,
  zoom: 100,
  cx: 0.5,
  cy: 0.5,
  shape: 'original',
  turn: 0,
};

export const SHAPES: Record<string, number> = {
  original: 0,
  '1:1': 1,
  '4:5': 4 / 5,
  '3:4': 3 / 4,
  '9:16': 9 / 16,
  '16:9': 16 / 9,
};

/** what each group shows, with its lowest and highest value */
export const GROUPS: Record<string, [Dial, number, number][]> = {
  light: [
    ['exposure', -100, 100],
    ['highlights', -100, 100],
    ['shadows', -100, 100],
  ],
  tone: [
    ['contrast', -100, 100],
    ['whites', -100, 100],
    ['blacks', -100, 100],
  ],
  colour: HUES.map(h => [h.name, -100, 100]),
  detail: [
    ['sharpness', 0, 100],
    ['clarity', -100, 100],
    ['grain', 0, 100],
    ['vignette', 0, 100],
  ],
  crop: [
    ['straighten', -15, 15],
    ['zoom', 100, 400],
  ],
};
