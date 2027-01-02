/**
 * Three made-up players of Rainbow Bridge inkRev 22 (tool code), for tuning: a beginner, a good player and a master. Each plays the
 * real game through its real inputs, a tick at a time, with a person's errors: where a line's ends go, how far off the pull is, how
 * early or late the thumb lifts, and the time it takes to think. Every error is a guess at a person, not a measurement of one; they
 * are the prototype's (docs/design/mockups-dec-2026/prototypes-dec31/rainbow/tools/players.mjs), and no player knows the deal's
 * answer except the order of the last drop's two bridges, which a beginner often has to miss to find.
 *
 *   bun scripts/ink-pluck-players.ts [level,level] [deals=60]
 */
import { rngStep, rngValue, TICKS_PER_SECOND } from "../src/lib/arcade/engine";
import { INK_INPUT_RELEASE, INK_INPUT_RESET, type InkLevel, type InkState } from "../src/lib/arcade/inkBridge";
import {
  INK_INPUT_GRAB, INK_INPUT_LET, INK_INPUT_PULL, INK_PLUCK, INK_PLUCK_LEVELS, INK_PLUCK_RUN_S, inkPluckParts, pluckAlong, pluckLandings, pluckLeanRoom, pluckLine,
  pluckPotX, pluckSpoutCoin, pluckSpoutY, pluckThrowWay, pluckWay, U, type PluckBridge, type PluckLanding,
} from "../src/lib/arcade/inkPluck";
import { PLUCK_ASKS } from "../src/lib/arcade/inkPluckDeal";
import { INK_PLUCK_DEAL } from "../src/lib/duel/inkPluckDeal.server";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { InkHand } from "./ink-pluck-oracle";

export interface InkPerson {
  /** s to have a first idea, and before another go. */
  think: number;
  again: number;
  /** px a hand is off at each end of a line, and lines weighed up before drawing one. */
  draw: number;
  ideas: number;
  /** s from Drop to the pull. */
  reach: number;
  /** How far off a pull starts (a share of it) and the best it gets; degrees of lean off. */
  aim0: number;
  aim: number;
  lean: number;
  /** s the letting go is late on average, and its spread. */
  bias: number;
  spread: number;
  /** px off in reading a moving pot. */
  lead: number;
  /** What a miss leaves of each error. */
  learn: number;
  /** How likely the first drop that wants a pluck, or two bridges, gets neither. */
  lost: number;
  /** How much it minds the ink target. */
  thrift: number;
}
export const INK_PEOPLE: Readonly<Record<"beginner" | "good" | "master", InkPerson>> = {
  beginner: { think: 3.2, again: 1.8, draw: 13, ideas: 7, reach: 0.5, aim0: 0.24, aim: 0.09, lean: 5, bias: 0.05, spread: 0.105, lead: 24, learn: 0.86, lost: 0.5, thrift: 0.2 },
  good: { think: 2.1, again: 1.1, draw: 7, ideas: 16, reach: 0.34, aim0: 0.17, aim: 0.05, lean: 3, bias: 0.03, spread: 0.06, lead: 13, learn: 0.85, lost: 0.15, thrift: 0.6 },
  master: { think: 1.2, again: 0.6, draw: 3.5, ideas: 40, reach: 0.24, aim0: 0.1, aim: 0.022, lean: 1.4, bias: 0.012, spread: 0.028, lead: 5, learn: 0.85, lost: 0, thrift: 1.3 },
};
export type InkWho = keyof typeof INK_PEOPLE;

const DEG = Math.PI / 180;
const LEAN_DEG = 4096 / 360;
type Line = [number, number, number, number];

/** The tool's own dice (never the sim's). */
function dice(seed: number): () => number {
  let s = seed | 0;
  return () => rngValue((s = rngStep(s))) / 4294967296;
}
const normal = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const made = (l: Line): PluckBridge | null => pluckLine(Math.round(l[0] * 4) / 4, Math.round(l[1] * 4) / 4, Math.round(l[2] * 4) / 4, Math.round(l[3] * 4) / 4);
export const still = (d: InkLevel, x = d.bucketX, wide = 0): InkLevel => ({ ...d, bucketX: x, slideAmp: 0, potW: d.potW! + wide });

/** The pull and lean in the middle of what pots, from where the coin meets the bridge. */
export function aimFor(d: InkLevel, bridges: PluckBridge[], n: PluckLanding, quick = false): { pull: number; lean: number; room: number } | null {
  const br = bridges[n.i]!;
  const [lo, hi] = pluckLeanRoom(br, pluckAlong(br, n.x, n.y));
  let best: { pull: number; lean: number; room: number } | null = null;
  const steps = quick ? 14 : 26;
  for (let a = quick ? -16 : -36; a <= (quick ? 16 : 36); a += quick ? 16 : 6) {
    const lean = Math.round(a * LEAN_DEG);
    if (lean < lo || lean > hi) continue;
    let from = -1;
    for (let k = 1; k <= steps + 1; k++) {
      const ok = k <= steps && pluckThrowWay(d, bridges, n.i, n.x, n.y, Math.round((br.most * k) / steps), lean, 1024, n.at, 300).end === "pot";
      if (ok && from < 0) from = k;
      if (!ok && from >= 0) {
        // Room in the pull itself, with a small liking for a straight pull.
        const mid = ((from + k - 1) / 2 / steps) * br.most;
        const room = (((k - from) / steps) * br.most) / mid - Math.abs(a) / 400;
        if (!best || room > best.room) best = { pull: mid, lean, room };
        from = -1;
      }
    }
  }
  return best;
}
const rolls = (d: InkLevel, bridges: PluckBridge[], t: number) => pluckWay(pluckSpoutCoin(d), d, bridges, t + INK_PLUCK.rattle, 500).end === "pot";
const inkWorth = (used: number, par: number) => Math.max(0, Math.min(1, 2 - used / par));

/** An idea of what to draw: a rolling line where one is seen to work, or a bridge to pluck. */
function plan(d: InkLevel, p: InkPerson, r: () => number, tried: number): Line[] | null {
  const dir = Math.sign(d.bucketX - d.spoutX);
  const sy = pluckSpoutY(d);
  const flat = still(d);
  const ideas: { line: Line; worth: number }[] = [];
  for (let k = 0; k < p.ideas; k++) {
    const roll = d.ask !== "above" && r() < (d.ask === "ramp" ? 0.8 : 0.35);
    const y = sy + (roll ? 70 + r() * 260 : 150 + r() * 220);
    const slope = (roll ? 8 + r() * 44 : r() * 40) * DEG;
    const len = 50 + r() * (roll ? 200 : 170);
    const back = roll ? 16 + r() * 24 : len / 2;
    const l: Line = [d.spoutX - dir * back * Math.cos(slope), y - back * Math.sin(slope), d.spoutX + dir * (len - back) * Math.cos(slope), y + (len - back) * Math.sin(slope)];
    if ([l[0], l[2]].some((v) => v < 6 || v > 384) || [l[1], l[3]].some((v) => v < 62 || v > 652) || len > d.ink!) continue;
    const br = made(l);
    if (!br) continue;
    const thrift = p.thrift * inkWorth(len, d.inkPar!);
    if (roll) {
      if (rolls(flat, [br], 0)) ideas.push({ line: l, worth: 0.8 + thrift - tried * 0.2 });
      continue;
    }
    const n = pluckLandings(pluckSpoutCoin(flat), flat, [br], 0, 0)[0];
    const best = n && aimFor(flat, [br], n, true);
    if (best) ideas.push({ line: l, worth: Math.min(best.room, 0.5) * 2 + thrift });
  }
  ideas.sort((a, b) => b.worth - a.worth);
  return ideas[0] ? [ideas[0].line] : null;
}

export interface InkPlayed {
  score: number;
  coins: number;
  parts: number[];
  left: number;
  /** Drops made on each drop reached, and the coin's own pluck points. */
  tries: number[];
  /** Each potted coin's ink, px, and how many ticks off its landing it was let go (null: it rolled in). */
  used: { ink: number; off: number | null }[];
  log: InkHand["log"];
  state: InkState;
}

/** One round. */
export function playInkPluck(seed: number, level: Level, who: InkWho, salt = 1): InkPlayed {
  const p = INK_PEOPLE[who];
  const r = dice(Math.imul(seed, 31) + salt * 7919);
  const h = new InkHand(seed, level);
  const rules = INK_PLUCK_LEVELS[level];
  const tries: number[] = [];
  const used: InkPlayed["used"] = [];
  const spend = (s: number) => h.wait(Math.round(s * TICKS_PER_SECOND));
  for (let drop = 0; drop < 6 && !h.over; drop++) {
    while (!h.over && h.s.pluck!.cheer) h.do();
    const d = h.s.list[h.s.level]!;
    const own = { bias: p.bias, spread: p.spread, aim: p.aim, draw: p.draw };
    tries[drop] = 0;
    spend(p.think * (0.7 + r() * 0.6) * (d.ask === "two" ? 1.4 : 1));
    let redraw = true;
    while (!h.over && h.s.levels === drop) {
      const lost = (d.ask === "gap" || d.ask === "two") && tries[drop] === 0 && r() < p.lost;
      if (redraw) {
        const lines = d.ask === "two" ? (d.ref as Line[]).slice(0, lost ? 1 : 2) : plan(d, p, r, tries[drop]!);
        if (!lines) {
          spend(1.2);
          continue;
        }
        if (h.s.pluck!.bridges.length) h.press(INK_INPUT_RESET);
        for (const l of lines) {
          spend(0.35);
          h.line([l[0] + normal(r) * own.draw * 0.7, l[1] + normal(r) * own.draw, l[2] + normal(r) * own.draw, l[3] + normal(r) * own.draw], 7);
        }
        redraw = false;
      }
      const bridges = h.s.pluck!.bridges;
      if (!bridges.length) {
        redraw = true;
        continue;
      }
      // The dots show whether it rolls in and how far a whole pull goes, so a hopeless line is drawn again.
      const roll = d.ask !== "two" && rolls(still(d), bridges, h.s.tick);
      if (!roll && d.ask !== "two") {
        const n = pluckLandings(pluckSpoutCoin(d), d, bridges, h.s.tick, INK_PLUCK.rattle)[0];
        if (!n || !aimFor(still(d, d.bucketX, 10), bridges, n)) {
          spend(0.4);
          redraw = true;
          continue;
        }
      }
      if (roll && d.slideAmp)
        for (let k = 0; k < d.slidePeriod; k += 6)
          if (rolls(d, bridges, h.s.tick + k)) {
            h.wait(k + Math.round(Math.abs(normal(r)) * own.spread * 60));
            break;
          }
      tries[drop]!++;
      spend(0.25);
      const fails = h.s.fails;
      h.press(INK_INPUT_RELEASE);
      const from = h.s.tick + Math.round(p.reach * (0.8 + r() * 0.4) * 60);
      const target = d.ask === "two" ? 1 : 0;
      let go = -1;
      let pull = 0;
      let lean = 0;
      while (h.s.dropping && !h.over) {
        const run = h.s.pluck!;
        const n = run.next;
        if (roll || lost || run.made.length) h.do();
        else if (go < 0 && h.s.tick >= from && n && (d.ask !== "two" || n.i === target)) {
          const at = d.slideAmp ? pluckPotX(d, n.at + 58) / U + normal(r) * p.lead : d.bucketX;
          const best = aimFor(still(d, Math.round(at), 8), bridges, n) ?? { pull: bridges[n.i]!.most, lean: 0 };
          // Each quarter second of looking halves how far off the pull is, down to this player's best with what the level shows.
          const looks = Math.max(0, (n.at - h.s.tick) / 15 - 1);
          const blind = rules.see > 200 || tries[drop]! > 2 ? 1 : rules.see > 60 ? 1.15 : rules.see > 40 ? 1.45 : 1.7;
          const off = Math.max(own.aim * blind, p.aim0 * 0.5 ** looks);
          pull = Math.max(0, Math.min(1024, best.pull * (1 + normal(r) * off)));
          lean = Math.max(-682, Math.min(682, best.lean + normal(r) * p.lean * LEAN_DEG * blind));
          go = n.at + Math.round((own.bias + normal(r) * own.spread) * 60);
          h.do(INK_INPUT_GRAB, 800, 2200, h.seq());
          h.do(INK_INPUT_PULL, pull, lean);
        } else if (go >= 0 && run.thumb && h.s.tick + 1 >= go) h.do(INK_INPUT_LET, pull, lean, h.seq());
        else h.do();
      }
      if (h.s.levels > drop) used.push({ ink: h.s.lastInk ?? 0, off: h.s.pluck!.made.at(-1)?.off ?? null });
      if (h.s.fails > fails) {
        const nothing = (h.s.pluck!.missed?.lands ?? 1) === 0;
        own.bias *= 0.6;
        own.spread *= p.learn;
        own.aim *= p.learn;
        own.draw *= p.learn;
        spend(p.again * (0.7 + r() * 0.6));
        // Another line now and then; mostly the same one with a better pull.
        redraw = roll || lost || nothing || r() < 0.3;
      }
    }
  }
  while (!h.over) h.do();
  const parts = inkPluckParts(h.s);
  return { score: h.game.score(h.s), coins: h.s.levels, parts: parts.map((x) => x.points), left: INK_PLUCK_RUN_S - h.s.endedTick / 60, tries, used, log: h.log, state: h.s };
}

/** A fixed stream of seeds for the checks that want any deal; the table plays the dealt ones. */
export const inkTuneSeed = (n: number) => (Math.imul(n + 1, 0x9e3779b1) >>> 1) | 1;
const at = (a: number[], f: number) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * f))]!;

if (import.meta.main) {
  const [lv, n = "60"] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const levels = lv ? (lv.split(",") as Level[]) : LEVELS;
  const deals = Number(n.replace("deals=", ""));
  if (levels.length > 1) {
    const out = await Promise.all(levels.map(async (l) => new Response(Bun.spawn(["bun", import.meta.path, l, String(deals)], { stdout: "pipe", stderr: "inherit" }).stdout).text()));
    console.log(out.join(""));
    process.exit(0);
  }
  const level = levels[0]!;
  for (const who of Object.keys(INK_PEOPLE) as InkWho[]) {
    const all = Array.from({ length: deals }, (_, i) => playInkPluck(INK_PLUCK_DEAL[level][i]!, level, who, i));
    const mean = (f: (a: InkPlayed) => number) => all.reduce((s, a) => s + f(a), 0) / all.length;
    const scores = all.map((a) => a.score);
    const per = PLUCK_ASKS.map((k, i) => {
      const there = all.filter((a) => a.coins >= i);
      const got = all.filter((a) => a.coins > i);
      const goes = there.reduce((s, a) => s + (a.tries[i] ?? 0), 0);
      return `${k} ${goes ? Math.round((100 * got.length) / goes) : "-"}% (${there.length ? Math.round((100 * got.length) / there.length) : "-"}%)`;
    }).join("  ");
    const won = all.filter((a) => a.coins === 6);
    console.log(
      `${level.padEnd(6)} ${who.padEnd(8)} score ${String(at(scores, 0.5)).padStart(3)} (${at(scores, 0.1)} to ${at(scores, 0.9)})  coins ${mean((a) => a.coins).toFixed(1)}  parts ${[0, 1, 2, 3].map((i) => mean((a) => a.parts[i]!).toFixed(0)).join("/")}  all six ${Math.round((100 * won.length) / all.length)}%, ${won.length ? at(won.map((a) => a.left), 0.5).toFixed(0) : "-"} s left\n       a go that pots (and who potted it in the end): ${per}`,
    );
  }
}
