import { sample } from './colour';
import { frameOf, toPhoto, turned, type Frame } from './crop';
import { dial, type DialRow } from './dial';
import { GROUPS, SHAPES, START, type Dial, type Look } from './look';
import { decode, saveName, type Photo } from './photo';
import { Renderer, WHOLE, type Scene, type View } from './render';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const app = $('app'),
  stage = $('stage'),
  pic = $('pic'),
  canvas = $<HTMLCanvasElement>('view'),
  spot = $('spot'),
  toast = $('toast');
const undo = $<HTMLButtonElement>('undo'),
  redo = $<HTMLButtonElement>('redo'),
  save = $<HTMLButtonElement>('save'),
  file = $<HTMLInputElement>('file');
const calm = matchMedia('(prefers-reduced-motion:reduce)'),
  wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

let renderer: Renderer,
  photo: Photo | null = null,
  look: Look = { ...START },
  settled = look,
  past: Look[] = [],
  future: Look[] = [];
let tab = 'light',
  frame: Frame;

/* ---- motion: everything on screen is a number gliding to where it should be. at rest, nothing runs ---- */
type Shown = Scene & Record<Dial, number> & { z: number; vx: number; vy: number };
const FINE: Partial<Record<keyof Shown, number>> = {
  colour: 0.003,
  z: 0.002,
  vx: 0.0002,
  vy: 0.0002,
  angle: 0.0002,
  straighten: 0.01,
};
const eye = { z: 1, vx: 0.5, vy: 0.5 }; // how far in, and where
let goal: Shown,
  now: Shown | null = null,
  colour = 0,
  fade = 60,
  running = 0,
  before = 0;
let room: [number, number] = [1, 1],
  dense = 1;

function aim(): void {
  if (!photo) return;
  frame = frameOf(photo.w, photo.h, look);
  look.cx = frame.x / frame.W;
  look.cy = frame.y / frame.H; // so a drag past the edge does not pile up
  const { shape: _s, turn: _t, cx: _x, cy: _y, ...dials } = look;
  goal = { ...dials, x: frame.x, y: frame.y, w: frame.w, h: frame.h, angle: frame.angle, colour, ...eye };
  now ??= { ...goal };
  if (!running) {
    before = performance.now();
    running = requestAnimationFrame(tick);
  }
}
/** follow the finger exactly, with no glide */
function snap(...keys: (keyof Shown)[]): void {
  aim();
  if (now) for (const k of keys) now[k] = goal[k];
}

function tick(time: number): void {
  const dt = clamp(time - before, 1, 100);
  before = time;
  let moving = false;
  for (const k of Object.keys(goal) as (keyof Shown)[]) {
    const d = goal[k] - now![k];
    if (Math.abs(d) <= (FINE[k] ?? 0.1) || calm.matches) now![k] = goal[k];
    else {
      now![k] += d * (1 - Math.exp(-dt / (k === 'colour' ? fade : 55)));
      moving = true;
    }
  }
  paint();
  running = moving ? requestAnimationFrame(tick) : 0;
}

/** the photo's box on screen, and which part of the crop it shows. it grows into the room when zoomed */
function box(s: Shown): { w: number; h: number; view: View } {
  const fit = Math.min(room[0] / s.w, room[1] / s.h) * s.z,
    w = Math.min(room[0], s.w * fit),
    h = Math.min(room[1], s.h * fit);
  const vw = w / (s.w * fit),
    vh = h / (s.h * fit);
  return { w, h, view: { x: clamp(s.vx - vw / 2, 0, 1 - vw), y: clamp(s.vy - vh / 2, 0, 1 - vh), w: vw, h: vh } };
}
function paint(): void {
  if (!now) return;
  const b = box(now),
    w = Math.max(1, Math.round(b.w)),
    h = Math.max(1, Math.round(b.h));
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  renderer.draw(now, look.turn, b.view, Math.round(w * dense), Math.round(h * dense));
  for (const [k, row] of rows) row.show(now[k]);
}

/* ---- edits and undo ---- */
function edit(part: Partial<Look>): void {
  look = { ...look, ...part };
  aim();
}
function settle(): void {
  if (JSON.stringify(look) !== JSON.stringify(settled)) {
    past.push(settled);
    future = [];
  }
  settled = { ...look };
  sync();
}
function sync(): void {
  undo.disabled = !past.length;
  redo.disabled = !future.length;
  document
    .querySelectorAll('[data-shape]')
    .forEach(b => b.setAttribute('aria-checked', String((b as HTMLElement).dataset.shape === look.shape)));
}
function step(from: Look[], to: Look[]): void {
  const next = from.pop();
  if (!next) return;
  to.push(settled);
  const spun = next.turn !== look.turn;
  settled = next;
  look = { ...next };
  home();
  sync();
  if (spun) snap('x', 'y', 'w', 'h', 'angle');
  else aim();
}
function home(): void {
  eye.z = 1;
  eye.vx = eye.vy = 0.5;
}
function rotate(): void {
  const old = canvas.clientHeight;
  home();
  look = { ...look, ...turned(look) };
  snap('x', 'y', 'w', 'h', 'angle', 'z', 'vx', 'vy');
  paint();
  settle();
  if (!calm.matches)
    pic.animate([{ transform: `rotate(-90deg) scale(${old / canvas.clientWidth})` }, { transform: 'none' }], {
      duration: 420,
      easing: 'cubic-bezier(.32,.72,0,1)',
    });
}
function show(original: boolean): void {
  if (!photo || colour === +original) return;
  colour = +original;
  fade = 55;
  $('compare').setAttribute('aria-pressed', String(original));
  aim();
}

/* ---- tools ---- */
const ICONS: Record<string, string> = {
  light:
    '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M18.400 5.600L17 7M7 17l-1.400 1.400"/>',
  tone: '<circle cx="12" cy="12" r="8.500"/><path class="fill" d="M12 3.500a8.500 8.500 0 010 17z"/>',
  colour:
    '<circle cx="12" cy="8.500" r="5"/><circle cx="8.500" cy="14.500" r="5"/><circle cx="15.500" cy="14.500" r="5"/>',
  detail: '<path d="M12 4l8.500 15.500h-17z"/><path class="fill" d="M12 4l8.500 15.500H12z"/>',
  crop: '<path d="M7 2.500V17h14.500M2.500 7H17v14.500"/>',
};
const rows = new Map<Dial, DialRow>(),
  order = Object.keys(GROUPS);
for (const name of order) {
  const t = document.createElement('button'),
    g = document.createElement('div');
  t.innerHTML = `<svg viewBox="0 0 24 24">${ICONS[name]}</svg>${name}`;
  t.id = `tab-${name}`;
  t.setAttribute('role', 'tab');
  t.setAttribute('aria-controls', `group-${name}`);
  t.addEventListener('click', () => choose(name));
  g.id = `group-${name}`;
  g.className = 'group';
  g.setAttribute('role', 'tabpanel');
  g.setAttribute('aria-labelledby', t.id);
  if (name === 'crop') {
    const s = document.createElement('div');
    s.className = 'shapes';
    s.innerHTML =
      Object.keys(SHAPES)
        .map(k => `<button role="radio" data-shape="${k}">${k}</button>`)
        .join('') +
      '<button class="icon" id="turn" aria-label="turn right"><svg viewBox="0 0 24 24"><rect x="4" y="10" width="11" height="10" rx="2"/><path d="M9 5.500h6a4.500 4.500 0 014.500 4.500v3M17 10.500l2.500 2.500 2.500-2.500"/></svg></button>';
    s.addEventListener('click', e => {
      const b = (e.target as Element).closest('button');
      if (b?.id === 'turn') rotate();
      else if (b?.dataset.shape) {
        edit({ shape: b.dataset.shape });
        settle();
      }
    });
    g.append(s);
  }
  for (const [key, min, max] of GROUPS[name]) {
    const row = dial(key, min, max, { value: () => look[key], change: v => edit({ [key]: v }), done: settle });
    rows.set(key, row);
    g.append(row.el);
  }
  $('tabs').append(t);
  $('groups').append(g);
}
function choose(name: string): void {
  tab = app.dataset.tab = name;
  const at = order.indexOf(name);
  order.forEach((n, i) => {
    const g = $(`group-${n}`);
    g.classList.toggle('on', i === at);
    g.classList.toggle('left', i < at);
    $(`tab-${n}`).setAttribute('aria-selected', String(i === at));
  });
  if (name === 'crop') {
    home();
    aim();
  }
}
$('tabs').addEventListener('keydown', e => {
  const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (by) {
    const n = order[(order.indexOf(tab) + by + order.length) % order.length];
    choose(n);
    $(`tab-${n}`).focus();
  }
});

/* ---- touching the photo: hold for the original, pinch or double tap to look closer.
        under colour a drag changes that colour, under crop it moves the photo ---- */
interface Finger {
  x: number;
  y: number;
}
const fingers = new Map<number, Finger>();
let act: {
  kind: 'wait' | 'original' | 'pan' | 'colour' | 'crop' | 'pinch' | 'none';
  x: number;
  y: number;
  at: number;
  far: boolean;
  look: Look;
  eye: typeof eye;
  gap: number;
  hue: keyof typeof HUE | null;
  timer: number;
} | null = null;
const HUE = { reds: 1, yellows: 1, greens: 1, blues: 1 };
let lastTap = { at: 0, x: 0, y: 0 };

const scale = () => Math.min(room[0] / frame.w, room[1] / frame.h) * eye.z; // screen pixels for one photo pixel
function middle(): Finger {
  const r = stage.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
}
function pinned(): void {
  const half = (r: number, s: number) => Math.min(0.5, r / (s * scale()) / 2),
    a = half(room[0], frame.w),
    b = half(room[1], frame.h);
  eye.vx = clamp(eye.vx, a, 1 - a);
  eye.vy = clamp(eye.vy, b, 1 - b);
}
/** look closer, keeping what is under (x, y) where it is */
function closer(to: number, x: number, y: number): void {
  const m = middle(),
    dx = x - m.x,
    dy = y - m.y,
    a = scale(),
    max = Math.max(4, 3 / (scale() / eye.z));
  eye.z = clamp(to, 1, max);
  const b = scale();
  eye.vx += dx / (a * frame.w) - dx / (b * frame.w);
  eye.vy += dy / (a * frame.h) - dy / (b * frame.h);
  pinned();
}
function under(x: number, y: number): [number, number] | null {
  const m = middle(),
    u = eye.vx + (x - m.x) / (scale() * frame.w),
    v = eye.vy + (y - m.y) / (scale() * frame.h);
  return u < 0 || v < 0 || u > 1 || v > 1 ? null : [u, v];
}
const gapOf = () => {
  const [a, b] = [...fingers.values()];
  return { gap: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
};
function stopAct(): void {
  if (act) clearTimeout(act.timer);
  spot.classList.remove('on');
  show(false);
}

stage.addEventListener('pointerdown', e => {
  if (!photo || app.dataset.at !== 'edit' || e.button || fingers.size > 1) return;
  stage.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const base = {
    x: e.clientX,
    y: e.clientY,
    at: e.timeStamp,
    far: false,
    look: { ...look },
    eye: { ...eye },
    gap: 1,
    hue: null,
    timer: 0,
  };
  if (fingers.size === 2) {
    stopAct();
    if (act?.kind === 'colour') {
      look = act.look;
      base.look = { ...look };
      aim();
    }
    const g = gapOf();
    act = { ...base, kind: 'pinch', x: g.x, y: g.y, gap: g.gap, far: true };
    return;
  }
  act = { ...base, kind: tab === 'crop' ? 'crop' : tab === 'colour' ? 'colour' : eye.z > 1.01 ? 'pan' : 'wait' };
  const p = under(e.clientX, e.clientY);
  if (act.kind === 'wait')
    act.timer = window.setTimeout(() => {
      if (act?.kind === 'wait') {
        act.kind = 'original';
        show(true);
      }
    }, 160);
  if (act.kind === 'colour' && p) {
    act.hue = sample(photo.px, photo.pw, photo.ph, ...toPhoto(p[0], p[1], frame, look.turn));
    if (act.hue) {
      const r = pic.getBoundingClientRect();
      spot.style.left = `${e.clientX - r.x}px`;
      spot.style.top = `${e.clientY - r.y}px`;
      spot.classList.add('on');
      rows.get(act.hue)!.el.classList.add('held');
    }
  }
});
stage.addEventListener('pointermove', e => {
  const f = fingers.get(e.pointerId);
  if (!f || !act) return;
  f.x = e.clientX;
  f.y = e.clientY;
  if (act.kind === 'pinch') {
    if (fingers.size < 2) return;
    const g = gapOf(),
      k = g.gap / act.gap;
    if (tab === 'crop') {
      const s = scale();
      edit({
        zoom: clamp(act.look.zoom * k, 100, 400),
        cx: act.look.cx - (g.x - act.x) / s / frame.W,
        cy: act.look.cy - (g.y - act.y) / s / frame.H,
      });
      snap('zoom', 'x', 'y', 'w', 'h');
      return;
    }
    Object.assign(eye, act.eye);
    closer(act.eye.z * k, act.x, act.y);
    eye.vx -= (g.x - act.x) / (scale() * frame.w);
    eye.vy -= (g.y - act.y) / (scale() * frame.h);
    pinned();
    return snap('z', 'vx', 'vy');
  }
  const dx = e.clientX - act.x,
    dy = e.clientY - act.y;
  if (!act.far && Math.hypot(dx, dy) < 6) return;
  if (!act.far && act.kind === 'wait') {
    clearTimeout(act.timer);
    act.kind = 'none';
  }
  act.far = true;
  if (act.kind === 'pan') {
    eye.vx = act.eye.vx - dx / (scale() * frame.w);
    eye.vy = act.eye.vy - dy / (scale() * frame.h);
    pinned();
    snap('vx', 'vy');
  }
  if (act.kind === 'crop') {
    const s = scale();
    edit({ cx: act.look.cx - dx / s / frame.W, cy: act.look.cy - dy / s / frame.H });
    snap('x', 'y');
  }
  if (act.kind === 'colour' && act.hue) edit({ [act.hue]: Math.round(clamp(act.look[act.hue] - dy / 1.8, -100, 100)) });
});
const lift = (e: PointerEvent) => {
  if (!fingers.delete(e.pointerId) || !act) return;
  if (act.kind === 'pinch' && fingers.size) return; // the other finger is still down: do nothing until it lifts
  if (act.hue) rows.get(act.hue)!.el.classList.remove('held');
  stopAct();
  const tap = !act.far && e.type === 'pointerup' && e.timeStamp - act.at < 260;
  act = null;
  settle();
  if (!tap) return;
  if (
    tab !== 'crop' &&
    e.timeStamp - lastTap.at < 320 &&
    Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30
  ) {
    if (eye.z > 1.01) home();
    else closer(3, e.clientX, e.clientY);
    aim();
    lastTap.at = 0;
  } else lastTap = { at: e.timeStamp, x: e.clientX, y: e.clientY };
};
stage.addEventListener('pointerup', lift);
stage.addEventListener('pointercancel', lift);
let wheeling = 0;
stage.addEventListener(
  'wheel',
  e => {
    e.preventDefault();
    if (!photo || app.dataset.at !== 'edit') return;
    const k = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002));
    if (tab === 'crop') {
      edit({ zoom: clamp(look.zoom * k, 100, 400) });
      clearTimeout(wheeling);
      wheeling = window.setTimeout(settle, 250);
    } else {
      closer(eye.z * k, e.clientX, e.clientY);
      aim();
    }
  },
  { passive: false },
);

/* ---- open and save ---- */
let telling = 0;
function tell(text: string): void {
  toast.textContent = text;
  toast.classList.add('on');
  clearTimeout(telling);
  telling = window.setTimeout(() => toast.classList.remove('on'), 2000);
}

let turnOf = 0;
async function open(blob: Blob, name: string): Promise<void> {
  const ticket = ++turnOf,
    body = document.body.classList;
  body.add('busy');
  let next: Photo;
  try {
    [next] = await Promise.all([decode(blob, name, renderer.maxEdge), wait(calm.matches ? 0 : 260)]);
  } catch {
    if (ticket === turnOf) {
      body.remove('busy');
      tell("this photo can't be opened");
    }
    return;
  }
  if (ticket !== turnOf) {
    next.full?.close();
    return;
  }
  photo = next;
  look = { ...START };
  settled = { ...look };
  past = [];
  future = [];
  now = null;
  colour = 1;
  app.dataset.at = 'edit';
  body.add('editing');
  choose('light');
  renderer.load(next);
  home();
  measure();
  sync();
  body.remove('busy');
  await wait(420);
  if (ticket === turnOf) {
    colour = 0;
    fade = 260;
    aim();
  } // the colour drains away
}
const ask = () => file.click();
$('open').addEventListener('click', ask);
$('choose').addEventListener('click', ask);
file.addEventListener('change', () => {
  const f = file.files?.[0];
  file.value = '';
  if (f) void open(f, f.name);
});
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => {
  e.preventDefault();
  const f = e.dataTransfer?.files[0];
  if (f) void open(f, f.name);
});
addEventListener('paste', e => {
  const f = [...(e.clipboardData?.files ?? [])].find(x => x.type.startsWith('image/'));
  if (f) void open(f, f.name);
});

undo.addEventListener('click', () => step(past, future));
redo.addEventListener('click', () => step(future, past));
addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && app.dataset.at === 'edit') {
    e.preventDefault();
    if (e.shiftKey) step(future, past);
    else step(past, future);
  }
});
const compare = $('compare');
compare.addEventListener('pointerdown', () => show(true));
compare.addEventListener('contextmenu', e => e.preventDefault());
for (const t of ['pointerup', 'pointercancel', 'blur'])
  addEventListener(t, () => compare.ariaPressed === 'true' && show(false));
compare.addEventListener('keydown', e => {
  if (e.key === ' ' || e.key === 'Enter') show(true);
});
compare.addEventListener('keyup', () => show(false));

async function saveOnDesktop(photo: Blob, name: string): Promise<void> {
  const token = document.querySelector<HTMLMetaElement>('meta[name=token]')!.content;
  const headers = { 'X-Mono-Token': token, 'X-Mono-Name': encodeURIComponent(name) };
  const status = await fetch('/save', { method: 'POST', headers, body: photo })
    .then(async r => (await r.json()).status)
    .catch(() => 'error');
  if (status === 'saved') tell('saved');
  if (status === 'error') tell("this photo couldn't be saved");
}

save.addEventListener('click', () => {
  if (!photo) return;
  save.disabled = true;
  const name = saveName(photo.name);
  renderer.draw(
    { ...goal, colour: 0 },
    look.turn,
    WHOLE,
    Math.max(1, Math.round(frame.w)),
    Math.max(1, Math.round(frame.h)),
  );
  canvas.toBlob(
    async blob => {
      save.disabled = false;
      if (!blob) return tell("this photo couldn't be saved");
      if (import.meta.env.MODE === 'offline') return saveOnDesktop(blob, name);
      const out = new File([blob], name, { type: 'image/jpeg' });
      if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [out] })) {
        try {
          return await navigator.share({ files: [out] });
        } catch (e) {
          if ((e as Error).name === 'AbortError') return;
        }
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(out);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
      tell('saved');
    },
    'image/jpeg',
    0.95,
  );
  paint();
});

/* ---- start ---- */
function measure(): void {
  room = [Math.max(1, stage.clientWidth), Math.max(1, stage.clientHeight)];
  dense = Math.min(devicePixelRatio || 1, 2);
  if (photo) {
    aim();
    paint();
  }
}

async function begin(): Promise<void> {
  const played = wait(calm.matches ? 300 : 2000);
  choose('light');
  try {
    renderer = new Renderer(canvas);
  } catch {
    await played;
    document.querySelector('#splash p')!.textContent =
      import.meta.env.MODE === 'offline' ? "mono can't use this computer's graphics" : 'mono needs a newer browser';
    return;
  }
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', async () => {
    renderer.start();
    if (!photo) return;
    photo.full = (await decode(photo.blob, photo.name, renderer.maxEdge)).full;
    renderer.load(photo);
    aim();
    paint();
  });
  new ResizeObserver(measure).observe(stage);
  await Promise.all([played, document.fonts.ready]);
  document.body.classList.add('ready');
}
void begin();
