/**
 * Builds Vertigo's proved deal on vertigoRev 4: `bun scripts/vertigo-roll-deal.ts [courses a level] [level]`.
 *
 * Courses are drawn one after another and kept only when the four computer players (vertigo-roll-players.ts) say the race is the
 * one Joe asked for: over eight runs each, the beginner never gets home, the good player always does, with 0 to 10 seconds left on
 * the average, and the master always does, with 15 to 20. The quickest run any of them made on it, the best player's
 * two included, is the course's target time, and its input log is played
 * through the server's own replay to exactly 200 before the course is kept. Each kept course is dealt as drawn and in a mirror,
 * whose own log is proved the same way.
 *
 * Writes src/lib/duel/vertigoDealV4.server.ts and scripts/fixtures/vertigo-roll-proof.json.gz (the logs, which vertigo-roll-check
 * replays). Every candidate's times are kept in a work file (VERTIGO_ROLL_WORK), so a stopped build carries on.
 */
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { vrCheckpoint, vrInit, vrScore, vrStep, VR_CHECKPOINT_INTERVAL, type VrState } from "../src/lib/arcade/vertigoRoll";
import { VR_PAR_SPAN, vrCourse } from "../src/lib/arcade/vertigoRollCourse";
import { vrSeam } from "../src/lib/arcade/vertigoRollView";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { VG_LEVEL_ORDER, type VgLevel } from "../src/lib/arcade/vertigo";
import { encodeVertigoRun, replayVertigoRun } from "../src/lib/duel/vertigo";
import { sharpCorners } from "./vertigo-roll-sharp";
import { PLAYERS, race, type Race } from "./vertigo-roll-players";

const ROOT = join(import.meta.dir, "..");
/** What the kept courses must give (seconds): every beginner's run over; how many runs; the good player's average; the master's average. */
export const VR_BANDS = { home: 90, beginner: 94, runs: 8, good: [80.5, 89], master: [70, 75] } as const;
const secs = (s: VrState) => (s.ended === 1 ? s.endTick / 60 : 90 / (s.best / 1_000_000));
const mean = (v: readonly number[]) => v.reduce((a, b) => a + b, 0) / v.length;
export interface Kept { draw: number; par: number; mirror: number; log: string; other: string; beginner: number[]; good: number[]; master: number[] }

/** The log played tick by tick on a course, and the answer a phone would send for it (checkpoints and all). */
export function played(seed: number, level: VgLevel, events: readonly ArcadeInputEvent[]): { s: VrState; raw: string } {
  const checkpoints: ReturnType<typeof vrCheckpoint>[] = [];
  let s = vrInit(seed, level), i = 0;
  while (!s.ended) {
    const t = s.tick + 1;
    s = vrStep(s, events[i]?.t === t ? events[i++]! : null);
    if (s.tick % VR_CHECKPOINT_INTERVAL === 0) checkpoints.push(vrCheckpoint(s));
  }
  return { s, raw: encodeVertigoRun({ seed, claimedScore: vrScore(s), events: [...events], endTick: s.tick, checkpoints } as never) };
}
const flipped = (e: readonly ArcadeInputEvent[]) => e.map((q) => ({ ...q, a: -(q.a ?? 0) || 0, c: q.c === 3 ? 4 : q.c === 4 ? 3 : (q.c ?? 0) })) as ArcadeInputEvent[];

/** One course: tried by each player in turn, the cheapest first, and dropped as soon as it cannot be kept. */
export function tryCourse(draw: number, level: VgLevel): Kept | null {
  const seed = draw * VR_PAR_SPAN, B = VR_BANDS;
  if (vrSeam(vrCourse(seed, level)) > 0.01) return null;
  // A ball nobody plays gets nowhere much: never past 60% of the course.
  let idle = vrInit(seed, level);
  while (!idle.ended) idle = vrStep(idle, null);
  if (idle.best > 600_000) return null;
  let quick: Race | null = null;
  const kept = (q: Race) => { if (q.s.ended === 1 && (!quick || q.s.endTick < quick.s.endTick)) quick = q; return q; };
  const runs = (id: string, ok: (t: number) => boolean) => {
    const out: number[] = [];
    for (let k = 0; k < B.runs; k++) { const t = secs(kept(race(seed, level, PLAYERS[id]!, draw * 17 + k + 1)).s); out.push(t); if (!ok(t)) return null; }
    return out;
  };
  const beginner = runs("beginner", (t) => t > B.home); if (!beginner || mean(beginner) < B.beginner) return null;
  const good = runs("good", (t) => t < B.home); if (!good || mean(good) < B.good[0] || mean(good) > B.good[1]) return null;
  const master = runs("master", (t) => t < 84); if (!master || mean(master) < B.master[0] || mean(master) > B.master[1]) return null;
  // The target: the quickest of every run made on it, two of them the best player's.
  for (const dice of [1, 2]) kept(race(seed, level, PLAYERS["best"]!, dice));
  const best = quick as Race | null;
  if (!best) return null;
  const par = best.s.endTick, own = seed + par, other = (draw + 1) * VR_PAR_SPAN + par;
  const full = (z: number, raw: string) => { const r = replayVertigoRun(z, raw, 4, level); return r.score === 200 && !r.flagged; };
  // Its sharp corners after a jump are made on back spin, every one, and on no other move.
  const sharp = sharpCorners(seed, level);
  if (sharp.other || sharp.back < sharp.corners) return null;
  const a = played(own, level, best.events), b = played(other, level, flipped(best.events));
  if (!full(own, a.raw)) return null;
  const mirror = b.s.ended === 1 && b.s.endTick === par && full(other, b.raw);
  return { draw, par, mirror: mirror ? 1 : 0, log: a.raw, other: mirror ? b.raw : "", beginner, good, master };
}

if (import.meta.main) {
  const [, , wantArg = "60", only, from, step] = process.argv, want = Number(wantArg), work = process.env.VERTIGO_ROLL_WORK ?? "/tmp/vertigo-roll-work";
  if (from !== undefined) {
    // One hand of several: every `step`th even draw from its own, until told to stop.
    for (let n = Number(from); ; n += Number(step)) { const k = tryCourse(n * 2, only as VgLevel); process.stdout.write(`${JSON.stringify({ n, k })}\n`); }
  }
  const out: Record<string, Kept[]> = {};
  for (const level of VG_LEVEL_ORDER) {
    const file = `${work}-${level}.jsonl`, seen = new Map<number, Kept | null>();
    if (existsSync(file)) for (const l of readFileSync(file, "utf8").split("\n")) if (l) { const q = JSON.parse(l); seen.set(q.n, q.k); }
    const hands = Number(process.env.VERTIGO_ROLL_HANDS ?? 4), kept = () => [...seen.entries()].sort((a, b) => a[0] - b[0]).flatMap(([, k]) => (k && vrSeam(vrCourse(k.draw * VR_PAR_SPAN, level)) < 0.01 ? [k] : []));
    if ((!only || only === level) && kept().length < want) {
      const first = Math.max(1, ...[...seen.keys()].map((n) => n + 1));
      const ps = Array.from({ length: hands }, (_, i) => Bun.spawn(["bun", import.meta.path, wantArg, level, String(first + i), String(hands)], { stdout: "pipe", stderr: "inherit" }));
      await Promise.all(ps.map(async (p) => {
        let rest = "";
        for await (const chunk of p.stdout as unknown as AsyncIterable<Uint8Array>) {
          const rows = (rest + new TextDecoder().decode(chunk)).split("\n");
          rest = rows.pop()!;
          for (const l of rows) { appendFileSync(file, `${l}\n`); const q = JSON.parse(l); seen.set(q.n, q.k); }
          if (kept().length >= want) { for (const z of ps) z.kill(); return; }
        }
      }));
    }
    out[level] = kept().slice(0, want);
    console.log(level, out[level]!.length, "kept of", seen.size);
  }
  if (VG_LEVEL_ORDER.every((l) => out[l]!.length >= want)) {
    const seeds = (l: string) => [...out[l]!.map((k) => k.draw * VR_PAR_SPAN + k.par), ...out[l]!.flatMap((k) => (k.mirror ? [(k.draw + 1) * VR_PAR_SPAN + k.par] : []))];
    writeFileSync(join(ROOT, "src/lib/duel/vertigoDealV4.server.ts"), `/**
 * Vertigo's proved deal on vertigoRev 4 (the rolling race, 31 Dec 2026; built by \`bun scripts/vertigo-roll-deal.ts\`, do not
 * edit). Every course is kept only when the computer players' runs on it fit the race (a master home with about 15 to 20 seconds
 * left, a good player with 0 to 10, a beginner not home) and the best run's own log scores exactly 200 through the server's
 * replay; each is dealt as drawn and in a mirror. A seed carries its course's target time (vertigoRollCourse.ts).
 */
export const VERTIGO_V4_DEAL: Readonly<Record<"easy" | "normal" | "hard" | "expert", readonly number[]>> = {
${VG_LEVEL_ORDER.map((l) => `  ${l}: [${seeds(l).join(",")}],`).join("\n")}
};

/** The seed a room deals at a level: one of the level's proved courses, picked by the room's own seed. */
export function vertigoDealSeedV4(level: "easy" | "normal" | "hard" | "expert", roomSeed: number): number {
  const deal = VERTIGO_V4_DEAL[level];
  return deal[(roomSeed >>> 0) % deal.length]!;
}
`);
    writeFileSync(join(ROOT, "scripts/fixtures/vertigo-roll-proof.json.gz"), gzipSync(`${JSON.stringify(Object.fromEntries(VG_LEVEL_ORDER.map((l) => [l, [...out[l]!.map((k) => k.log), ...out[l]!.flatMap((k) => (k.mirror ? [k.other] : []))]])))}\n`, { level: 9 }));
    console.log("written:", VG_LEVEL_ORDER.map((l) => `${l} ${seeds(l).length}`).join(", "));
  }
}
