/**
 * The shape of one graded submission (moved out of grade.ts, Dec 2026). grade.ts re-exports it, so every importer keeps
 * working. It is its own file so that a stored-puzzle module that types its grader (rummy.ts, nightshift.ts) does not
 * import grade.ts: types.ts imports those modules for their puzzle types, and skins-replay-check walks every import
 * (type-only ones too), so a path types.ts → rummy.ts → grade.ts reached the whole server graph (the registry, the
 * pages, the skins).
 */
export interface Graded {
  answer: string;
  isCorrect: boolean;
  score: number;
  reactionAvgMs: number | null;
  correctCount: number | null;
  errors: number | null;
  /** Per-type detail stored on the round (Target Number: value reached + steps). */
  extra: Record<string, unknown> | null;
  storedMs: number;
}
