/** The stored runs, as the phones that made them would say them to a television. Nothing here loads the show's own switch. */
import { readFileSync } from "node:fs";
import { decodeInputEvents } from "../../src/lib/arcade/engine";
import type { PuzzleData } from "../../src/lib/duel/types";
import { puzzleFor } from "../arcade-viewport-lib";

interface StoredRun { type: string; puzzle: PuzzleData; answer: string; score: number | string }
/** The best stored run of a game on the rules it is dealt today. */
export function storedRun(type: string): StoredRun {
  const today = puzzleFor(type) as unknown as Record<string, unknown>;
  const rev = Object.keys(today).find((k) => k.endsWith("Rev") && k !== "puzzleScoreRev")!;
  const runs = (JSON.parse(readFileSync("scripts/fixtures/replay-runs.json", "utf8")) as { runs: StoredRun[] }).runs.filter((r) => r.type === type && (r.puzzle as unknown as Record<string, unknown>)[rev] === today[rev]);
  const run = runs.sort((a, b) => Number(b.score) - Number(a.score))[0];
  if (!run) throw new Error(`no stored run of ${type} ${rev} ${String(today[rev])}`);
  return run;
}
/** A stored run’s inputs, as the phone that made it holds them at `tick`. */
export function logAt(run: { answer: string }, tick: number) {
  const events = decodeInputEvents(run.answer.split("|").find((part) => part.includes(":")) ?? "");
  return { tick, events: events.filter((e) => e.t <= tick) };
}
