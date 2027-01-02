/**
 * Downhill's computer players on the race (downhillRev 5, 31 Dec 2026; docs/arcade-standard/downhill.md). They ski the real sim
 * (src/lib/arcade/downhillRace.ts skiTick) with what a thumb can do: move the lean, go down, come up.
 *
 *  - `bestRun`: one search down the whole mountain, ten choices a second, keeping the best few hundred skiers at every step. The deal's par
 *    is its time, and its log is what is proved at 200 through the server.
 *  - `playRun`: a player who looks a little way ahead, plays the best line they find with hands that are early or late by `slip` ticks,
 *    sometimes misses a cue (`lapse`), then looks again. The master, the good player and the beginner are this with different numbers.
 *
 * Script-only: floats and Math are fine here; the result is an input log the sim replays.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { DR_BEAT, DR_HALF, DR_MISS_TICKS, DR_MS, DR_PUSH_TOP, DR_RUN_TICKS, downhillRaceDeal, skiStart, skiTick, type DownhillRacePlan, type SkiBody } from "../src/lib/arcade/downhillRace";
import type { Level } from "../src/lib/levels/levels";

const LEAN = 7, ACT = 10;
/** What a choice does with the lean (0 throw left, 1 roll left, 2 a touch left, 3 hold, 4 a touch right, 5 roll right, 6 throw right, 7 let go flat), +8 the same folded down, 16 a push. */
export const CHOICES = [0, 1, 2, 3, 4, 5, 6, 7, 8 + 1, 8 + 2, 8 + 3, 8 + 4, 8 + 5, 8 + 7] as const;
const PUSH = 16;
const ROLL = 37, TOUCH = 11;

/** The lean (−64 … 64) a choice asks for from the edge he is on. */
function askOf(q: SkiBody, choice: number): number {
  const e = Math.round(q.edge / 64), c = choice & 7;
  const to = choice === PUSH || c === 7 ? (Math.abs(e) <= ROLL ? 0 : e - Math.sign(e) * ROLL) : c === 0 ? -64 : c === 6 ? 64 : c === 3 ? e : e + (c === 1 ? -ROLL : c === 2 ? -TOUCH : c === 4 ? TOUCH : ROLL);
  return Math.max(-64, Math.min(64, to));
}
/** The act he sends on tick `i` of a choice held for `n` (a push goes down on its first tick and lifts seven later, or on the next choice). */
function actOf(q: SkiBody, choice: number, i: number): number {
  if (choice === PUSH) return i === 0 ? (q.down ? 3 : 2) : q.down && q.since >= 7 ? 3 : 0;
  const want = choice & 8 ? 1 : 0;
  // Lifting out of a push that is still being pressed waits for it.
  if (!want && q.down) return q.worth && q.since < 7 ? 0 : 3;
  return want && !q.down ? 2 : 0;
}
/** One tick of the course with a choice, as the phone sends it: one thing a tick (an act before a lean). Returns the event sent, or 0. */
function play(p: DownhillRacePlan, q: SkiBody, choice: number, i: number, at: { ask: number }, off = 0): number {
  if (i === 0) at.ask = Math.max(-64, Math.min(64, askOf(q, choice) + off));
  const act = actOf(q, choice, i);
  let sent = 0;
  if (act) sent = 1000 + act;
  else if (at.ask * 64 !== q.ask) {
    q.ask = at.ask * 64;
    sent = at.ask + 100;
  }
  skiTick(p, q, act);
  return sent;
}
const clockOf = (q: SkiBody, tick: number) => tick + q.missed * DR_MISS_TICKS;
export interface RaceRun { events: ArcadeInputEvent[]; end: SkiBody; ticks: number; time: number; home: boolean; splits: number[]; trail: SkiBody[] }

const eventOf = (t: number, sent: number): ArcadeInputEvent => (sent >= 1000 ? { t, k: ACT, a: sent - 1000, b: 0, c: 0, d: 0 } : { t, k: LEAN, a: sent - 100, b: 0, c: 0, d: 0 });

/** What a skier's place is worth: how far down and how fast, turned for the gate ahead with an eye on the one after. */
function worth(p: DownhillRacePlan, q: SkiBody, greed: number, room: number, care: number, wayRound: boolean): number {
  const v = q.v / DR_MS, s = q.y / 5120, x = (q.x / 256 - 195) / 20, th = q.th / 65536;
  let w = s + v * v * greed - q.falls * 60 - q.missed * 45 - Math.max(0, Math.abs(x) - DR_HALF / 20 + 2) * 4 - (q.onNet ? 30 : 0);
  // The nearest gate he will take, and the one after.
  const near = (from: number): number => {
    let i = from;
    while (i < p.gates.length && p.gates[i]!.way && !p.gates[i]!.twin && p.gates[i]!.way !== (q.way || (wayRound ? 2 : 1))) i++;
    if (p.gates[i]?.twin && wayRound) return i + 1;
    return i;
  };
  const i = near(q.next), g = p.gates[i];
  if (g) {
    const j = near(g.twin ? i + 2 : i + 1), n = p.gates[j];
    const d = Math.max(4, g.y / 20 - s), gx = (g.x - 195) / 20, side = n ? Math.sign(n.x - g.x) : 0, aim = gx + side * (g.hw / 20 - room);
    w -= Math.abs(x + Math.tan(th) * d - aim) * care * Math.min(1, 24 / d);
    // The trees between him and his way.
    const is = p.island, front = is.y0 / 20 - s;
    if (!q.way && front > 0 && front < 60) {
      const want = (wayRound ? -is.chute : is.chute) as number, ix = (is.x - 195) / 20;
      w -= Math.max(0, 2 - want * (x + Math.tan(th) * front - ix)) * 1.2;
    }
  }
  return w;
}
const keyOf = (q: SkiBody) =>
  ((((((Math.floor(q.x / 2600) + 60) * 40 + Math.floor(q.th / 5400) + 20) * 14 + Math.floor((q.edge + 4096) / 900)) * 24 + Math.floor(q.v / (1.5 * DR_MS))) * 3 + (q.down ? (q.since < 24 ? 1 : 2) : 0)) * 2 + (q.skid ? 1 : 0)) * 2 + (q.air ? 1 : 0);

/** Pushes on the beat while he is slow enough to; otherwise the moves to try. */
function movesFor(q: SkiBody, beat: number, all: readonly number[]): readonly number[] {
  if (q.air) return AIR;
  if (q.hold) return HELD;
  if (q.v < DR_PUSH_TOP * 0.93) return q.since >= beat ? PUSHES : SLOW;
  return all;
}
const AIR = [3, 7] as const, HELD = [3] as const, PUSHES = [PUSH] as const, SLOW = [1, 2, 3, 4, 5, 7] as const;

/** The best `keep`, taking the best of each kind (speed, side and heading) before the second best of any: the slower skier is the one who makes the next bend. */
function spread<N extends { q: SkiBody; w: number }>(row: N[], keep: number): N[] {
  if (row.length <= keep) return row;
  row.sort((a, b) => b.w - a.w);
  const kinds = new Map<number, number>();
  const marked = row.map((n) => {
    const kind = (Math.floor(n.q.v / (1.2 * DR_MS)) * 8 + Math.floor(n.q.th / 9000) + 4) * 64 + Math.floor((n.q.x / 256 + 300) / 40), rank = kinds.get(kind) ?? 0;
    kinds.set(kind, rank + 1);
    return { n, w: n.w - rank * 0.6 };
  });
  return marked.sort((a, b) => b.w - a.w).slice(0, keep).map((m) => m.n);
}

/** The fastest clean run found down a dealt mountain. */
export function bestRun(p: DownhillRacePlan, o: { beam?: number; grain?: number; round?: boolean; greed?: number; moves?: readonly number[] } = {}): RaceRun | null {
  const beam = o.beam ?? 500, grain = o.grain ?? 6, moves = o.moves ?? CHOICES;
  type N = { q: SkiBody; from: N | null; choice: number; w: number };
  let row: N[] = [{ q: skiStart(), from: null, choice: 3, w: 0 }];
  let won: { n: N; tick: number } | null = null;
  const at = { ask: 0 };
  for (let d = 0; d * grain < DR_RUN_TICKS && !won; d++) {
    const seen = new Map<number, N>();
    for (const n of row)
      for (const choice of movesFor(n.q, DR_BEAT, moves)) {
        const q = { ...n.q };
        let i = 0, bad = false;
        for (; i < grain; i++) {
          play(p, q, choice, i, at);
          if (q.falls || q.missed) { bad = true; break; }
          if (q.y >= p.finish * 256) break;
        }
        if (bad) continue;
        const m: N = { q, from: n, choice, w: worth(p, q, o.greed ?? 0.03, 0.3, 0.7, o.round ?? false) };
        if (q.y >= p.finish * 256) {
          if (!won || d * grain + i + 1 < won.tick) won = { n: m, tick: d * grain + i + 1 };
          continue;
        }
        const k = keyOf(q), h = seen.get(k);
        if (!h || m.w > h.w) seen.set(k, m);
      }
    if (won) break;
    row = [...seen.values()];
    if (!row.length) return null;
    row = spread(row, beam);
  }
  if (!won) return null;
  const path: number[] = [];
  for (let n: N | null = won.n; n?.from; n = n.from) path.push(n.choice);
  path.reverse();
  return replay(p, path.flatMap((c) => Array.from({ length: grain }, (_, i) => [c, i] as const)));
}

/** The quickest clean way (ticks) from `from` to `until` (px down the hill): what a gate costs, by leaving it out of the plan. */
export function quickest(p: DownhillRacePlan, from: SkiBody, until: number, beam = 160): number | null {
  const grain = 6, at = { ask: Math.trunc(from.ask / 64) };
  let row = [{ q: { ...from, falls: 0, missed: 0 }, w: 0 }];
  for (let d = 0; d < 400 && row.length; d++) {
    const seen = new Map<number, { q: SkiBody; w: number }>();
    let won = Infinity;
    for (const n of row)
      for (const choice of movesFor(n.q, DR_BEAT, CHOICES)) {
        const q = { ...n.q };
        let i = 0;
        for (; i < grain; i++) {
          play(p, q, choice, i, at);
          if (q.falls || q.missed || q.y >= until * 256) break;
        }
        if (q.falls || q.missed) continue;
        if (q.y >= until * 256) { won = Math.min(won, d * grain + i + 1); continue; }
        const m = { q, w: worth(p, q, 0.03, 0.3, 0.7, q.way === 2) }, k = keyOf(q), h = seen.get(k);
        if (!h || m.w > h.w) seen.set(k, m);
      }
    if (won < Infinity) return won;
    row = spread([...seen.values()], beam);
  }
  return null;
}

/** Plays choices tick by tick (`i` counts from each choice's start) and keeps the log. */
function replay(p: DownhillRacePlan, path: readonly (readonly [number, number])[]): RaceRun {
  const q = skiStart(), at = { ask: 0 }, events: ArcadeInputEvent[] = [], splits: number[] = [], trail: SkiBody[] = [{ ...q }];
  let t = 0;
  for (const [c, i] of path) {
    t += 1;
    const sent = play(p, q, c, i, at);
    if (sent) events.push(eventOf(t, sent));
    trail.push({ ...q });
    while (splits.length < p.parts.length && q.y >= p.parts[splits.length]!.y1 * 256) splits.push(clockOf(q, t));
    if (q.y >= p.finish * 256 || clockOf(q, t) >= DR_RUN_TICKS) break;
  }
  return { events, end: q, ticks: t, time: clockOf(q, t), home: q.y >= p.finish * 256, splits, trail };
}

export interface Player { ahead: number; beam: number; slip: number; lapse: number; moves: readonly number[]; beat: number; beatSlip: number; greed: number; room: number; care: number; round: boolean; /** How much a crossing too fine for his hands puts him off. */ nerve: number; /** How far off (of 64) his thumb puts the lean he means. */ wobble: number }
const CALM = [1, 2, 3, 4, 5, 7, 8 + 3, 8 + 7, 8 + 2, 8 + 4] as const, EARLY = [0, 1, 3, 5, 6, 7] as const;
/** Three strengths: what they see, how good their hands are, and which skills they have. */
export const PLAYERS: Record<"master" | "good" | "beginner", Player> = {
  master: { ahead: 2.4, beam: 70, slip: 1, lapse: 0, moves: CHOICES, beat: 38, beatSlip: 3, greed: 0.03, room: 0.5, care: 0.7, round: false, nerve: 1.3, wobble: 1 },
  good: { ahead: 1.6, beam: 24, slip: 3.4, lapse: 0.04, moves: CALM, beat: 48, beatSlip: 9, greed: 0.008, room: 1.6, care: 0.8, round: false, nerve: 0.5, wobble: 4 },
  beginner: { ahead: 1.3, beam: 12, slip: 5, lapse: 0.07, moves: EARLY, beat: 56, beatSlip: 14, greed: 0, room: 2, care: 0.9, round: true, nerve: 0, wobble: 8 },
};

export const rand = (seed: number) => {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** One player's run down a dealt mountain; `from`, on from where a live round has him, until `until` sim px down the hill. */
export function playRun(p: DownhillRacePlan, who: Player, seed: number, from?: { q: SkiBody; tick: number }, until = Infinity): RaceRun {
  const r = rand(seed), gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283185 * r());
  const grain = 6, deep = Math.round((who.ahead * 60) / grain);
  const q = from ? { ...from.q } : skiStart(), at = { ask: Math.round(q.ask / 64) }, look = { ask: 0 }, events: ArcadeInputEvent[] = [], splits: number[] = [], trail: SkiBody[] = [{ ...q }];
  let t = from?.tick ?? 0, held = 3, heldFrom = 0, beat = who.beat, wide = 0;
  const tick = () => {
    t += 1;
    const sent = play(p, q, held, heldFrom++, at, wide);
    if (sent) events.push(eventOf(t, sent));
    trail.push({ ...q });
    while (splits.length < p.parts.length && q.y >= p.parts[splits.length]!.y1 * 256) splits.push(clockOf(q, t));
    return q.y >= Math.min(p.finish, until) * 256 || clockOf(q, t) >= DR_RUN_TICKS;
  };
  for (let over = false; !over; ) {
    type N = { q: SkiBody; first: number[]; w: number; last: number; risk: number };
    let row: N[] = [{ q: { ...q }, first: [], w: 0, last: held, risk: 0 }];
    for (let d = 0; d < deep; d++) {
      const seen = new Map<number, N>();
      for (const n of row)
        for (const c of movesFor(n.q, beat, who.moves)) {
          const s = { ...n.q };
          let risk = n.risk;
          // A choice carried on goes on from where the hand is.
          for (let i = 0; i < grain; i++) {
            const taken = s.taken, poles = s.blocks, edge = s.edge;
            play(p, s, c, i, look);
            // Too fine to trust his hands with: right on the pole, or over it with hardly any lean.
            if (s.taken > taken) {
              const g = p.gates[s.next - 1]!, tight = Math.abs(s.off) - (g.hw - 9);
              if (tight > 0) risk += tight * who.nerve;
              if (s.blocks > poles && edge * s.side < 1300) risk += 5 * who.nerve;
            }
          }
          const w = worth(p, s, who.greed, who.room, who.care, who.round) - (n.last !== c ? 1.5 : 0) - risk, k = keyOf(s), h = seen.get(k);
          if (!h || w > h.w) seen.set(k, { q: s, first: d < 3 ? [...n.first, c] : n.first, w, last: c, risk });
        }
      row = spread([...seen.values()], who.beam);
    }
    const path = row.reduce((a, b) => (b.w > a.w ? b : a)).first;
    // Each change of mind arrives late by the slip of the hands; now and then a cue is not seen at all.
    const changes: [number, number][] = [];
    for (let i = 0; i < path.length; i++) {
      const c = path[i]!, was = i ? path[i - 1]! : held;
      if (c === was && c !== PUSH && (c & 7) === 3) continue;
      if (c !== was && r() < who.lapse * 3) continue;
      changes.push([i * grain + (c === was ? 0 : Math.round(Math.abs(gauss()) * who.slip)), c]);
    }
    for (let i = 0; i < path.length * grain && !over; i++) {
      for (const [when, c] of changes) if (when === i) {
        if (c === PUSH && held !== PUSH) beat = Math.max(20, who.beat + Math.round(gauss() * who.beatSlip));
        held = c;
        heldFrom = 0;
        wide = Math.round(gauss() * who.wobble);
      }
      over = tick();
    }
  }
  return { events, end: q, ticks: t, time: clockOf(q, t), home: q.y >= p.finish * 256, splits, trail };
}

if (import.meta.main) {
  const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
  const level = arg("level", "normal") as Level, rev = Number(arg("rev", "6")) as 5 | 6, n = Number(arg("deals", "4")), from = Number(arg("from", "0")), who = arg("who", "best,master,good,beginner").split(","), quiet = process.argv.includes("--quiet");
  const f = (v: number) => (v / 60).toFixed(1).padStart(5), rows: Record<string, RaceRun[]> = {};
  // Tuning: --try='{"greed":0.03}' changes the named player for this run only.
  const tried = JSON.parse(arg("try", "{}")) as Partial<Player>;
  // The rooms' own mountains (--dealt), or any others.
  const deal = process.argv.includes("--dealt") ? rev === 5 ? (await import("../src/lib/duel/downhillDealV5.server")).DOWNHILL5_DEAL[level] : (await import("../src/lib/duel/downhillDealV6.server")).DOWNHILL6_DEAL[level] : null, seedAt = (k: number) => deal?.[k]?.[0] ?? 1000 + k * 7919;
  for (let k = from; k < from + n; k++) {
    const p = downhillRaceDeal(seedAt(k), level, rev);
    for (const w of who) {
      const t0 = performance.now(), run = w === "best" ? bestRun(p, { beam: Number(arg("beam", "400")) }) : playRun(p, { ...PLAYERS[w as "master"], ...tried }, k + 1);
      if (!run) { console.log(level, k, w, "no clean run"); continue; }
      (rows[w] ??= []).push(run);
      const e = run.end;
      if (!quiet) console.log(`${level} ${k} ${w.padEnd(8)} ${run.home ? f(run.time) : `out ${Math.round((100 * e.y) / 256 / p.finish)}%`} parts ${run.splits.map((s, i) => f(s - (run.splits[i - 1] ?? 0))).join("")} [${p.parts.map((x) => x.kind).join("")} ${Math.round(p.finish / 20)} m] top ${(Math.max(...run.trail.map((s) => s.v)) / DR_MS * 3.6).toFixed(0)} km/h, miss ${e.missed} fall ${e.falls} block ${e.blocks} skid ${e.skids} push ${e.full}+${e.part}+${e.jabs} low ${e.lows} ev ${run.events.length} (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
    }
  }
  for (const [w, runs] of Object.entries(rows)) {
    const home = runs.filter((r) => r.home).map((r) => 90 - r.time / 60).sort((a, b) => a - b), far = runs.map((r, i) => (r.home ? 2 : r.end.y / 256 / downhillRaceDeal(seedAt(from + i), level, rev).finish)).filter((v) => v < 2), mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
    if (process.argv.includes("--rows")) for (const [i, run] of runs.entries()) console.log(`# ${JSON.stringify({ level, who: w, deal: from + i, spare: run.home ? +(90 - run.time / 60).toFixed(2) : null, far: run.home ? 1 : +(run.end.y / 256 / downhillRaceDeal(seedAt(from + i), level, rev).finish).toFixed(3), missed: run.end.missed, falls: run.end.falls, skids: run.end.skids })}`);
    const avg = (k: keyof SkiBody) => mean(runs.map((r) => r.end[k])).toFixed(1);
    console.log(`= ${level.padEnd(6)} ${w.padEnd(8)} home ${home.length}/${runs.length}, to spare median ${home.length ? home[home.length >> 1]!.toFixed(1) : "-"} (${home.length ? `${home[0]!.toFixed(1)} to ${home.at(-1)!.toFixed(1)}` : ""})${far.length ? `, short at ${(mean(far) * 100).toFixed(0)}%` : ""}; missed ${avg("missed")}, falls ${avg("falls")}, poles ${avg("blocks")}, skids ${avg("skids")}, lows ${avg("lows")}`);
  }
}
