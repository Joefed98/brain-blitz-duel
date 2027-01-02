/**
 * no-overcharge-check (the Overcharge sweep, 24 Dec 2026; docs/gameplay/platform-rules.md "Remove universal Overcharge";
 * docs/gameplay/overcharge-sweep-dec24.md): no game a player can start opens the universal Overcharge window
 * (src/lib/arcade/overcharge.ts, 8 s of double points). ~7 s, no browser, no database.
 *
 *  1. Today's deals: every game on the arcade engine, at every level, on three bank seeds, deals the stamp
 *     practiceStamps.data.ts names, and its start state, built as the server's replay builds it, is read for a window
 *     (`oc`, `ocExtra`, `ocHigh`). A game a player can start (isPlayable) must have none (Joe, 24 Dec 2026).
 *  1b. Retired games are dealt and read the same way. One that still deals a window (Thirteen, pyramidRev 5) is only
 *     named, because nobody can start it; it fails section 1 the moment it leaves RETIRED_TYPES, and this proves so by
 *     taking it out for one reading.
 *  2. The words: a game that deals no window never names Overcharge to a player (the "?" help and score list, the Games
 *     pages' guide at every level, its perfect moment), nor any double-points window under Overdrive's name. The ONE
 *     exception is Circuit Duel's own Overdrive (EXCEPTION below), a faster pulse the player holds whenever they like (circuitRev 3: a
 *     fresh tile counts for more while it is held; it scores nothing itself before); it is proved
 *     to be there and to be no Overcharge window.
 *  3. The detector works: under its era pin, every game that had Overcharge still deals its last Overcharge stamp, and the
 *     window is found on it at every level. (Those stamps keep replaying; each game's own checks prove their scores.)
 *
 * A new arcade game needs a line in OWN_SIMS only if src/lib/replay/steppers.ts doesn't replay it.
 *
 *   bun scripts/no-overcharge-check.ts
 */
import { GAME_GUIDE, GAME_GUIDE_LEVELS } from "../src/components/games/gameGuide.data";
import { chargebankGameOf } from "../src/lib/arcade/chargebank2";
import { circuitGameFor } from "../src/lib/arcade/circuit";
import { divideGameFor } from "../src/lib/arcade/divide";
import { hitmeGameFor } from "../src/lib/arcade/hitme";
import { rounderGameFor } from "../src/lib/arcade/allrounder";
import { oneboltGameFor } from "../src/lib/arcade/onebolt";
import { downhillGameFor } from "../src/lib/arcade/downhill";
import { dualGame } from "../src/lib/arcade/dual";
import { goldrush2GameFor } from "../src/lib/arcade/goldrush2";
import { hotFloorGame } from "../src/lib/arcade/hotFloor";
import { landingGameFor } from "../src/lib/arcade/landing";
import { OC_TICKS } from "../src/lib/arcade/overcharge";
import { rooftopGame } from "../src/lib/arcade/rooftop";
import { slipstreamGameFor } from "../src/lib/arcade/slipstream";
import { stampedeGameFor } from "../src/lib/arcade/stampede";
import { steadyGame } from "../src/lib/arcade/steady";
import { touchdownGameFor } from "../src/lib/arcade/touchdown";
import { pastGameFor } from "../src/lib/arcade/pastlives";
import { senderGameFor } from "../src/lib/arcade/sender";
import { swallowGameFor } from "../src/lib/arcade/swallow";
import { flailAnyGameFor } from "../src/lib/arcade/flailGame";
import {
  isPlayable,
  isRetired,
  PUZZLE_REGISTRY,
  puzzleName,
  RETIRED_TYPES,
  usesArcadeClock,
} from "../src/lib/duel/catalogue";
import type { DealPin } from "../src/lib/duel/dealEra";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { PRACTICE_STAMPS } from "../src/lib/duel/practiceStamps.data";
import { stampSignature } from "../src/lib/duel/practiceStamps";
import { splitPuzzle } from "../src/lib/duel/secrets";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { levelOfPuzzle } from "../src/lib/levels/levels";
import { replayGameFor } from "../src/lib/replay/steppers";
import { PERFECT_MOMENTS } from "../src/lib/words/moments";

let checks = 0;
const failures: string[] = [];
function ok(cond: unknown, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}

const LEVELS = ["easy", "normal", "hard", "expert"] as const;
const SEEDS = [101, 20261017, 987654321];

/** The one power that keeps its own name: Circuit Duel's Overdrive (Joe, 22 Dec 2026). Never add a second. */
const EXCEPTION = { type: "circuit", name: "Overdrive" } as const;

/** The last Overcharge stamp each game dealt, for every game that dealt one and no longer does, and the era pin that deals it. */
const HAD_OVERCHARGE: readonly { type: PuzzleType; field: string; rev: number; pin: DealPin }[] = [
  { type: "breaker", field: "brkRev", rev: 15, pin: "breakerPreCharge" },
  { type: "matchup", field: "matchupRev", rev: 15, pin: "matchupPreRefill" },
  { type: "skyline", field: "skylineRev", rev: 14, pin: "skylinePrePairs" },
  { type: "snake", field: "snakeRev", rev: 17, pin: "snakePreLoops" },
  { type: "blockfall", field: "blockfallRev", rev: 5, pin: "blockfallPreCascade" },
  { type: "hover", field: "hoverRev", rev: 14, pin: "hoverPreRace" },
  { type: "burst", field: "burstRev", rev: 17, pin: "burstPreFusion" },
  { type: "wavefront", field: "wavRev", rev: 18, pin: "wavPreFleet" },
  { type: "pinball", field: "pinRev", rev: 10, pin: "pinballPreCalls" },
  { type: "rally", field: "rallyRev", rev: 16, pin: "rallyPreAttack" },
  { type: "beat", field: "beatRev", rev: 15, pin: "beatPreSong" },
  { type: "cross", field: "crossRev", rev: 17, pin: "crossPreCargo" },
  { type: "ricochet", field: "ricoRev", rev: 8, pin: "ricoPreRace" },
  { type: "bastion", field: "bastionRev", rev: 7, pin: "bastionPreValley" },
  { type: "orbit", field: "orbitRev", rev: 19, pin: "orbitPreRace" },
  { type: "bubble", field: "bubbleRev", rev: 15, pin: "bubblePreRoots" },
  { type: "balltrack", field: "btRev", rev: 10, pin: "balltrackPreLogic" },
  { type: "mahjong", field: "mahjongRev", rev: 5, pin: "mahjongPreBridges" },
  { type: "tripeaks", field: "tripeaksRev", rev: 7, pin: "tripeaksPrePark" },
  { type: "clayshoot", field: "clayRev", rev: 13, pin: "speedPreAgreed" },
  { type: "whack", field: "whackRev", rev: 7, pin: "speedPreAgreed" },
];

type AnyState = Record<string, unknown> & { oc?: { from: number; to: number } };
interface Sim {
  init: (seed: number) => unknown;
}
const num = (p: PuzzleData, key: string): number =>
  Number((p as unknown as Record<string, unknown>)[key]);
/** The arcade games src/lib/replay/steppers.ts doesn't replay, each on the sim its server replay runs. */
const OWN_SIMS: Record<string, (p: PuzzleData) => Sim> = {
  chargebank: (p) => chargebankGameOf(levelOfPuzzle(p), num(p, "bankRev")),
  circuit: (p) => circuitGameFor(levelOfPuzzle(p), num(p, "circuitRev")),
  divide: (p) => divideGameFor(levelOfPuzzle(p), num(p, "divideRev")),
  onebolt: (p) => oneboltGameFor(levelOfPuzzle(p), num(p, "boltRev")),
  hitme: (p) => hitmeGameFor(levelOfPuzzle(p), num(p, "hitRev")),
  allrounder: (p) => rounderGameFor(levelOfPuzzle(p)),
  downhill: (p) => downhillGameFor(levelOfPuzzle(p), num(p, "downhillRev"), (p as unknown as { parAt?: number[] }).parAt),
  dual: () => dualGame,
  goldrush: (p) => goldrush2GameFor(levelOfPuzzle(p), num(p, "goldrushRev") as 2 | 3),
  hotfloor: () => hotFloorGame,
  landing: (p) =>
    landingGameFor(
      levelOfPuzzle(p) ?? "normal",
      (p as Extract<PuzzleData, { type: "landing" }>).arrivals,
      num(p, "landingRev"),
    ),
  rooftop: () => rooftopGame,
  slipstream: (p) => slipstreamGameFor(levelOfPuzzle(p), num(p, "slipstreamRev")),
  stampede: (p) => stampedeGameFor(levelOfPuzzle(p), num(p, "stampedeRev")),
  steady: () => steadyGame,
  touchdown: (p) => touchdownGameFor(levelOfPuzzle(p), num(p, "touchdownRev") as 1 | 2),
  pastlives: (p) => pastGameFor(levelOfPuzzle(p)),
  sender: (p) => senderGameFor(levelOfPuzzle(p), num(p, "senderRev") as 1 | 2 | 3),
  swallow: (p) => swallowGameFor(levelOfPuzzle(p)),
  flail: (p) => flailAnyGameFor(levelOfPuzzle(p), num(p, "flailRev")),
};

/** The round's start state, or null where no sim is known for it. */
function startOf(p: PuzzleData): AnyState | null {
  const sim: Sim | null = OWN_SIMS[p.type]?.(p) ?? replayGameFor(p);
  return sim ? (sim.init(num(p, "seed")) as AnyState) : null;
}
const hasWindow = (s: AnyState): boolean => "oc" in s || "ocExtra" in s || "ocHigh" in s;
const deal = (type: PuzzleType, level: string, bankSeed: number, pin?: DealPin): PuzzleData =>
  generatePuzzle(
    type,
    { unblockRow: null, bankSeed, level } as never,
    pin ? { pins: [pin] } : undefined,
  );

/* ------------------------------------------------------------------ 1. Today's deals */
const arcade = (Object.keys(PUZZLE_REGISTRY) as PuzzleType[]).filter((type) =>
  usesArcadeClock(type),
);
/** Every game whose stamp deals a window today, retired or not, with what was found. */
const dealing = new Map<PuzzleType, string>();
for (const type of arcade) {
  const stamp = PRACTICE_STAMPS[type as keyof typeof PRACTICE_STAMPS] as string;
  const levels = new Set<string>();
  let window = "";
  for (const level of LEVELS) {
    for (const bankSeed of SEEDS) {
      const p = deal(type, level, bankSeed);
      if (level === "normal")
        ok(
          stampSignature(splitPuzzle(p).pub) === stamp,
          `${type}: deals the stamp practiceStamps.data.ts names (${stamp})`,
        );
      const s = startOf(p);
      ok(
        s !== null && typeof s.tick === "number",
        `${type} (${level}): a start state to read (steppers.ts or OWN_SIMS)`,
      );
      if (s && hasWindow(s)) {
        levels.add(level);
        window ||= s.oc ? `ticks ${s.oc.from}-${s.oc.to} on seed ${num(p, "seed")}` : "";
      }
    }
  }
  if (levels.size) dealing.set(type, `${stamp}, at ${[...levels].join(", ")} (${window})`);
}
/** The rule: a game a player can start must not deal the window. */
const breaksRule = (type: PuzzleType): boolean => isPlayable(type) && dealing.has(type);
for (const type of arcade)
  ok(
    !breaksRule(type),
    `${puzzleName(type)} (${type}): today's stamp still deals Overcharge: ${dealing.get(type)}`,
  );

/* ------------------------------------------------------------------ 1b. Retired games that still deal it */
for (const type of dealing.keys()) {
  if (!isRetired(type)) continue;
  console.log(
    `  NOTE ${puzzleName(type)} (${type}) is retired and still deals Overcharge: ${dealing.get(type)}. Bringing it back fails this check.`,
  );
  RETIRED_TYPES.delete(type);
  try {
    ok(breaksRule(type), `${type}: brought back on today's stamp, it would fail this check`);
  } finally {
    RETIRED_TYPES.add(type);
  }
  ok(!breaksRule(type) && isRetired(type), `${type}: is retired again after the reading`);
}

/* ------------------------------------------------------------------ 2. The words */
/** Every string under a value (functions are left out: they need a live puzzle). */
function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  return value && typeof value === "object" ? Object.values(value).flatMap(strings) : [];
}
const WORDS = /overcharge|overdrive/gi;
for (const type of Object.keys(PUZZLE_REGISTRY) as PuzzleType[]) {
  if (dealing.has(type)) continue; // Section 1 or 1b names it, and its help is right to say so while its stamp deals it.
  const surfaces: [string, unknown][] = [
    ["help", PUZZLE_INSTRUCTIONS[type]],
    ["guide", GAME_GUIDE[type]],
    ["guide by level", GAME_GUIDE_LEVELS[type]],
    ["perfect moment", (PERFECT_MOMENTS as Record<string, unknown>)[type]],
  ];
  for (const [surface, value] of surfaces) {
    const said = strings(value).flatMap((s) => s.match(WORDS) ?? []);
    const wrong = said.filter(
      (w) => !(type === EXCEPTION.type && w.toLowerCase() === EXCEPTION.name.toLowerCase()),
    );
    ok(
      wrong.length === 0,
      `${type}: its ${surface} names ${[...new Set(wrong)].join(", ")}, which its stamp doesn't deal`,
    );
  }
}
ok(
  new RegExp(EXCEPTION.name, "i").test(strings(PUZZLE_INSTRUCTIONS[EXCEPTION.type]).join(" ")),
  "Circuit Duel keeps its own Overdrive (its help names it)",
);
for (const level of LEVELS) {
  const s = startOf(deal(EXCEPTION.type, level, SEEDS[0]!))!;
  ok(
    "od" in s && !hasWindow(s),
    `Circuit Duel (${level}): Overdrive is its own held power (od), not an Overcharge window`,
  );
}

/* ------------------------------------------------------------------ 3. The detector works on the old stamps */
for (const { type, field, rev, pin } of HAD_OVERCHARGE) {
  for (const level of LEVELS) {
    const p = deal(type, level, SEEDS[0]!, pin);
    ok(
      num(p, field) === rev,
      `${type} (${level}): ${pin} deals ${field} ${rev}, its last Overcharge stamp (dealt ${num(p, field)})`,
    );
    const s = startOf(p);
    ok(
      s?.oc !== undefined && s.oc.to - s.oc.from === OC_TICKS,
      `${type} (${level}): the window is found on ${field} ${rev}`,
    );
  }
}

if (failures.length) {
  for (const f of failures) console.log(`  FAIL ${f}`);
  console.log(`no-overcharge-check: FAIL (${failures.length} of ${checks})`);
  process.exit(1);
}
console.log(`no-overcharge-check: PASS (${checks} checks, ${arcade.length} arcade games)`);
