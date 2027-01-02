/**
 * All-Rounder's thumb (rounderRev 1, 2 Jan 2027; docs/arcade-standard/allrounder.md, "The controls"): what a touch, a mouse or
 * the keys become before the sim sees them. Presses and lifts go in order, one a tick, and a slide only ever sends where the
 * thumb is now, so nothing waits in a line behind it. The keys drive a thumb of their own, no quicker or surer than a real one.
 * It reads the sim and never writes to it.
 */
import { AR_DO, AR_DOWN, AR_H, AR_HAMMER, AR_HIGH, AR_HM_X, AR_HM_Y, AR_LONG, AR_MOVE, AR_PH, AR_PV_LOCK, AR_SPRINT, AR_UP, AR_VAULT, AR_W, arEvent, arLight, type ArState } from "./allrounder";

export interface ArTouch {
  k: number;
  a: number;
  b: number;
  c: number;
}
const on = (v: number, max: number): number => Math.max(0, Math.min(max, Math.round(v)));
const ARROWS: Readonly<Record<string, readonly [number, number]>> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
/** The keys' thumb: how far round it goes in a tick (radians), and how far it pulls. */
const KEY_TURN = 0.26;
const KEY_PULL = 8;

export function arThumb() {
  const list: ArTouch[] = [];
  let ev = AR_SPRINT;
  let finger: number | null = null;
  // The keys' own thumb.
  const held = new Set<string>();
  let key = false;
  let x = AR_W / 2;
  let y = 480;
  let jump = 0;

  const put = (k: number, px: number, py: number): void => {
    const e = { k, a: on(px, AR_W), b: on(py, AR_H), c: 0 };
    const last = list.at(-1);
    if (last && last.k === AR_MOVE && k !== AR_DOWN) list.pop();
    list.push(e);
  };
  const lift = (): void => {
    if (key) put(AR_UP, x, y);
    key = false;
  };
  const press = (px: number, py: number): void => {
    x = px;
    y = py;
    key = true;
    put(AR_DOWN, x, y);
  };
  /** Which way the held arrows point, or null. */
  const lean = (): readonly [number, number] | null => {
    let dx = 0;
    let dy = 0;
    for (const k of held) {
      dx += ARROWS[k]?.[0] ?? 0;
      dy += ARROWS[k]?.[1] ?? 0;
    }
    const l = Math.hypot(dx, dy);
    return l ? [dx / l, dy / l] : null;
  };

  return {
    /** A finger or the mouse. In the sprint a second finger takes over from the first, for two thumbs in turn. */
    down(id: number, px: number, py: number): boolean {
      if (finger !== null && ev !== AR_SPRINT) return false;
      finger = id;
      key = false;
      held.clear();
      put(AR_DOWN, px, py);
      return true;
    },
    move(id: number, px: number, py: number): void {
      // A tap has nowhere to slide to, and a late slide must never stand between two taps.
      if (finger === id && ev !== AR_SPRINT && ev !== AR_LONG) put(AR_MOVE, px, py);
    },
    up(id: number, px: number, py: number): void {
      if (finger !== id) return;
      finger = null;
      put(AR_UP, px, py);
    },
    /** A key down or up; false for a key the event has no use for. */
    key(kind: "down" | "up", name: string, s: ArState): boolean {
      const arrow = name in ARROWS;
      if (!arrow && name !== " ") return false;
      if (kind === "up") {
        held.delete(name);
        if (key && (name === " " ? ev === AR_SPRINT || ev === AR_LONG : ev === AR_VAULT && !held.size)) lift();
        return true;
      }
      if (held.has(name) || finger !== null) return true;
      held.add(name);
      if (ev === AR_SPRINT || ev === AR_LONG) {
        if (name === " ") press(AR_W / 2, 503);
      } else if (ev === AR_HAMMER && name === " ") lift();
      else if (arrow && !key && s.ph === AR_PH.play) {
        if (ev === AR_HIGH) {
          const l = arLight(s, s.act === AR_DO.set ? 0 : s.ak);
          press(l.x / 16, l.y / 16);
        } else if (ev === AR_HAMMER) press(AR_HM_X + ARROWS[name]![0] * 56, AR_HM_Y + ARROWS[name]![1] * 56);
        else if (ev === AR_VAULT) {
          press(330, name === "ArrowDown" ? 404 : 510);
          // At the box a press of the down key is the whole plant, as quick as a flick of the thumb.
          jump = name === "ArrowDown" && s.k >= s.box - AR_PV_LOCK ? 24 : 0;
        }
      }
      return true;
    },
    /** What the sim hears this tick, if anything. */
    tick(s: ArState): ArTouch | null {
      const now = arEvent(s);
      if (now !== ev || s.ph === AR_PH.hand) {
        // A new event starts with an open hand as far as the keys go.
        if (key && now !== ev) lift();
        ev = now;
      }
      const to = key && !list.length && s.ph === AR_PH.play ? lean() : null;
      if (to && ev === AR_HIGH) {
        const k = s.act === AR_DO.set ? 0 : s.ak;
        const [a, b] = [arLight(s, k), arLight(s, k + 1)];
        const pace = (Math.hypot(b.x - a.x, b.y - a.y) / 16) * 1.04;
        x += to[0] * pace;
        y += to[1] * pace;
        put(AR_MOVE, x, y);
      } else if (to && ev === AR_HAMMER) {
        const at = Math.atan2(y - AR_HM_Y, x - AR_HM_X);
        const want = Math.atan2(to[1], to[0]) - at;
        const turn = Math.atan2(Math.sin(want), Math.cos(want));
        const next = at + Math.max(-KEY_TURN, Math.min(KEY_TURN, turn));
        x = AR_HM_X + 56 * Math.cos(next);
        y = AR_HM_Y + 56 * Math.sin(next);
        put(AR_MOVE, x, y);
      } else if (to && ev === AR_VAULT) {
        const setting = s.act === AR_DO.run && s.k < s.box - AR_PV_LOCK;
        y = on(y + to[1] * (jump || (setting ? 3 : KEY_PULL)), AR_H);
        jump = 0;
        put(AR_MOVE, x, y);
      }
      return list.shift() ?? null;
    },
    clear(): void {
      list.length = 0;
      held.clear();
      finger = null;
      key = false;
    },
  };
}
export type ArThumb = ReturnType<typeof arThumb>;
