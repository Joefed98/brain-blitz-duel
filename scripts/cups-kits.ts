/**
 * Three Cups' kit players (Dec 2026, cupsRev 1), for cups-check and cups-bands: each plays a stored run the way a person
 * of that skill might and returns the pick log the phone would send. The specs are my guesses, written down so the
 * figures can be read against them; nothing is tuned toward a target.
 *
 * A kit follows the charge move by move. On a real swap that moves the charge's cup it may lose track (a chance that
 * grows as the swaps get faster than its comfortable speed, and with each cup past three): then it guesses which of the
 * two cups it went with. On a fake that touches the charge's cup it may be fooled into thinking the cups swapped. It picks
 * what it believes, after its reaction time (a pick later than the window is a miss).
 *
 *  - nothing: never picks.
 *  - random: a random cup at a random moment in each window.
 *  - spam: the leftmost cup the moment the cups stop, every round.
 */
import { seededRng } from "../src/lib/duel/seededRng";
import { CUPS_INTRO_MS, CUPS_PICK_MS, CUPS_RESULT_MS, cupsAnswerOf, cupsHeatOf, cupsOpenMs, encodeCupsLog, type CupsPick, type CupsPuzzleData } from "../src/lib/duel/cups";

export const CUPS_KIT_LEVELS = ["nothing", "random", "spam", "weak", "average", "good", "great", "near", "perfect"] as const;
export type CupsKit = (typeof CUPS_KIT_LEVELS)[number];

export interface CupsPerson {
  /** Chance of losing track on a swap that moves the charge's cup, at a comfortable speed. */
  lose: number;
  /** Added per 100 ms the swap is faster than `comfortMs`. */
  losePer100: number;
  comfortMs: number;
  /** Added per cup beyond three. */
  losePerCup: number;
  /** Chance a fake touching the charge's cup fools them. */
  fooled: number;
  /** Reaction after the cups stop: mean ± spread, ms. */
  latMs: number;
  latSd: number;
}

export const CUPS_PEOPLE: Readonly<Record<"weak" | "average" | "good" | "great" | "near" | "perfect", CupsPerson>> = {
  weak: { lose: 0.1, losePer100: 0.1, comfortMs: 500, losePerCup: 0.05, fooled: 0.5, latMs: 1_600, latSd: 500 },
  average: { lose: 0.06, losePer100: 0.08, comfortMs: 420, losePerCup: 0.03, fooled: 0.35, latMs: 1_200, latSd: 400 },
  good: { lose: 0.03, losePer100: 0.06, comfortMs: 340, losePerCup: 0.02, fooled: 0.2, latMs: 900, latSd: 300 },
  great: { lose: 0.015, losePer100: 0.05, comfortMs: 280, losePerCup: 0.01, fooled: 0.1, latMs: 700, latSd: 200 },
  near: { lose: 0.005, losePer100: 0.03, comfortMs: 230, losePerCup: 0.005, fooled: 0.04, latMs: 550, latSd: 150 },
  perfect: { lose: 0, losePer100: 0, comfortMs: 0, losePerCup: 0, fooled: 0, latMs: 400, latSd: 0 },
};

/** When round `r` opens, and where the next one starts after a pick (or the window's end) at `at`: cupsRev 3's heats keep their own beat. */
function openAt(p: CupsPuzzleData, r: number, start: number): number {
  const h = cupsHeatOf(p);
  return h ? h.introMs + h.heatMs * (r + 1) - h.resultMs - h.pickMs : cupsOpenMs(start, p.rounds[r]!);
}

/**
 * The kit's picks on a stored run (each a slot and a round-clock ms; the run's pacing follows them). `eased` (the level
 * measurements, scripts/difficulty): a swap slower than the person's comfortable speed is lost less often.
 */
export function cupsKitPicks(p: CupsPuzzleData, kit: CupsKit, seed: number, eased = false): CupsPick[] {
  const rng = seededRng((seed * 2654435761) ^ CUPS_KIT_LEVELS.indexOf(kit) * 97);
  const picks: CupsPick[] = [];
  if (kit === "nothing") return picks;
  let start = CUPS_INTRO_MS;
  const window = cupsHeatOf(p)?.pickMs ?? CUPS_PICK_MS;
  for (const [r, round] of p.rounds.entries()) {
    const open = openAt(p, r, start);
    let slot: number;
    let at: number;
    if (kit === "random") {
      slot = rng.below(round.cups);
      at = open + rng.below(window);
    } else if (kit === "spam") {
      slot = 0;
      at = open;
    } else {
      const person = CUPS_PEOPLE[kit];
      let tracked = round.start;
      for (const move of round.moves) {
        const fake = move[2];
        // Two pairs at once (cupsRev 3): the eye has the pair the charge's cup is in, or neither.
        const [a, b] = move.length === 5 && (tracked === move[3] || tracked === move[4]) ? [move[3], move[4]] : move;
        if (tracked !== a && tracked !== b) continue;
        const other = tracked === a ? b : a;
        if (fake) {
          if (rng.next() < person.fooled) tracked = other;
          continue;
        }
        const pLose = person.lose * (eased ? Math.min(1, (person.comfortMs / round.swapMs) ** 2) : 1) * (move.length === 5 ? 1.5 : 1) + person.losePer100 * Math.max(0, (person.comfortMs - round.swapMs) / 100) + person.losePerCup * (round.cups - 3);
        tracked = rng.next() < pLose ? (rng.next() < 0.5 ? tracked : other) : other;
      }
      slot = tracked;
      const z = (rng.next() + rng.next() + rng.next() - 1.5) * 2;
      at = open + Math.max(150, Math.round(person.latMs + z * person.latSd));
    }
    if (at > open + window) {
      start = open + window + CUPS_RESULT_MS;
      continue;
    }
    picks.push({ slot, t: at });
    start = at + CUPS_RESULT_MS;
  }
  return picks;
}

export function cupsKitLog(p: CupsPuzzleData, kit: CupsKit, seed: number, eased = false): string {
  return encodeCupsLog(cupsKitPicks(p, kit, seed, eased));
}

/** The right answers picked a fixed time after the cups stop (the checks' perfect runs). */
export function cupsPerfectPicks(p: CupsPuzzleData, latMs = 300): CupsPick[] {
  const picks: CupsPick[] = [];
  let start = CUPS_INTRO_MS;
  for (const [r, round] of p.rounds.entries()) {
    const at = openAt(p, r, start) + latMs;
    picks.push({ slot: cupsAnswerOf(round), t: at });
    start = at + CUPS_RESULT_MS;
  }
  return picks;
}
