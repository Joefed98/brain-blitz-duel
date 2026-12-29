/**
 * The signed result lines of the Retro boxes (docs/design/signed-dec-2026/<id>/box), each only when the stored result says
 * it (src/lib/roundEnd/storedRun.ts); null keeps the reveal's own line. No figure is worked out here.
 */
import { puzzleTimeLimitMs } from "@/lib/duel/catalogue";
import type { StoredRun } from "@/lib/roundEnd/storedRun";

type Line = (run: StoredRun) => string | null;
const TIME = "Time ran out";

/** Tempo: the deck's green readout on the first row, the drawer's line on the second (BeatBox parts them). */
export const beatBoxLine: Line = ({ extra, correct, line }) => {
  const { perfect, hits, misses, noteCount } = extra;
  if (typeof perfect !== "number" || typeof hits !== "number" || typeof misses !== "number") return null;
  const every = misses === 0 && perfect === noteCount;
  // The hits and misses are the whole song's; the shared notes' credit is only theirs, so each says what it counts (the
  // whole-app audit's finding 12, 26 Dec 2026: "8 hits 112 misses" stood over "4 % of 68 notes").
  const said = / credit across /.test(line) ? `Shared notes: ${line.replace(/ notes$/, "")}` : line;
  return `Whole song   ${every || correct ? `${perfect} perfect` : `${hits} hits`}   ${misses} ${misses === 1 ? "miss" : "misses"}\n${every ? "Every note perfect" : said}`;
};

export const burstBoxLine: Line = ({ extra }) => (extra["done"] ? "Chamber cleared" : extra["lives"] === 0 ? "Last life lost" : TIME);

/** Which loss took the last life, open space or a ship, is not stored. */
export const crossBoxLine: Line = ({ extra, puzzle }) => {
  if (extra["survived"]) return "All five bays supplied";
  // The puzzle's clock holds 3 s of grace past the run: 90 s on crossRev 18, 75 s on 19.
  if (!(Number(extra["endedSeconds"]) >= puzzleTimeLimitMs(puzzle) / 1000 - 3)) return null;
  // A second deck reached with cargo, no delivery since and no life lost: the cargo is still in hand.
  return extra["livesLost"] === 0 && Number(extra["cargoDecks"]) > Number(extra["crossings"]) ? `${TIME} with cargo` : TIME;
};

/** Won at 150: a win short of the fourth finish has no signed line. */
export const rallyBoxLine: Line = ({ extra, score }) => {
  if (Number(extra["standards"]) + Number(extra["difficults"]) >= 4 && score >= 150) return "Fourth finish landed";
  if (score >= 150) return null;
  return extra["lives"] === 0 ? "Last blue ball lost" : TIME;
};

export const wavefrontBoxLine: Line = ({ extra }) =>
  extra["bossKilled"] ? "Mothership destroyed" : extra["breached"] ? "Defence line breached" : extra["lives"] === 0 ? "Last fighter lost" : TIME;

export const pinballBoxLine: Line = ({ extra }) => (extra["tableLit"] ? "Every goal lit" : extra["ballsLeft"] === 0 ? "Last ball drained" : TIME);
