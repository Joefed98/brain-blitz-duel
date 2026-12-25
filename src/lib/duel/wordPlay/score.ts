/**
 * The Word gameplay build's score (docs/gameplay/shared-puzzle-rules.md): 150 for the finish, up to 30 for speed and up
 * to 20 for the game's own skill; unfinished, 130 × the verified share of the job. Every part keeps its precision and the
 * total is rounded once. Shared, pure: the graders score with it and the help texts quote its numbers.
 */
import type { Level } from "../../levels/levels";
import type { ScoreParts } from "../puzzleScoreRev";
import { puzzleScoreList } from "../scoreList";

/** Trial (Joe's tuning): the split every Word game of the build shares. */
export const PLAY_SCORE = { finish: 150, speed: 30, skill: 20, unfinished: 130 } as const;

const clamp = (v: number, lo: number, hi: number) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo);

/** Speed: all of it for a finish by `fullByMs` on the round clock, then evenly down to 0 at the buzzer. */
export function playSpeed(usedMs: number, limitMs: number, fullByMs: number): number {
  const used = clamp(usedMs, 0, limitMs);
  if (used <= fullByMs) return PLAY_SCORE.speed;
  return PLAY_SCORE.speed * clamp((limitMs - used) / Math.max(1, limitMs - fullByMs), 0, 1);
}

/** Efficiency: all of it at or under par, then evenly down to 0 at `zeroAt` (twice par unless the game says). */
export function playEfficiency(used: number, par: number, zeroAt = 2 * par): number {
  if (!(par > 0) || !Number.isFinite(used)) return 0;
  if (used <= par) return PLAY_SCORE.skill;
  return zeroAt <= par ? 0 : PLAY_SCORE.skill * clamp((zeroAt - used) / (zeroAt - par), 0, 1);
}

/** Accuracy: all of it, less `per` for each mistake, never below 0. */
export function playAccuracy(mistakes: number, per: number): number {
  return clamp(PLAY_SCORE.skill - per * Math.max(0, mistakes), 0, PLAY_SCORE.skill);
}

export interface PlayScore {
  score: number;
  parts: ScoreParts;
}

/** A finish: 150 + speed + skill, rounded once; the shown parts add up to the score. */
export function playFinish(speed: number, skill: number, measure: string): PlayScore {
  const s = clamp(speed, 0, PLAY_SCORE.speed);
  const k = clamp(skill, 0, PLAY_SCORE.skill);
  const score = Math.round(PLAY_SCORE.finish + s + k);
  const shown = Math.round(s);
  return { score, parts: { kind: "finish", base: PLAY_SCORE.finish, efficiency: score - PLAY_SCORE.finish - shown, measure, speed: shown } };
}

/** An unfinished round: 130 × the verified share of the job (0 to 1), rounded once. */
export function playUnfinished(share: number): PlayScore {
  const score = Math.round(PLAY_SCORE.unfinished * clamp(share, 0, 1));
  return { score, parts: { kind: "partial", base: score } };
}

/** The "?" help SCORE text (`{max}` is the round maximum): one line a part; the time is Normal's, then each level's that differs. */
export function playScoreHelp(t: { finish: string; levels: Readonly<Record<"easy" | "normal" | "hard" | "expert", { fullByMs: number }>>; what?: string; skill: { label: string; how: string }; unfinished: string; penalties?: readonly string[] }): string {
  const at = (level: "easy" | "normal" | "hard" | "expert") => Math.round(t.levels[level].fullByMs / 1000);
  const [easy, hard, expert] = [at("easy"), at("hard"), at("expert")];
  // The levels whose time is not Normal's: "(45 s on Easy, 70 s on Hard, 75 s on Expert)".
  const own = [
    ...(easy !== at("normal") ? [`${easy} s on Easy`] : []),
    ...(hard !== at("normal") && hard === expert ? [`${hard} s on Hard and Expert`] : [...(hard !== at("normal") ? [`${hard} s on Hard`] : []), ...(expert !== at("normal") ? [`${expert} s on Expert`] : [])]),
  ];
  return puzzleScoreList({
    finish: t.finish,
    speed: { max: PLAY_SCORE.speed, fullByS: at("normal"), what: t.what, levels: own.join(", ") || undefined },
    bonuses: [{ label: t.skill.label, how: t.skill.how, max: PLAY_SCORE.skill }],
    unfinished: t.unfinished,
    ...(t.penalties ? { penalties: t.penalties } : {}),
    total: "{max}" as unknown as number,
  });
}
