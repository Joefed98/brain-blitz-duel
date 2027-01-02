/** Perfect runs of the action-feel stamps for arcade-standard-check: two proved runs a level, replayed through the server. */
import { revealStdParts } from "../src/lib/arcade/revealStdParts";
import { ARCADE_STANDARD } from "../src/lib/arcade/standard";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { LEGACY_LEVELS, legacyPuzzle, legacyRun } from "./action-feel-legacy-lib";
import type { StdRun } from "./arcade-standard/entry";
import { readFeelWitness, unpackEvents } from "./feel-deal-lib";
import { serverReplay } from "./replay-server-table";

export function feelPerfect(type: string, rev: number, file: string, unpack: (log: number[]) => ArcadeInputEvent[] = unpackEvents): StdRun[] {
  const all = readFeelWitness(`scripts/fixtures/${file}-deal-witness.json.gz`);
  return LEGACY_LEVELS.flatMap((level) =>
    all[level].slice(0, 2).map((w) => {
      const run = legacyRun(type, rev, level, w.seed, "witness", unpack(w.log));
      const state = serverReplay(legacyPuzzle(type, rev, w.seed, level), run.raw).state;
      const parts = revealStdParts(type, state) ?? ARCADE_STANDARD[type]?.parts?.(state as never) ?? [];
      return { label: `${level} seed ${w.seed}'s proved run through the server`, score: run.flagged ? -1 : run.score, parts: Object.fromEntries(parts.map((p) => [p.key, p.points])), partMaxes: Object.fromEntries(parts.map((p) => [p.key, p.max])) };
    }),
  );
}
