/**
 * Rally on the arcade scoring standard (docs/arcade-standard/rally.md): rallyRev 18 since 2 Jan 2027, rallyRev 17 since 22 Dec 2026, setups and
 * finishes (finishes, gold returns, setups, blue returns). Perfect runs are the deal's own witnesses
 * (scripts/rally17-deal.ts), replayed by the server. Played: one drag, and a slow sweep. Idle: no input, 0.
 */
import { ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { rallyAttackParts, RALLY_ATTACK_STD, RALLY_BUILD_STD, RALLY_REV_ATTACK, RALLY_REV_BUILD } from "../../src/lib/arcade/rallyAttack";
import { rallyGameFor, rallyStdParts, RALLY_REV_CURVE } from "../../src/lib/arcade/rally";
import { finishRun, serverAttack } from "../rally-attack-player";
import { LEVELS, readWins, type Wins } from "../rally17-deal";
import { readWins18 } from "../rally18-deal";
import type { StdSpec } from "../../src/lib/arcade/arcadeStandard";
import type { StdEntry, StdRun } from "./entry";

const seeds = () => readWins().normal.slice(0, 2).map((w) => w.seed);
const drag = (t: number, a: number): ArcadeInputEvent => ({ t, k: ARCADE_INPUT_DRAG, a, b: 0, c: 0, d: 0 });
const playedOn = (rev: number) => (seed: number, events: ArcadeInputEvent[]): number => {
  const r = serverAttack(seed, "normal", finishRun(seed, "normal", events, rev).raw, rev);
  return r.flagged ? -1 : r.score;
};

/** One stamp's case: rallyRev 17's (22 Dec 2026), and rallyRev 18's (2 Jan 2027, the difficulty pass) on its own witnesses. */
const caseOf = (rev: number, spec: StdSpec, winsOf: () => Wins, older: () => boolean): StdEntry => {
  const played = playedOn(rev);
  return {
    type: "rally",
    field: "rallyRev",
    rev,
    before: rev - 1,
    parts: spec.parts,
    spec,
    liveSpec: true,
    perfect: (): StdRun[] => {
      const wins = winsOf();
      return LEVELS.flatMap((level) => wins[level].slice(0, 3).map(({ seed, raw }) => {
        const r = serverAttack(seed, level, raw, rev);
        const parts = rallyAttackParts(r.state)!;
        return {
          label: `${level} seed ${seed} (200 at ${r.endedSeconds} s)`,
          score: r.flagged ? -1 : r.score,
          parts: Object.fromEntries(parts.map((p) => [p.key, p.points])),
          partMaxes: Object.fromEntries(parts.map((p) => [p.key, p.max])),
        };
      }));
    },
    played: (): StdRun[] => seeds().flatMap((seed) => [
      { label: `seed ${seed}: one drag`, score: played(seed, [drag(5, 150)]) },
      { label: `seed ${seed}: a slow sweep`, score: played(seed, Array.from({ length: 30 }, (_, i) => drag(5 + i * 100, 40 + ((i * 60) % 340)))) },
    ]),
    idle: (): StdRun[] => seeds().map((seed) => ({ label: `seed ${seed}: no input`, score: played(seed, []) })),
    help: { terms: ["Finishes", "Gold returns", "Setups", "Blue returns"] },
    older,
  };
};
const v17 = caseOf(RALLY_REV_ATTACK, RALLY_ATTACK_STD, readWins, () => rallyStdParts(rallyGameFor(RALLY_REV_CURVE).init(4242)) === null);
export const entry: StdEntry = {
  ...caseOf(RALLY_REV_BUILD, RALLY_BUILD_STD, readWins18, () => rallyAttackParts(rallyGameFor(RALLY_REV_ATTACK).init(4242))!.map((p) => p.max).join() === "80,50,40,30"),
  // Stored rounds: everything rallyRev 17's case says still holds on its own witnesses.
  extra: (ok) => {
    const total = (r: StdRun) => Object.values(r.parts ?? {}).reduce((a, b) => a + b, 0);
    for (const r of v17.perfect()) ok(r.score === 200 && total(r) === 200, `rally: rallyRev 17, ${r.label}: ${r.score}`);
    for (const r of v17.played()) ok(r.score >= 1, `rally: rallyRev 17, ${r.label} scores at least 1 (${r.score})`);
    for (const r of v17.idle()) ok(r.score === 0, `rally: rallyRev 17, ${r.label}: ${r.score}`);
    ok(v17.older!() === true, "rally: rallyRev 12 keeps its own scoring");
  },
};
