import { START, type Dial } from './look';

export interface DialRow {
  el: HTMLElement;
  show: (v: number) => void;
}
interface Hooks {
  value: () => number;
  change: (v: number) => void;
  done: () => void;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const words = (k: Dial, v: number) =>
  (k === 'zoom' ? `${(v / 100).toFixed(1)}×` : k === 'straighten' ? `${v.toFixed(1)}°` : String(Math.round(v))).replace(
    /^-(0(\.0)?)(?=°|$)/,
    '$1',
  );

/** one slider. a finger drags from where it lands, so the value never jumps; a mouse goes to where it clicks.
 *  it catches lightly on the starting value, and a double tap goes back there */
export function dial(key: Dial, min: number, max: number, on: Hooks): DialRow {
  const el = document.createElement('div'),
    home = START[key],
    span = max - min,
    unit = key === 'straighten' ? 0.1 : 1;
  el.className = 'dial';
  el.tabIndex = 0;
  el.setAttribute('role', 'slider');
  el.setAttribute('aria-label', key);
  el.setAttribute('aria-valuemin', String(min));
  el.setAttribute('aria-valuemax', String(max));
  el.innerHTML = `<span>${key}</span><div class="rail"><i></i><b></b></div><output></output>`;
  const rail = el.querySelector<HTMLElement>('.rail')!,
    fill = rail.querySelector('i')!,
    knob = rail.querySelector('b')!,
    out = el.querySelector('output')!;
  const place = (v: number) => clamp((v - min) / span, 0, 1),
    zero = place(clamp(0, min, max));

  const move = (raw: number) =>
    on.change(clamp(Math.abs(raw - home) < span * 0.018 ? home : Math.round(raw / unit) * unit, min, max));
  let from: { id: number; x: number; v: number } | null = null,
    tapped = 0;
  el.addEventListener('pointerdown', e => {
    if (from || e.button) return;
    const r = rail.getBoundingClientRect();
    let v = on.value();
    if (
      e.pointerType === 'mouse' &&
      e.clientX >= r.left - 9 &&
      e.clientX <= r.right + 9 &&
      Math.abs(e.clientX - (r.left + place(v) * r.width)) > 12
    ) {
      v = min + clamp((e.clientX - r.left) / r.width, 0, 1) * span;
      move(v);
    }
    from = { id: e.pointerId, x: e.clientX, v };
    el.setPointerCapture(e.pointerId);
    el.classList.add('held');
  });
  el.addEventListener('pointermove', e => {
    if (from?.id === e.pointerId && e.clientX !== from.x)
      move(from.v + ((e.clientX - from.x) / rail.clientWidth) * span);
  });
  const end = (e: PointerEvent) => {
    if (from?.id !== e.pointerId) return;
    const still = Math.abs(e.clientX - from.x) < 6;
    from = null;
    el.classList.remove('held');
    if (still && e.timeStamp - tapped < 320) {
      on.change(home);
      tapped = 0;
    } else tapped = still ? e.timeStamp : 0;
    on.done();
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('keydown', e => {
    const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 }[e.key],
      to = { Home: min, End: max, Backspace: home, Delete: home }[e.key];
    if (by === undefined && to === undefined) return;
    e.preventDefault();
    on.change(clamp(to ?? on.value() + by! * (e.shiftKey ? 10 : 1) * unit, min, max));
    on.done();
  });

  let last = NaN;
  return {
    el,
    show(v) {
      if (v === last) return;
      last = v;
      const p = place(v);
      knob.style.left = `${p * 100}%`;
      fill.style.left = `${Math.min(p, zero) * 100}%`;
      fill.style.width = `${Math.abs(p - zero) * 100}%`;
      const text = words(key, v);
      if (out.textContent !== text) {
        out.textContent = text;
        el.setAttribute('aria-valuenow', String(Math.round(v * 10) / 10));
        el.setAttribute('aria-valuetext', text);
      }
    },
  };
}
