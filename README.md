# mono

<img src="online/public/logo.svg" width="56" alt="mono">

a black and white photo editor for phone and desktop. your photos never leave your device.

open it at [monoprint.pages.dev](https://monoprint.pages.dev), or run it on your computer.

| part | what it is | folder |
|---|---|---|
| online | web app (typescript and webgl2) | [`online/`](online) |
| offline | desktop app (python and pywebview) | [`offline/`](offline) |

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

there is no account or tracking. photos are opened, edited and saved on your device, and saved photos carry no location or camera data. security headers block the page from connecting to anywhere else.

## run

```bash
git clone https://github.com/xaocaf/mono.git
```

the desktop app needs python 3.10 or newer:

```bash
cd mono/offline
python3 -m venv env
env/bin/pip install -r requirements.txt
env/bin/python main.py
```

the web app needs node 22.12 or newer:

```bash
cd mono/online
npm install
npm run dev
```

## build

```bash
npm run build      # type check, then dist/
npm run preview    # the build, with the live security headers
npm run offline    # updates the desktop app in offline/gui
```

`dist/` is only static files, so it can be hosted anywhere. on cloudflare pages the headers in `public/_headers` are applied for you.

## how it works

typescript and webgl2, with no framework. each photo's tones are matched to a reference curve, then your edits are added, all in one shader. it draws only when something changes.

| file | about |
|---|---|
| [`grade.ts`](online/src/grade.ts), [`curve.ts`](online/src/curve.ts) | the black and white tones |
| [`colour.ts`](online/src/colour.ts) | how light each colour becomes |
| [`crop.ts`](online/src/crop.ts) | shapes, turning and straightening |
| [`render.ts`](online/src/render.ts) | drawing with webgl |
| [`main.ts`](online/src/main.ts), [`dial.ts`](online/src/dial.ts) | the interface |
| [`main.py`](offline/main.py) | the desktop window and saving |

## limits

- photos above 16.7 megapixels are saved smaller
- heic files open only in browsers that support them, like safari
- refreshing or closing forgets the photo

## license

MIT, see [`LICENSE`](LICENSE). use it, change it, share it.

## author

[@xaocaf](https://xaocaf.github.io)
