// Independent single-attempt control. No seed-specific settings and no saved routes.
import {
  HOVER_DISC_X,
  HOVER_FIRST_X,
  HOVER_GRAVITY,
  HOVER_IMPULSE,
  HOVER_TERMINAL,
  HOVER_SPACING,
  HOVER_PILLAR_W,
  hoverGapTop,
  hoverGameFor,
  hoverScrollOf,
  hoverBottom,
  type HoverState,
} from "../../../src/lib/arcade/hover";
import { PROFILES } from "../../../scripts/arcade-skill-bands/human";
import { courses, grade, type Course } from "./trials";
const F = 256;
type Door = { lo: number; hi: number; move?: (t: number) => number };
type Profile =
  | "average"
  | "good"
  | "great"
  | "near"
  | "elite"
  | "precise"
  | "delay"
  | "jitter"
  | "slow"
  | "narrow"
  | "thin"
  | "wide";
const a = new Int32Array(2048 * 5),
  b = new Int32Array(a.length),
  index = new Int32Array(65536),
  stamp = new Int32Array(index.length);
let epoch = 0;
function profileKey(y: number, v: number, limit: number) {
  return limit === 192 || limit === 768
    ? (y >> 10) * 64 + Math.floor((v - HOVER_IMPULSE) / HOVER_GRAVITY)
    : (y >> 12) * 64 + Math.floor((v - HOVER_IMPULSE) / (3 * HOVER_GRAVITY));
}
// Replan on new delayed observations or after executing a tap. Search through
// the visible gate and prepare for the time of the following observation.
// A node carries y, velocity, cooldown, path value and time of first tap.
function choose(s: HoverState, last: number, doors: Door[], limit: number) {
  const g = s.gates,
    x = HOVER_FIRST_X + g * HOVER_SPACING - s.distance,
    r = s.discR!,
    speed = hoverScrollOf(s, g);
  const first = Math.max(1, Math.floor((x - HOVER_DISC_X - r) / speed) + 1);
  const clear = Math.max(0, Math.ceil((x + HOVER_PILLAR_W - HOVER_DISC_X + r) / speed) - 1);
  const next =
    clear + Math.ceil((x + HOVER_SPACING - 359 * F - clear * speed) / hoverScrollOf(s, g + 1)) + 15;
  const visible = doors.length > 0;
  const until = Math.min(
    3600 - s.tick,
    visible ? next : Math.max(8, Math.min(80, Math.ceil((x - 359 * F) / speed) + 15)),
  );
  let prev = a,
    out = b,
    n = 1;
  prev.set([s.y, s.vy, Math.min(9, s.tick + 1 - last), 0, 0]);
  const bottom = hoverBottom(s);
  for (let k = 1; k <= until; k++) {
    const crossing = visible && k >= first && k <= clear;
    const openings = crossing
      ? doors.map((z) => {
          const off = z.move?.(s.tick + k) ?? 0;
          return [z.lo + off + r, z.hi + off - r] as const;
        })
      : [];
    let m = 0;
    epoch++;
    for (let j = 0; j < 5 * n; j += 5) {
      for (let tap = 0; tap <= (prev[j + 2]! >= 9 ? 1 : 0); tap++) {
        const v = tap ? HOVER_IMPULSE : Math.min(HOVER_TERMINAL, prev[j + 1]! + HOVER_GRAVITY);
        const y = prev[j]! + v;
        if (y <= r || y >= bottom - r) continue;
        let value = prev[j + 3]! - tap * 10;
        if (crossing) {
          let space = -Infinity;
          for (const [lo, hi] of openings) space = Math.max(space, Math.min(y - lo, hi - y));
          // Prefer clearance throughout contact. When a hit is unavoidable,
          // aim to keep flying after the shield breaks.
          value += space < 0 ? -5000 + Math.floor(space / 64) : Math.min(40, space >> 7);
        }
        const key = profileKey(y, v, limit);
        if (stamp[key] !== epoch) {
          stamp[key] = epoch;
          index[key] = 5 * m++;
        } else if (out[index[key]! + 3]! >= value) continue;
        const u = index[key]!;
        out[u] = y;
        out[u + 1] = v;
        out[u + 2] = tap ? 1 : Math.min(9, prev[j + 2]! + 1);
        out[u + 3] = value;
        out[u + 4] = prev[j + 4]! || (tap ? k : 0);
      }
    }
    if (!m) return s.vy > 0 ? s.tick + 1 : Infinity;
    if (m > limit) {
      let acc = limit === 192 && process.env["FRONT"] !== "first" ? 0 : m - 1,
        count = 0;
      for (let i = 0; i < m; i++) {
        acc += limit;
        if (acc >= m) {
          acc -= m;
          for (let j = 0; j < 5; j++) out[count++] = out[i * 5 + j]!;
        }
      }
      m = limit;
    }
    n = m;
    const tmp = prev;
    prev = out;
    out = tmp;
  }
  let best = -Infinity,
    due = 0;
  for (let i = 0; i < n * 5; i += 5) {
    const value =
      prev[i + 3]! - Math.abs(prev[i]! / F - 334) - 12 * Math.abs(prev[i + 1]! / F - 4.5);
    if (value > best) {
      best = value;
      due = prev[i + 4]!;
    }
  }
  return due ? s.tick + due : Infinity;
}
function run(c: Course, profile: Profile, rep: number) {
  const game = hoverGameFor(15, c.level);
  const control = ["precise", "narrow", "slow", "thin", "wide", "jitter", "delay"].includes(
    profile,
  );
  const p = control ? PROFILES.average : PROFILES[profile as keyof typeof PROFILES];
  const lagged = !control || profile === "delay",
    noisy = !control || profile === "jitter";
  let rng = (c.seed ^ Math.imul(0x9e3779b1, rep)) >>> 0;
  const random = () => (rng = (Math.imul(1664525, rng) + 1013904223) >>> 0) / 4294967296;
  const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  let s = game.init(c.seed),
    gate = -1,
    lag = 15,
    due = Infinity,
    last = -100,
    planned = -100;
  const history = [s],
    taps: number[] = [];
  const seen = new Map<number, Door>();
  while (!game.isOver(s)) {
    let changed = false;
    if (s.gates !== gate) {
      gate = s.gates;
      seen.clear();
      changed = true;
      lag = lagged
        ? Math.max(
            15,
            Math.ceil(
              0.06 *
                (p.reactionMs[0] +
                  normal() * p.reactionMs[1] +
                  (random() < p.lapse ? 150 + 300 * random() : 0)),
            ),
          )
        : profile === "slow"
          ? 21
          : 15;
    }
    const old = history[s.tick - lag],
      pillar = old?.pillars[gate];
    if (old && pillar) {
      const x = (pillar.x0 - old.distance) / F;
      if (x > 32 && x < 359) {
        const top = Math.max(0, Math.min(221 * F, old.y - 253 * F)),
          ceiling = top + (x > 180 ? 54 : 32) * F;
        const record = (i: number, y: number | undefined, h: number | undefined) => {
          if (y === undefined || h === undefined || seen.get(i)?.move) return;
          const lo = Math.max(ceiling, y),
            hi = Math.min(top + 506 * F, y + h);
          if (hi - lo < 30 * F) return;
          const before = seen.get(i);
          const motion =
            i === 0 &&
            pillar.movePhase !== undefined &&
            x + 23 < 359 &&
            y - 6 * F >= ceiling &&
            y + h + 6 * F <= top + 506 * F &&
            (pillar.gapTop - 42 * F >= ceiling || pillar.gapTop + h + 40 * F <= top + 506 * F);
          if (!before || motion || hi - lo > before.hi - before.lo) {
            changed = true;
            seen.set(i, motion ? { lo, hi, move: (t) => hoverGapTop(pillar, t) - y } : { lo, hi });
          }
        };
        record(0, hoverGapTop(pillar, old.tick), pillar.gapH);
        record(1, pillar.gap2Top, pillar.gap2H);
        record(2, pillar.tightTop, pillar.tightH);
      }
    }
    if (due > s.tick + 5 && (changed || s.tick - planned >= 22)) {
      const intended = choose(
        s,
        last,
        [...seen.values()],
        profile === "thin"
          ? 192
          : process.env["WIDE"] === "1" || profile === "wide"
            ? 768
            : profile === "narrow"
              ? 64
              : 512,
      );
      const jitter = noisy
        ? Math.round(normal() * p.timingSdMs * 0.06) + (random() < p.mistake ? 6 : 0)
        : 0;
      due = Math.max(last + 9, s.tick + 1, intended + jitter);
      planned = s.tick;
    }
    const tap = s.tick + 1 === due;
    if (tap) {
      last = due;
      taps.push(last);
      due = Infinity;
      planned = -100;
    }
    s = game.step(s, tap);
    history.push(s);
  }
  const result = grade(c, taps);
  console.log(
    [
      profile,
      rep,
      c.level,
      c.seed,
      +c.current,
      result.score,
      result.end,
      result.gates,
      +result.alive,
      +result.perfect,
      result.breaks,
    ].join(","),
  );
}
const profile = process.argv[2] as Profile;
for (let rep = 1; rep <= Number(process.argv[3] ?? 1); rep++)
  for (const c of courses) run(c, profile, rep);
