/**
 * Builds src/lib/duel/vertigoDealV5.server.ts (Vertigo, vertigoRev 5, 2 Jan 2027: the levels made real) and its proof logs,
 * scripts/fixtures/vertigo-levels-proof.json.gz. The stream of even draws, in order; a course is kept only when
 *  - races by the three computer players (vertigo-roll-players.ts) and by a ball that is only kept to the middle and hopped over the gaps
 *    land in the level's own windows below, which move on with the level: that drops the freak courses; what makes a level harder is its
 *    own table (VR_LEVELS_V5: how many sections and which, the speed, the widths, the gaps, the short way);
 *  - a ball nobody plays never passes 60% of it, its sharp corners are made on back spin and on no other move, and it never crosses itself;
 *  - the best run made on it scores exactly 200, unflagged, through the server's replay.
 * Each is dealt as drawn and, when the same run mirrored scores 200 too, in a mirror. Kept results go in a cache, so it can be stopped
 * and gone on with, and a rebuild writes the same file.
 *
 *   bun scripts/vertigo-levels-deal.ts <cache.jsonl> [--jobs=2] [--size=60] [--levels=easy,hard]
 */
import { spawn } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { VG_LEVEL_ORDER, type VgLevel } from "../src/lib/arcade/vertigo";
import { VR_ALL, vrCourse, VR_PAR_SPAN } from "../src/lib/arcade/vertigoRollCourse";
import { VERTIGO_REV_LEVELS, VR_CHECKPOINT_INTERVAL, VR_GAP, VR_RUN_TICKS, VR_U, vrCheckpoint, vrInit, vrRoll, vrScore, vrStep, type VrState } from "../src/lib/arcade/vertigoRoll";
import { vrSeam } from "../src/lib/arcade/vertigoRollView";
import { encodeVertigoRun, replayVertigoRun } from "../src/lib/duel/vertigo";
import { PLAYERS, race, type Race } from "./vertigo-roll-players";
import { sharpCorners } from "./vertigo-roll-sharp";

const REV = VERTIGO_REV_LEVELS;
const OUT = "src/lib/duel/vertigoDealV5.server.ts";
const PROOF = "scripts/fixtures/vertigo-levels-proof.json.gz";
/** Mean times to the gate over three races (s; short of it, the clock over the share rolled), and the soonest a ball only kept to the middle is there. */
export const VR5_KEEP: Readonly<Record<VgLevel, { middle: number; beginner: [number, number]; good: [number, number]; master: [number, number] }>> = {
  easy: { middle: 88, beginner: [90, 104], good: [73, 82], master: [63, 72] },
  normal: { middle: 98, beginner: [103, 118], good: [80, 88], master: [67, 75] },
  hard: { middle: 103, beginner: [111, 132], good: [85, 94], master: [72, 81] },
  expert: { middle: 110, beginner: [122, 160], good: [91, 101], master: [76, 86] },
};
const DICE = 21;
const DRAWS = 39;
export interface Found { level: VgLevel; n: number; why: string; par: number; log: string; other: string }

/** Seconds to the gate; short of it, what the whole course would have taken at that rate. */
export const vrTime = (s: VrState): number => (s.ended === 1 ? s.endTick / 60 : (VR_RUN_TICKS / 60) * (VR_ALL / Math.max(1, s.best)));
/** The ball only kept to the middle, and hopped as each gap comes (the ranked review's one-rule player). */
export function middle(seed: number, level: VgLevel, rev: 4 | 5 = REV): VrState {
  const c = vrCourse(seed, level, rev), s = vrInit(seed, level, rev);
  let next = 0;
  while (!s.ended && s.tick < VR_RUN_TICKS) {
    const p = c.pieces[s.pi]!, x = s.u / VR_U + ((s.vu * 60) / VR_U) * 0.35, q = c.pieces[p.nx[0]?.to ?? s.pi]!;
    s.st = x > 0.18 ? -100 : x < -0.18 ? 100 : 0;
    const hop = !s.air && s.tick + 1 > next && q.kind === VR_GAP && p.kind !== VR_GAP && p.len - s.at < 0.9 * VR_U ? 1 : 0;
    if (hop) next = s.tick + 31;
    vrRoll(c, s, hop, 0);
  }
  return s;
}

/** The log played tick by tick on a course, and the answer a phone would send for it (checkpoints and all). */
export function played(seed: number, level: VgLevel, events: readonly ArcadeInputEvent[]): { s: VrState; raw: string } {
  const checkpoints: ReturnType<typeof vrCheckpoint>[] = [];
  let s = vrInit(seed, level, REV), i = 0;
  while (!s.ended) {
    const t = s.tick + 1;
    s = vrStep(s, events[i]?.t === t ? events[i++]! : null);
    if (s.tick % VR_CHECKPOINT_INTERVAL === 0) checkpoints.push(vrCheckpoint(s));
  }
  return { s, raw: encodeVertigoRun({ seed, claimedScore: vrScore(s), events: [...events], endTick: s.tick, checkpoints } as never) };
}
const flipped = (e: readonly ArcadeInputEvent[]) => e.map((q) => ({ ...q, a: -(q.a ?? 0) || 0, c: q.c === 3 ? 4 : q.c === 4 ? 3 : (q.c ?? 0) })) as ArcadeInputEvent[];

/** One course, the cheapest question first, dropped as soon as it cannot be kept. */
export function tryOne(level: VgLevel, n: number): Found {
  const draw = n * 2, seed = draw * VR_PAR_SPAN, keep = VR5_KEEP[level], course = vrCourse(seed, level, REV);
  const no = (why: string): Found => ({ level, n, why, par: 0, log: "", other: "" });
  const out = (v: number, [lo, hi]: [number, number]) => v < lo || v > hi;
  if (course.draws >= DRAWS) return no("crosses itself");
  if (vrSeam(course) > 0.01) return no("seam");
  const mid = vrTime(middle(seed, level));
  if (mid < keep.middle) return no(`middle ${mid.toFixed(1)}`);
  let idle = vrInit(seed, level, REV);
  while (!idle.ended) idle = vrStep(idle, null);
  if (idle.best > 600_000) return no("idle");
  let quick: Race | null = null;
  const fly = (id: string, dice: number) => {
    const q = race(seed, level, PLAYERS[id]!, dice, undefined, REV);
    if (q.s.ended === 1 && (!quick || q.s.endTick < quick.s.endTick)) quick = q;
    return vrTime(q.s);
  };
  for (const id of ["beginner", "good", "master"] as const) {
    const t = [0, 1, 2].reduce((sum, k) => sum + fly(id, draw * 17 + DICE + k), 0) / 3;
    if (out(t, keep[id])) return no(`${id} ${t.toFixed(1)}`);
  }
  // Its sharp corners after a jump are made on back spin, every one, and on no other move.
  const sharp = sharpCorners(seed, level, 99, REV);
  if (sharp.other || sharp.back < sharp.corners) return no(`sharp ${sharp.other} ${sharp.back}/${sharp.corners}`);
  // The target: the quickest of every run made on it, two of them the best player's.
  for (const dice of [1, 2]) fly("best", dice);
  const best = quick as Race | null;
  if (!best) return no("no run");
  const par = best.s.endTick, own = seed + par, other = (draw + 1) * VR_PAR_SPAN + par;
  const full = (z: number, raw: string) => { const r = replayVertigoRun(z, raw, REV, level); return r.score === 200 && !r.flagged; };
  const a = played(own, level, best.events), b = played(other, level, flipped(best.events));
  if (!full(own, a.raw)) return no("server");
  const mirror = b.s.ended === 1 && b.s.endTick === par && full(other, b.raw);
  return { level, n, why: "", par, log: a.raw, other: mirror ? b.raw : "" };
}

if (import.meta.main) {
  const cache = process.argv[2]!;
  const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
  const size = Number(arg("size", "60")), jobs = Number(arg("jobs", "2")), levels = arg("levels", VG_LEVEL_ORDER.join(",")).split(",") as VgLevel[], job = arg("job", "");
  const read = (): Found[] => (existsSync(cache) ? readFileSync(cache, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l) as Found) : []);
  if (job) {
    const [level, a, b] = job.split(":") as [VgLevel, string, string];
    for (let n = Number(a); n < Number(b); n++) appendFileSync(cache, `${JSON.stringify(tryOne(level, n))}\n`);
    process.exit(0);
  }
  const CHUNK = 8, kept: Record<string, Found[]> = {};
  for (const level of levels) {
    let next = 1;
    const have = () => [...new Map(read().filter((f) => f.level === level).map((f) => [f.n, f])).values()].sort((x, y) => x.n - y.n);
    const enough = () => {
      const h = have(), done = new Set(h.map((f) => f.n));
      let whole = 1;
      while (done.has(whole)) whole++;
      return h.filter((f) => f.n < whole && !f.why).length >= size;
    };
    const worker = async () => {
      while (!enough()) {
        const done = new Set(have().map((f) => f.n));
        while (done.has(next)) next++;
        const a = next;
        next += CHUNK;
        await new Promise<void>((ok, fail) => spawn("bun", [import.meta.path, cache, `--job=${level}:${a}:${a + CHUNK}`], { stdio: ["ignore", "inherit", "inherit"] }).on("close", (c) => (c === 0 ? ok() : fail(new Error(`${level} ${a}: ${c}`)))));
      }
    };
    await Promise.all(Array.from({ length: jobs }, worker));
    kept[level] = have().filter((f) => !f.why).slice(0, size);
    const par = kept[level]!.map((f) => f.par / 60).sort((x, y) => x - y);
    console.log(`${level}: ${size} of the first ${kept[level]!.at(-1)!.n} tried, best runs ${par[0]!.toFixed(1)} to ${par.at(-1)!.toFixed(1)} s, middle ${par[size >> 1]!.toFixed(1)}`);
  }
  if (levels.length < VG_LEVEL_ORDER.length) process.exit(0);
  const all = (l: string) => [...kept[l]!.map((k) => [k.n * 2 * VR_PAR_SPAN + k.par, k.log] as const), ...kept[l]!.flatMap((k) => (k.other ? [[(k.n * 2 + 1) * VR_PAR_SPAN + k.par, k.other] as const] : []))];
  writeFileSync(OUT, `/**
 * Vertigo's proved deal on vertigoRev 5 (2 Jan 2027, the levels made real; built by \`bun scripts/vertigo-levels-deal.ts\`, do not
 * edit). Every course is kept only when the computer players' runs on it fit the level, each level's window later than the last, and the
 * best run's own log scores exactly 200 through the server's replay; each is dealt as drawn and in a mirror. A seed carries its course's
 * best time (vertigoRollCourse.ts). Server-only.
 */
export const VERTIGO_V5_DEAL: Readonly<Record<"easy" | "normal" | "hard" | "expert", readonly number[]>> = {
${VG_LEVEL_ORDER.map((l) => `  ${l}: [${all(l).map((q) => q[0]).join(",")}],`).join("\n")}
};

/** The seed a room deals at a level: one of the level's proved courses, picked by the room's own seed. */
export function vertigoDealSeedV5(level: "easy" | "normal" | "hard" | "expert", roomSeed: number): number {
  const deal = VERTIGO_V5_DEAL[level];
  return deal[(roomSeed >>> 0) % deal.length]!;
}
`);
  writeFileSync(PROOF, gzipSync(`${JSON.stringify(Object.fromEntries(VG_LEVEL_ORDER.map((l) => [l, all(l).map((q) => q[1])])))}\n`, { level: 9 }));
  console.log("written:", VG_LEVEL_ORDER.map((l) => `${l} ${all(l).length}`).join(", "));
}
