# mono

<img src="online/public/logo.svg" width="56" alt="mono">

a black and white photo editor for the browser, on phone and desktop. your photos never leave your device.

open it at [monoprint.pages.dev](https://monoprint.pages.dev)

## what it does

every photo opens in black and white, already toned. from there:

| tools | |
|---|---|
| light | exposure, highlights, shadows |
| tone | contrast, whites, blacks |
| colour | how light the reds, yellows, greens and blues become |
| detail | sharpness, clarity, grain, vignette |
| crop | shapes, turn, straighten, zoom |

- hold the photo to see the original
- pinch, scroll or double tap to look closer
- under colour, touch the photo and drag up or down to change that colour
- double tap a slider to reset it
- arrow keys move a slider, ctrl+z undoes, ctrl+shift+z redoes

## privacy

there is no server, account or tracking. photos are opened, edited and saved in the browser, and saved photos carry no location or camera data. the page's security headers block it from connecting to anywhere else.

## run

needs node 22.12 or newer.

```bash
git clone https://github.com/xaocaf/mono.git
cd mono/online
npm install
npm run dev
```

## build

```bash
npm run build      # type check, then dist/
npm run preview    # the build, with the live security headers
```

`dist/` is only static files, so it can be hosted anywhere. on cloudflare pages the headers in `public/_headers` are applied for you.

## how it works

typescript and webgl2, with no framework and nothing to install at runtime. each photo's tones are matched to a reference curve, then your edits are added, all in one shader. it draws only when something changes.

| file | about |
|---|---|
| [`grade.ts`](online/src/grade.ts), [`curve.ts`](online/src/curve.ts) | the black and white tones |
| [`colour.ts`](online/src/colour.ts) | how light each colour becomes |
| [`crop.ts`](online/src/crop.ts) | shapes, turning and straightening |
| [`render.ts`](online/src/render.ts) | drawing with webgl |
| [`main.ts`](online/src/main.ts), [`dial.ts`](online/src/dial.ts) | the interface |

## limits

- photos above 16.7 megapixels are saved smaller
- heic files open only in browsers that support them, like safari
- refreshing the page forgets the photo

an offline desktop version is planned.

## license

MIT, see [`LICENSE`](LICENSE). use it, change it, share it.

## author

[@xaocaf](https://xaocaf.github.io)
