const MAX_PIXELS = 16_700_000; // the largest canvas an iphone can save
const SMALL = 256; // for reading colours and tones

export interface Photo {
  name: string;
  blob: Blob;
  w: number;
  h: number;
  full: ImageBitmap | null; // handed to the graphics chip, then let go
  px: Uint8ClampedArray;
  pw: number;
  ph: number;
}

export function fit(w: number, h: number, maxEdge: number, maxPixels = Infinity): [number, number] {
  const k = Math.min(1, maxEdge / Math.max(w, h), Math.sqrt(maxPixels / (w * h)));
  return k === 1 ? [w, h] : [Math.max(1, Math.floor(w * k)), Math.max(1, Math.floor(h * k))];
}

export const saveName = (name: string) => `${name.replace(/\.[^.]*$/, '') || 'photo'}-mono.jpg`;

function scaled(src: ImageBitmap, w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d', { willReadFrequently: Math.max(w, h) <= SMALL })!;
  if (Math.max(w, h) <= SMALL)
    x.imageSmoothingEnabled = false; // averaging would narrow the tones we measure
  else x.imageSmoothingQuality = 'high';
  x.drawImage(src, 0, 0, w, h);
  return c;
}

export async function decode(blob: Blob, name: string, maxEdge: number): Promise<Photo> {
  let full = await createImageBitmap(blob);
  const [w, h] = fit(full.width, full.height, maxEdge, MAX_PIXELS);
  if (w !== full.width) {
    const c = scaled(full, w, h);
    full.close();
    full = await createImageBitmap(c);
    c.width = c.height = 0; // phones are slow to give canvas memory back
  }
  const small = scaled(full, ...fit(w, h, SMALL));
  const px = small.getContext('2d')!.getImageData(0, 0, small.width, small.height).data;
  return { name, blob, w, h, full, px, pw: small.width, ph: small.height };
}
