/**
 * Hundred Metres' kit players (Dec 2026, sprintRev 1): input logs as a phone would record them, for the check and the
 * figures report. Each person taps the thumbs in turn at a mean gap with some wobble, now and then the same thumb twice,
 * and swipes for each hurdle aiming at the middle of its take-off window, off by a random error; they see the runner
 * (its place and speed) as the phone shows it, never the future. My own guesses at what people do: figures only,
 * nothing here was tuned toward a target.
 *
 *  - `nothing`: no input. `random`: a thumb or a swipe about every 200 ms at random. `spam`: both thumbs as fast as
 *    possible (a mash) and a swipe every second.
 *  - `perfect`: a steady 140 ms rhythm, every jump at the window's middle.
 */
import { encodeSprintLog, replaySprint, SPRINT_AIR_MS, type SprintInput, type SprintPuzzleData } from "../src/lib/duel/sprint";

export const SPRINT_KIT_LEVELS = ["nothing", "random", "spam", "weak", "average", "good", "great", "near", "perfect"] as const;
export type SprintKitLevel = (typeof SPRINT_KIT_LEVELS)[number];

interface Person {
  /** Mean gap between steps, ms, and its wobble (standard deviation). */
  gap: number;
  wobble: number;
  /** Share of steps on the same thumb as the one before. */
  sameThumb: number;
  /** The jump's error from the window's middle, ms (standard deviation), and a late lean (mean, ms). */
  jumpSd: number;
  jumpLate: number;
}

export const SPRINT_PEOPLE: Record<"weak" | "average" | "good" | "great" | "near" | "perfect", Person> = {
  weak: { gap: 230, wobble: 55, sameThumb: 0.06, jumpSd: 140, jumpLate: 60 },
  average: { gap: 200, wobble: 38, sameThumb: 0.03, jumpSd: 100, jumpLate: 40 },
  good: { gap: 175, wobble: 24, sameThumb: 0.015, jumpSd: 70, jumpLate: 25 },
  great: { gap: 160, wobble: 15, sameThumb: 0.006, jumpSd: 50, jumpLate: 15 },
  near: { gap: 150, wobble: 9, sameThumb: 0.002, jumpSd: 32, jumpLate: 8 },
  perfect: { gap: 140, wobble: 0, sameThumb: 0, jumpSd: 0, jumpLate: 0 },
};

function kitRng(seed: number) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 0x1_0000_0000;
  };
  const normal = () => {
    const u = Math.max(1e-9, next());
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * next());
  };
  return { next, normal };
}

/** The input list a kit player makes on `puzzle`. */
export function sprintKitInputs(puzzle: SprintPuzzleData, kit: SprintKitLevel, seed: number): SprintInput[] {
  const rnd = kitRng(seed ^ 0x51ed270b);
  const inputs: SprintInput[] = [];
  const limit = puzzle.timeLimitMs ?? 30_000;
  if (kit === "nothing") return inputs;
  if (kit === "random") {
    for (let t = puzzle.goMs - 400; t < limit - 200; t += 120 + Math.floor(rnd.next() * 160)) {
      const r = rnd.next();
      inputs.push({ k: r < 0.15 ? "J" : r < 0.575 ? "L" : "R", t });
    }
    return inputs;
  }
  if (kit === "spam") {
    let side: "L" | "R" = "L";
    let nextJump = puzzle.goMs + 1_000;
    for (let t = puzzle.goMs; t < limit - 200; t += 45 + Math.floor(rnd.next() * 20)) {
      if (t >= nextJump) {
        inputs.push({ k: "J", t });
        nextJump += 1_000;
        continue;
      }
      inputs.push({ k: side, t });
      if (rnd.next() < 0.7) side = side === "L" ? "R" : "L";
    }
    return inputs;
  }
  const p = SPRINT_PEOPLE[kit];
  let side: "L" | "R" = rnd.next() < 0.5 ? "L" : "R";
  // A reaction to GO: 180–260 ms.
  let t = puzzle.goMs + 180 + Math.floor(rnd.next() * 80) * (kit === "perfect" ? 0 : 1);
  let pendingJump: number | null = null;
  // Each hurdle's jump error is drawn once; the aim is re-judged at every step as the runner speeds up or slows.
  const jumpError = puzzle.hurdles.map(() => p.jumpLate + rnd.normal() * p.jumpSd);
  while (t < limit - 50) {
    const r = replaySprint(puzzle, inputs, t);
    if (r.raceMs !== null) break;
    const next = r.hurdles.findIndex((h) => h === null);
    pendingJump = null;
    if (next >= 0 && r.end.v > 0) {
      const middle = puzzle.hurdles[next]! - (puzzle.zoneFarMm + puzzle.zoneNearMm) / 2;
      const dt = ((middle - r.end.pos) * 1000) / r.end.v;
      if (dt < 900) pendingJump = Math.round(t + dt + jumpError[next]!);
    }
    const gap = Math.max(60, Math.round(p.gap + rnd.normal() * p.wobble));
    if (pendingJump !== null && pendingJump <= t + gap) {
      const at = Math.max(t + 1, pendingJump);
      inputs.push({ k: "J", t: at });
      pendingJump = null;
      // The next step after landing, one rhythm gap later.
      t = at + SPRINT_AIR_MS + Math.round(p.gap * 0.5);
      continue;
    }
    if (t >= r.end.airUntil) {
      inputs.push({ k: side, t });
      if (rnd.next() >= p.sameThumb) side = side === "L" ? "R" : "L";
    }
    t += gap;
  }
  return inputs;
}

/** A kit player's answer, as the phone sends it. */
export function sprintKitLog(puzzle: SprintPuzzleData, kit: SprintKitLevel, seed: number): string {
  return encodeSprintLog(sprintKitInputs(puzzle, kit, seed));
}
