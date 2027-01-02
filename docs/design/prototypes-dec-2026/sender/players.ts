/**
 * Made-up players for the Return to Sender prototype (31 Dec 2026). They play the same rules as the page (sim.js).
 *   bun players.ts                 three strengths on every level
 *   bun players.ts --ways          the ways of doing the blink, side by side
 *   bun players.ts --seeds=60      how many skies each
 *
 * A made-up player watches the sky, picks a place for the well, and decides when to blink. What makes it weak or strong is how far
 * its thumb is from the moment it meant, how well it leads a moving ship, how long it takes to notice which missile is next, how
 * often it trusts the blink instead of throwing the lot, and how often it mixes up the colours. These numbers are guesses about
 * people, not measurements of anyone.
 */
import "./sim.js";
const S = (globalThis as any).Sender;
const W = S.W;

export interface Player {
  name: string;
  /** How far the thumb lands from the moment it meant, ticks (one is 17 ms). */
  timing: number;
  /** How far off the place for the well is, px. */
  place: number;
  /** Ticks to notice something new. */
  notice: number;
  /** Share of a moving ship's lead it allows for. */
  lead: number;
  /** How often it blinks, rather than lifting and throwing everything. */
  blink: number;
  /** How often it aims at the wrong ship. */
  mix: number;
  /** Swings the extra laps when a ship is armoured. */
  power: number;
  /** How long its thumb is off in a blink, ticks, and how much that varies. */
  off: number;
  offVary: number;
  /** How often it waits for the whole volley before it sends the first. */
  gather: number;
}
export const PLAYERS: Player[] = [
  { name: "Weak", timing: 7, place: 34, notice: 24, lead: 0.15, blink: 0.45, mix: 0.2, power: 0.2, off: 8.5, offVary: 3, gather: 0.4 },
  { name: "Average", timing: 4, place: 20, notice: 17, lead: 0.55, blink: 0.8, mix: 0.08, power: 0.6, off: 7, offVary: 2.2, gather: 0.7 },
  { name: "Strong", timing: 1.8, place: 9, notice: 12, lead: 0.92, blink: 0.98, mix: 0.02, power: 0.95, off: 6, offVary: 1.5, gather: 0.9 },
];

function rng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { next, normal: () => Math.sqrt(-2 * Math.log(next() + 1e-9)) * Math.cos(Math.PI * 2 * next()) };
}

/** Where the well should wait for what is falling: the place and height that reaches the most of it, the lower the later. */
function placeFor(s: any): { x: number; y: number; n: number; when: number } | null {
  if (!s.falling.length) return null;
  let best: any = null;
  for (let y = 380; y <= 620; y += 30)
    for (let x = 70; x <= W - 70; x += 20) {
      const times: number[] = [];
      for (const m of s.falling) {
        if (m.loose || m.y > y + 60) continue;
        const vy = Math.sin(m.a) * m.v;
        const t = (y - m.y) / vy;
        if (t < 4) continue;
        const at = m.x + Math.cos(m.a) * m.v * t;
        if (Math.abs(at - x) < 84) times.push(t);
      }
      if (!times.length) continue;
      const v = times.length * 100 - Math.abs(y - 470) * 0.15 - Math.abs(x - W / 2) * 0.05 - Math.min(...times) * 0.05;
      if (!best || v > best.v) best = { v, x, y, n: times.length, when: Math.min(...times) };
    }
  return best;
}

/**
 * When to let the front missile go: runs its swing on and finds the tick where the line meets the ship it means to hit. `lead` is
 * how much of the ship's own movement it allows for.
 */
function whenFor(s: any, m: any, ship: any, lead: number, from: number, minLaps: number): number | null {
  const w = s.well;
  let { th, r, om, swept } = m;
  const lane = S.LANES[0];
  let was: number | null = null;
  const left = s.o.hold - w.strain;
  for (let t = 1; t < left; t++) {
    const laps = swept / S.TAU;
    om += (w.dir * S.pace(laps) - om) * 0.14;
    th += om;
    if (om * w.dir > 0) swept += Math.abs(om);
    r += (lane - r) * 0.1;
    const x = w.x + Math.cos(th) * r;
    const y = w.y + Math.sin(th) * r;
    const v = S.throwSpeed(laps);
    const now = S.shipAt(ship.plan, s.t + t);
    let to = now;
    for (let i = 0; i < 2; i++) to = S.shipAt(ship.plan, s.t + t + Math.hypot(to.x - x, to.y - y) / v);
    const tx = now.x + (to.x - now.x) * lead;
    const ty = now.y + (to.y - now.y) * lead;
    const off = S.wrap(Math.atan2(ty - y, tx - x) - (th + (w.dir * Math.PI) / 2));
    if (t >= from && swept > 1.4 && laps >= minLaps && was !== null && Math.abs(off) < 0.6 && was * off <= 0) return t;
    was = off;
  }
  return null;
}

export interface Run { score: number; returned: number; sunk: number; ships: number; full: number; best: number; ended: number; t: number; fumbled: number; blinks: number; laps: number[]; domes: number }

export function play(seed: number, level: string, p: Player, feel?: any, log?: [number, any[]][]): Run {
  const s = S.init(seed, level, feel);
  const r = rng(seed * 7919 + p.timing * 1000 + 17);
  let press = false;
  let pos = { x: 0, y: 0 };
  let front = -1;
  let plan: { at: number; blink: boolean } | null = null;
  let back = 0;
  let sawAt = 0;
  let waitTill = 0;
  let gatherThis = true;
  let fumbled = 0;
  let lastWell = -1;
  let aimAt = 0;
  const laps = [0, 0, 0, 0];
  while (!s.ended) {
    const ev: any[] = [];
    if (back && s.t >= back) {
      // The thumb comes back down, not quite where it left.
      ev.push({ k: "down", x: pos.x + r.normal() * 8, y: pos.y + r.normal() * 8 });
      press = true;
      back = 0;
      if (!s.well) fumbled++;
    }
    if (!press && !back && s.t >= waitTill && !s.well) {
      const at = placeFor(s);
      if (at && at.when < 70) {
        if (!aimAt) aimAt = s.t + p.notice;
        if (s.t >= aimAt) {
          pos = { x: at.x + r.normal() * p.place, y: at.y + r.normal() * p.place };
          ev.push({ k: "down", ...pos });
          press = true;
          plan = null;
          front = -1;
          aimAt = 0;
          gatherThis = r.next() < p.gather;
        }
      }
    } else if (press && s.well && !s.well.off) {
      const w = s.well;
      if (w.id !== lastWell) {
        lastWell = w.id;
        front = -1;
      }
      const held = s.held;
      // Drag to sweep up what is about to pass by, as far as it can judge.
      const coming = s.falling.filter((m: any) => !m.loose && m.y < w.y + 40 && w.y - m.y < 170);
      if (!held.length || coming.length) {
        const m = coming.sort((a: any, b: any) => b.y - a.y)[0];
        if (m && s.t % 6 === 0) {
          const t = Math.max(0, (w.y - m.y) / (Math.sin(m.a) * m.v));
          const at = m.x + Math.cos(m.a) * m.v * t;
          const need = at - w.x;
          if (Math.abs(need) > 62) {
            pos.x += Math.sign(need) * Math.min(26, Math.abs(need) - 55) * (p.place < 25 ? 1 : 0.4);
            ev.push({ k: "move", ...pos });
          }
        }
      }
      if (!held.length && !s.falling.some((m: any) => m.y < w.y + 80)) {
        ev.push({ k: "up", ...pos });
        press = false;
        waitTill = s.t + 6;
      }
      const f = S.frontOf(s) ?? held[0];
      if (f && f.id !== front) {
        front = f.id;
        sawAt = s.t;
        plan = null;
      }
      const wait = gatherThis && coming.length && w.strain < s.o.hold * 0.45;
      if (f && !plan && S.ready(f) && s.t - sawAt >= p.notice && !wait) {
        let ship = S.shipOf(s, f.colour);
        if (!ship || r.next() < p.mix) ship = s.ships.filter((q: any) => !q.armour)[0] ?? ship ?? s.ships[0];
        if (ship) {
          const strong = ship.armour && r.next() < p.power ? S.HEAVY_LAPS : 0;
          const lead = Math.max(0, Math.min(1.1, p.lead + r.normal() * (1 - p.lead) * 0.25));
          const t = whenFor(s, f, ship, lead, 5, strong) ?? whenFor(s, f, ship, lead, 5, 0);
          // When the front one leaves only once the thumb is back and is still swinging meanwhile, it learns to blink that much sooner.
          const early = feel?.leave === "wait" && feel.hang === 1 ? p.off : 0;
          if (t !== null) plan = { at: s.t + Math.max(1, Math.round(t - early + r.normal() * p.timing)), blink: r.next() < p.blink };
          else plan = { at: s.t + Math.max(1, Math.round(s.o.hold - w.strain - 12)), blink: false };
        } else if (!s.ships.length) plan = { at: s.t + 20, blink: false };
      }
      if (plan && s.t >= plan.at) {
        const g = S.frontOf(s);
        if (g) laps[Math.min(3, Math.floor(S.laps(g)))]!++;
        ev.push({ k: "up", ...pos });
        press = false;
        if ((held.length > 1 || coming.length) && plan.blink) back = s.t + Math.max(3, Math.round(p.off + r.normal() * p.offVary));
        else waitTill = s.t + 14;
        plan = null;
      }
    } else if (press && !s.well && s.press?.used) {
      // It snapped.
      ev.push({ k: "up", ...pos });
      press = false;
      waitTill = s.t + p.notice;
    }
    if (log && ev.length) log.push([s.t, ev]);
    S.step(s, ev);
  }
  return { score: S.score(s), returned: s.returned, sunk: s.sunk, ships: s.plan.ships, full: s.full, best: s.best, ended: s.ended, t: s.t, fumbled, blinks: s.blinks.length, laps, domes: s.domes[0] + s.domes[1] + s.domes[2] };
}

const mid = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)]!;
const at = (v: number[], q: number) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * q))]!;
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;

if (import.meta.main) {
  const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d;
  const n = Number(arg("seeds", "60"));
  const only = arg("level", "");
  const seeds = Array.from({ length: n }, (_, i) => 1000 + i * 37);
  const levels = Object.keys(S.LEVELS).filter((l) => !only || l === only);
  if (process.argv.includes("--window")) {
    // How long the moment lasts: the ticks in one pass where a blink sends the front missile home, for a gunship overhead.
    console.log("level | half a lap | one and a half | three laps   (milliseconds)");
    for (const l of levels) {
      const row = [0.5, 1.5, 3].map((laps) => {
        const all: number[] = [];
        for (let q = 0; q < 40; q++) {
          const s = S.init(q, l);
          s.t = 100 + q * 31;
          const plan = { ...s.plan.waves[0][q % s.plan.waves[0].length], y: 140 };
          s.ships = [{ id: 1, kind: "gun", plan, ...S.shipAt(plan, s.t) }];
          s.well = { id: 2, x: 150 + (q % 7) * 15, y: 480, dir: q % 2 ? 1 : -1, off: 0, strain: 0 };
          const step = 0.004;
          let home = 0;
          for (let th = 0; th < S.TAU; th += step) {
            const m = { colour: plan.colour, big: false, th, r: S.LANES[0], swept: laps * S.TAU, x: s.well.x + Math.cos(th) * S.LANES[0], y: s.well.y + Math.sin(th) * S.LANES[0] };
            if (S.aim(s, m).home) home += step;
          }
          all.push((home / S.pace(laps)) * (1000 / 60));
        }
        return Math.round(mean(all));
      });
      console.log(`${l} | ${row.join(" | ")}`);
    }
  } else if (process.argv.includes("--ways")) {
    const ways: [string, any][] = [
      ["Front goes on the lift, rest hang (built)", {}],
      ["Front goes on the lift, rest swing on", { hang: 1 }],
      ["Nothing goes until the thumb is back, all hang", { leave: "wait" }],
      ["Nothing goes until the thumb is back, all swing on", { leave: "wait", hang: 1 }],
      ["Next is whichever lines up soonest", { front: "lined" }],
      ["Blink up to 100 ms", { blink: 6 }],
      ["Blink up to 150 ms", { blink: 9 }],
      ["Blink up to 250 ms", { blink: 15 }],
    ];
    console.log("way | player | " + levels.join(" | ") + " | full houses a run | lost wells a run");
    for (const [name, feel] of ways)
      for (const p of PLAYERS.slice(1)) {
        const all = levels.map((l) => seeds.map((q) => play(q, l, p, feel)));
        const flat = all.flat();
        console.log(`${name} | ${p.name} | ${all.map((a) => mid(a.map((x) => x.score))).join(" | ")} | ${mean(flat.map((x) => x.full)).toFixed(2)} | ${mean(flat.map((x) => x.fumbled)).toFixed(2)}`);
      }
  } else {
    console.log("level | player | middle score | middle half | returned | sunk | full houses a run | cleared | city lost | seconds | blinks | laps <1,1,2,3");
    for (const l of levels)
      for (const p of PLAYERS) {
        const a = seeds.map((q) => play(q, l, p));
        const sc = a.map((x) => x.score);
        const lp = [0, 1, 2, 3].map((k) => mean(a.map((x) => x.laps[k]!)).toFixed(1));
        console.log(`${l} | ${p.name} | ${mid(sc)} | ${at(sc, 0.25)} to ${at(sc, 0.75)} | ${mean(a.map((x) => x.returned)).toFixed(1)} | ${mean(a.map((x) => x.sunk)).toFixed(1)} of ${a[0]!.ships} | ${mean(a.map((x) => x.full)).toFixed(2)} | ${Math.round((100 * a.filter((x) => x.ended === 1).length) / n)}% | ${Math.round((100 * a.filter((x) => x.ended === 2).length) / n)}% | ${Math.round(mean(a.map((x) => x.t)) / 60)} | ${mean(a.map((x) => x.blinks)).toFixed(1)} | ${lp.join(" ")}`);
      }
  }
}
