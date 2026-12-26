/**
 * Rally on the arcade scoring standard (docs/arcade-standard/rally.md): rallyRev 17 since 22 Dec 2026, setups and
 * finishes (finishes, gold returns, setups, blue returns). Perfect runs are the deal's own witnesses
 * (scripts/rally17-deal.ts), replayed by the server. Played: one drag, and a slow sweep. Idle: no input, 0.
 */
import { ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { rallyAttackParts, RALLY_ATTACK_STD, RALLY_REV_ATTACK } from "../../src/lib/arcade/rallyAttack";
import { rallyGameFor, rallyStdParts, RALLY_REV_CURVE } from "../../src/lib/arcade/rally";
import { finishRun, serverAttack } from "../rally-attack-player";
import { LEVELS, readWins } from "../rally17-deal";
import type { StdEntry, StdRun } from "./entry";

const seeds = () => readWins().normal.slice(0, 2).map((w) => w.seed);
const drag = (t: number, a: number): ArcadeInputEvent => ({ t, k: ARCADE_INPUT_DRAG, a, b: 0, c: 0, d: 0 });
const played = (seed: number, events: ArcadeInputEvent[]): number => {
  const r = serverAttack(seed, "normal", finishRun(seed, "normal", events).raw);
  return r.flagged ? -1 : r.score;
};

export const entry: StdEntry = {
  type: "rally",
  field: "rallyRev",
  rev: RALLY_REV_ATTACK,
  before: RALLY_REV_ATTACK - 1,
  parts: RALLY_ATTACK_STD.parts,
  spec: RALLY_ATTACK_STD,
  liveSpec: true,
  perfect: (): StdRun[] => {
    const wins = readWins();
    return LEVELS.flatMap((level) => wins[level].slice(0, 3).map(({ seed, raw }) => {
      const r = serverAttack(seed, level, raw);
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
  older: () => rallyStdParts(rallyGameFor(RALLY_REV_CURVE).init(4242)) === null,
};
