import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import assert from "node:assert/strict";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { replayBubbleRun } from "../src/lib/duel/bubble";
import { replayInkBridgeRun } from "../src/lib/duel/inkBridge";
import { skylineStdParts } from "../src/lib/arcade/skyline";
import { bubbleStdParts } from "../src/lib/arcade/bubble";
import { createHash } from "node:crypto";
import { GAME_BY_TYPE, roomSeed } from "./arcade-skill-bands/games";
import { introExample, playDemoRun } from "./action-demos-lib";
import { readLadderWitnesses } from "./swing-ladder-deal";
import { flipGameFor, WALL_MOVE, flipGraceScore } from "../src/lib/arcade/flip";
import {
  moonDeal,
  moonInput,
  moonStdParts,
  MOON_GESTURE_STD_SPEC,
} from "../src/lib/arcade/ricochetNinja";
import { swingSlideParts } from "../src/lib/arcade/swing";
import { inkV13Score, INK_V18_STD } from "../src/lib/arcade/inkBridge";
import { blockfallStdParts, BF_CHAIN_SPEC } from "../src/lib/arcade/blockfall";
import { hoverStandardParts } from "../src/lib/arcade/hover";
import { breakerLadderParts } from "../src/lib/arcade/breaker";
import { crossFlowScore, CROSS_FAST_STD } from "../src/lib/arcade/cross";
import { entry as cross15 } from "./arcade-standard/archive/cross";
import { entry as beat15 } from "./arcade-standard/archive/beat";
import { entry as pinball10 } from "./arcade-standard/archive/pinball";
import { entry as rally16 } from "./arcade-standard/archive/rally";
import { entry as burst15 } from "./arcade-standard/archive/burst";
import { entry as breaker14 } from "./arcade-standard/archive/breaker";
import { entry as wavefront17 } from "./arcade-standard/archive/wavefront";
import { bot as crossingPlayer } from "./arcade-skill-bands/bots/cross";
import { Human, HUMAN_LIMITS } from "./arcade-skill-bands/human";
import { wavStdScore, WAV_RETRO_STD } from "../src/lib/arcade/wavefront";
import { burstStdParts } from "../src/lib/arcade/burst";
import {
  MAHJONG_BRIDGE_SPEC,
  mahjongBridgeBuild,
  mahjongStdParts,
  MAHJONG_INPUT_TAP,
} from "../src/lib/arcade/mahjong";
import { MAHJONG_BRIDGE_DEALS } from "../src/lib/duel/mahjongBridgeDeals.server";
import { freecellFlawless, tripeaksFlawless } from "./cards/flawless";
import { skylineProofRun } from "./skyline-ladder-deal";
import { entry as flipArchive } from "./arcade-standard-archive/flip";
import { entry as orbitArchive } from "./arcade-standard-archive/orbit";
import { entry as swingArchive } from "./arcade-standard-archive/swing";
import { entry as ricochetArchive } from "./arcade-standard-archive/ricochet";
import { placeholderRun } from "../src/lib/arcade/introDemo";
import { firstEntry as outpostFirstEntry } from "./arcade-standard/outpost";
import { outpostCrossingEntry } from "./outpost-crossing-entry";
import type { StdEntry } from "./arcade-standard/entry";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { inkAnchorEntry } from "./ink-anchor-entry";
import { inkPluckEntry } from "./ink-pluck-entry";
import { inkFlexEntry } from "./ink-flex-entry";
import { leanEntry } from "./arcade-standard/tilt";
const load = (file: string) =>
  JSON.parse(
    gunzipSync(
      readFileSync("scripts/fixtures/" + file + ".json.gz"),
    ).toString(),
  );
const revisions = {
  blockfall: 5,
  breaker: 15,
  burst: 17,
  cross: 17,
  flip: 15,
  hover: 14,
  inkbridge: 18,
  mahjong: 6,
  ricochet: 8,
  swing: 20,
  wavefront: 18,
};
type Id = keyof typeof revisions;
const specs = {
  blockfall: BF_CHAIN_SPEC,
  cross: CROSS_FAST_STD,
  inkbridge: INK_V18_STD,
  mahjong: MAHJONG_BRIDGE_SPEC,
  ricochet: MOON_GESTURE_STD_SPEC,
  wavefront: WAV_RETRO_STD,
};
const parts = {
  blockfall: blockfallStdParts,
  breaker: breakerLadderParts,
  burst: burstStdParts,
  cross: crossFlowScore,
  flip: flipGraceScore,
  hover: hoverStandardParts,
  inkbridge: inkV13Score,
  mahjong: mahjongStdParts,
  ricochet: moonStdParts,
  swing: swingSlideParts,
  wavefront: wavStdScore,
};
function route(id: Id | "bubble", seed: number, events: ArcadeInputEvent[]) {
  const spec = GAME_BY_TYPE.get(id)!;
  const rev = id === "bubble" ? 15 : revisions[id];
  const game = spec.gameFor(rev, seed);
  let s = game.init(seed);
  const byTick = new Map(events.map((e) => [e.t, e]));
  const checkpoints = [];
  while (!game.isOver(s) && s.tick < game.runTicks) {
    s = game.step(s, byTick.get(s.tick + 1) ?? null);
    if (s.tick % (spec.checkpointEvery ?? 300) === 0)
      checkpoints.push(spec.checkpoint(s));
  }
  const body = {
    seed,
    claimedScore: game.score(s),
    events,
    inputs: [],
    taps: [],
    endTick: s.tick,
    checkpoints,
  };
  return { seed, raw: spec.encode(body, rev, seed) };
}
type RouteWitness = {
  type: string;
  level: string | null;
  seed: number;
  events: ArcadeInputEvent[];
};
type Log = { seed: number; raw: string };
function proofs(id: Id): Log[] {
  if (id === "mahjong")
    return Array.from({ length: 40 }, (_, i) => {
      const seed = MAHJONG_BRIDGE_DEALS.normal[i]!;
      return route(
        id,
        seed,
        mahjongBridgeBuild(seed, "normal")
          .order.flat()
          .map((a, i) => ({
            t: i + 1,
            k: MAHJONG_INPUT_TAP,
            a,
            b: 0,
            c: 0,
            d: 0,
          })),
      );
    });
  if (id === "flip" || id === "swing" || id === "ricochet") {
    const p = introExample(id, newer[id] ? [newer[id]!.pin] : []),
      seed = (p as { seed: number }).seed;
    const events: ArcadeInputEvent[] = [];
    if (id === "flip") {
      let wall = 0;
      function move(t: number, to: number) {
        const d = (to - wall + 4) % 4;
        events.push({
          t,
          k: 0,
          a: d === 2 ? 0 : d === 1 ? 1 : -1,
          b: 0,
          c: 0,
          d: 0,
        });
        wall = to;
      }
      for (const [i, g] of flipGameFor(15, null)
        .init(seed)
        .corridor!.gates.entries()) {
        const last = g.at - 3 - WALL_MOVE + 1;
        if (i % 2 === 0)
          move(
            last - WALL_MOVE - 3,
            (wall + ((wall + 1) % 4 === g.open ? 2 : 1)) % 4,
          );
        move(last, g.open);
      }
    } else if (id === "swing") {
      const log = readLadderWitnesses("normal").witnesses.find(
        (w) => w.seed === seed,
      )!;
      for (const [t, k, a] of log.events) {
        assert(t !== undefined && k !== undefined && a !== undefined);
        events.push({ t, k, a, b: 0, c: 0, d: 0 });
      }
    } else events.push(...moonDeal(seed, 8, null).witness.map(moonInput));
    return [
      {
        seed,
        raw: playDemoRun(id, p, () => ({ events, taps: [] }), "perfect", 1).raw,
      },
    ];
  }
  if (id === "inkbridge")
    return (load("strategy-visual-proofs") as RouteWitness[])
      .filter((w) => w.type === id && !w.level)
      .slice(0, 3)
      .map((w) => route(id, w.seed, w.events));
  if (id === "cross")
    return [301794028, 992653281, 1453580015].map((seed) => {
      const game = GAME_BY_TYPE.get(id)!.gameFor(17, seed);
      const { events } = crossingPlayer({
        game,
        seed,
        rev: 17,
        human: new Human(id, seed, "perfect", HUMAN_LIMITS),
        fixes: true,
      });
      return route(id, seed, events!);
    });
  if (id === "wavefront")
    return load("retro-b-wins").wavefront.normal.slice(0, 3);
  return load(id === "burst" ? "burst17-wins" : "retro-redesign-" + id)
    .filter((w: Log & { level: string }) => w.level === "normal")
    .slice(0, 4);
}
// Changed 22 Dec 2026 (routine consequence of outpostRev 2): outpostRev 1's entry too.
// Changed 22 Dec 2026 (routine consequence of tiltRev 15): tiltRev 14's entry and its proofs still run, archived.
// Changed 2 Jan 2027 (routine consequence of outpostRev 3): outpostRev 2's entry too.
export const historicalEntries: StdEntry[] = [leanEntry, outpostFirstEntry, outpostCrossingEntry];
const expected = {
  blockfall: { core: 95, pieces: 65, multi: 24, low: 16 },
  breaker: { core: 140, clear: 10, speed: 20, gold: 30 },
  burst: { core: 140, clear: 35, gold: 25 },
  cross: { core: 150, streak: 30, fast: 20 },
  flip: { core: 100, sweets: 60, doubles: 20, flow: 20 },
  hover: { core: 120, chains: 30, gold: 20, tight: 20, centre: 10 },
  inkbridge: { core: 120, par: 30, tricks: 20, clovers: 10, speed: 20 },
  mahjong: { core: 160, speed: 40 },
  ricochet: { core: 125, flow: 30, rides: 30, scrolls: 15 },
  swing: { core: 110, par: 40, gates: 10, streak: 40 },
  wavefront: { core: 130, boss: 20, speed: 10, saucers: 30, weak: 10 },
};
/**
 * Games whose rooms have moved past this table's stamp (the gameplay build, 22 Dec 2026): the entry they had stays in
 * arcade-standard/archive/, and both it and this table's own entry are still proved, as archived ones.
 */
const moved: Partial<Record<string, StdEntry>> = { beat: beat15, breaker: breaker14, burst: burst15, cross: cross15, pinball: pinball10, rally: rally16, wavefront: wavefront17 };
/** A game whose rooms now deal a stamp past the archive here: the archive's own entry, and the pin that deals its stamp. */
const newer: Partial<Record<Id, { entry: StdEntry; pin: string }>> = {
  flip: { entry: flipArchive, pin: "flipPreCave" },
  ricochet: { entry: ricochetArchive, pin: "ricoPreRace" },
  swing: { entry: swingArchive, pin: "swingPreRace" },
};
const archivedOnce = new Set<StdEntry>();
export function currentEntry(old: StdEntry): StdEntry {
  const archived = moved[old.type];
  if (archived && archived !== old) {
    // Once: a game's `earlier` entry (Breaker's brkRev 16, crossRev 18's) comes through here too.
    if (!archivedOnce.has(archived)) {
      archivedOnce.add(archived);
      historicalEntries.push(currentEntry(archived));
    }
    return old;
  }
  // Orbit's entry for the stamp before the race (orbitRev 19) proves itself on its own courses: asserted beside the live one.
  if (old.type === "orbit" && old !== orbitArchive) historicalEntries.push(orbitArchive);
  const past = newer[old.type as Id];
  if (past && past.entry !== old) {
    // The dealt stamp's own entry proves the live game; the archived one keeps every assertion it had (once: a game's
    // `earlier` entry, flipRev 16's, comes through here too).
    if (!archivedOnce.has(past.entry)) {
      archivedOnce.add(past.entry);
      historicalEntries.push(currentEntry(past.entry));
    }
    return old;
  }
  if (
    old.type === "skyline" ||
    old.type === "bubble" ||
    old.type === "freecell" ||
    old.type === "tripeaks"
  ) {
    const id = old.type;
    // Changed 22 Dec 2026 (routine consequence of bubbleRev 16): Coral Pop's proof run here is bubbleRev 15's, kept on it
    // (coral-roots-check replays bubbleRev 16's).
    // High Rise's archive (its proof, parts and pinned prefix) is skylineRev 14's; skylineRev 15's own entry proves the dealt game.
    // Changed 2 Jan 2027 (the arcade difficulty pass): Free Cell's and Summit's proof run here is revision 8's, kept on it
    // (arcade-difficulty-check replays revision 9's).
    const proofRev = id === "bubble" ? 15 : id === "skyline" ? 14 : 8;
    return {
      ...old,
      extra: async (ok) => {
        await old.extra?.(ok);
        let proof: Log;
        if (id === "skyline") {
          // skylineRev 14's own deal (rooms deal skylineRev 15 since 22 Dec 2026).
          const p = introExample(id, ["skylinePrePairs"]);
          proof = {
            seed: (p as { seed: number }).seed,
            raw: playDemoRun(
              id,
              p,
              () => ({ taps: skylineProofRun(p as never).taps }),
              "perfect",
              1,
            ).raw,
          };
        } else if (id === "bubble") {
          const w = (load("strategy-visual-proofs") as RouteWitness[]).find(
            (w) => w.type === id && !w.level,
          );
          assert(w);
          proof = route(id, w.seed, w.events);
        } else
          proof = {
            seed: 0,
            raw:
              id === "freecell"
                ? freecellFlawless(0, 20, 8).raw
                : tripeaksFlawless(0, 15, 8).raw,
          };
        if (id === "skyline" || id === "bubble") {
          const replay = GAME_BY_TYPE.get(id)!.replay(
            proof.seed,
            proof.raw,
            proofRev,
          );
          const values = (id === "skyline" ? skylineStdParts : bubbleStdParts)(
            replay.state,
          );
          const limits =
            id === "skyline"
              ? { core: 140, perfects: 30, streak: 10, gold: 20 }
              : {
                  core: 120,
                  clear: 10,
                  speed: 10,
                  chests: 30,
                  banks: 15,
                  combos: 15,
                };
          assert.deepEqual(
            values?.map((p) => [p.key, p.points, p.max]),
            Object.entries(limits).map(([k, v]) => [k, v, v]),
          );
        }
        probe(id, proofRev, proof, ok);
      },
    };
  }
  if (!Object.hasOwn(revisions, old.type)) return old;
  // A game re-stamped since (Blockzone's blockfallRev 6, 22 Dec 2026): its own entry stands, and the file's `earlier`
  // entry comes through here for the revision below.
  if (old.rev > revisions[old.type as Id]) return old;
  const id = old.type as Id,
    rev = revisions[id],
    engine = GAME_BY_TYPE.get(id)!;
  historicalEntries.push(old);
  const spec = specs[id as keyof typeof specs];
  const shape = spec?.parts ?? old.parts;
  const limits = expected[id];
  const help =
    id === "cross"
      ? {
          terms: [
            "Rows and crossings",
            "No-stop streak",
            "Fast docks",
            "hit costs 15",
          ],
        }
      : old.help;
  let first: Log;
  const entry: StdEntry = {
    type: id,
    field: old.field,
    rev,
    before: {
      blockfall: 4,
      breaker: 14,
      burst: 16,
      cross: 16,
      flip: 14,
      hover: 13,
      inkbridge: 17,
      mahjong: 5,
      ricochet: 7,
      swing: 19,
      wavefront: 17,
    }[id],
    parts: shape,
    ...(spec ? { spec } : {}),
    ...(old.liveSpec ? { liveSpec: true } : {}),
    ...(help ? { help } : {}),
    perfect() {
      const rows = proofs(id);
      first = rows[0]!;
      return rows.map(({ seed, raw }: { seed: number; raw: string }) => {
        const r = engine.replay(seed, raw, rev);
        assert(!r.flagged, id + " flagged " + seed);
        const actual = parts[id](r.state);
        assert(actual);
        const values = Array.isArray(actual)
          ? Object.fromEntries(actual.map((p) => [p.key, p.points]))
          : Object.fromEntries(
              Object.keys(limits).map((k) => [k, readPoints(actual, k)]),
            );
        const maxima = Array.isArray(actual)
          ? Object.fromEntries(actual.map((p) => [p.key, p.max]))
          : undefined;
        return {
          label: id + " replay " + seed,
          score: r.score,
          parts: values,
          ...(maxima ? { partMaxes: maxima } : {}),
        };
      });
    },
    idle: () =>
      [0, 1].map((n) => {
        const seed = roomSeed(n),
          game = engine.gameFor(rev, seed);
        return {
          label: "untouched " + seed,
          score: game.score(game.init(seed)),
        };
      }),
    extra(ok) {
      probe(id, rev, first, ok);
      if (id === "inkbridge") inkChecks(ok);
      ok(
        JSON.stringify(shape.map((p) => [p.key, p.max])) ===
          JSON.stringify(Object.entries(limits)),
        id + " independent ordered maxima",
      );
    },
  };
  // Changed 22 Dec 2026 (routine consequence of inkRev 19): rooms deal Rainbow Bridge's flexible ink, so its live entry is
  // inkRev 19's (ink-flex-entry.ts); inkRev 18's proofs all still run, as an archived entry. Its help is inkRev 19's now.
  if (id === "inkbridge") {
    const { help: _live, ...ribbon } = entry;
    // Changed 26 Dec 2026 (routine consequence of inkRev 20): the live entry is inkRev 20's (ink-anchor-entry.ts); inkRev 19's
    // proofs all still run, archived, but for the help and the live band, which are inkRev 20's now.
    const { help: _was, liveSpec: _band, ...flex } = inkFlexEntry;
    // Changed 1 Jan 2027 (routine consequence of inkRev 22): the same for inkRev 21's, now ink-pluck-entry.ts is the live one.
    const { help: _said, liveSpec: _band21, ...anchors } = inkAnchorEntry;
    historicalEntries.push(ribbon, flex, anchors);
    return inkPluckEntry;
  }
  return entry;
}
function prefix(raw: string, t: number, score: number) {
  const fields = raw.split("~")[0]!.split("|");
  const inputs = fields[2]!.split(",").filter((e) => parseInt(e, 10) <= t);
  return [
    fields[0],
    score,
    inputs.join(","),
    t,
    fields[4]!
      .split(",")
      .filter((e) => parseInt(e, 10) <= t)
      .join(","),
  ].join("|");
}

// Pinned independently of the score reported by the run. Keep both tick and score fixed.
// A prefix retains the checkpoints through its last tick and carries its own claim.
const partial = {
  blockfall: [2700, 185],
  breaker: [1662, 8],
  burst: [2272, 113],
  cross: [520, 82],
  flip: [1800, 145],
  hover: [1729, 117],
  inkbridge: [833, 76],
  mahjong: [36, 80],
  ricochet: [1800, 174],
  swing: [2348, 125],
  wavefront: [2280, 112],
  bubble: [780, 131],
  skyline: [720, 144],
  tripeaks: [345, 107],
  freecell: [230, 39],
} as const;
function probe(
  id: keyof typeof partial,
  rev: number,
  { seed, raw }: Log,
  ok: (cond: boolean, label: string) => void,
) {
  const spec = GAME_BY_TYPE.get(id)!;
  const replay = (log: string) => spec.replay(seed, log, rev);
  archivedGrades(id, ok);
  const [tick, points] = partial[id];
  const win = replay(raw),
    part = replay(prefix(raw, tick, points)),
    idle = replay(placeholderRun(seed));
  const falseClaim = replay(raw.replace(/^([^|]+)\|[^|]+/, "$1|0"));
  ok(!win.flagged && win.score === 200, id + " full server replay");
  ok(
    !part.flagged && part.state.tick === tick && part.score === points,
    id + " intermediate replay " + tick + " earns " + points,
  );
  ok(!idle.flagged && idle.score === 0, id + " idle log scores zero");
  ok(
    falseClaim.flagged && falseClaim.score === 200,
    id + " wrong claim flagged and recomputed",
  );
}

function readPoints(actual: object, k: string): number {
  const value = Reflect.get(actual, k) ?? Reflect.get(actual, "features")?.[k];
  assert(Number.isInteger(value), "Missing component " + k);
  return value;
}
function archivedGrades(
  id: keyof typeof partial,
  ok: (cond: boolean, label: string) => void,
) {
  if (["flip", "skyline", "swing", "ricochet"].includes(id)) {
    let count = 0;
    for (const { puzzle, raw, result } of load("action-f2d73cc27")) {
      if (puzzle.type !== id) continue;
      count++;
      const actual = gradeAnswer(puzzle, raw, 0);
      const stable = JSON.parse(
        JSON.stringify(actual, (k, v) =>
          ["diag", "clientLag", "replayMs"].includes(k) ? undefined : v,
        ),
      );
      assert.deepEqual(stable, result);
    }
    ok(count === 8, id + " eight archived full grades");
  }
  if (id === "bubble" || id === "inkbridge") {
    const rows = [
      ...load("strategy-redesign-legacy"),
      ...load("strategy-visual-legacy"),
    ];
    ok(rows.length === 49, id + " complete Strategy archive");
    for (const w of rows) {
      if (w.type !== id) continue;
      const r = (id === "bubble" ? replayBubbleRun : replayInkBridgeRun)(
        w.seed,
        w.raw,
        w.rev,
        w.level,
      );
      const hash = createHash("sha256")
        .update(JSON.stringify(r.state))
        .digest("hex");
      ok(
        !r.flagged && r.score === w.score && hash === w.sha,
        id + " preserved rev " + w.rev + " seed " + w.seed,
      );
    }
  }
}
import { visualDeals } from "../src/lib/duel/strategyDeals.server";
import {
  prepareSkyOracle,
  INK_INPUT_STROKE,
  INK_LEVELS,
  INK_CLOUD_LEVELS,
  INK_V13_CLOVERS,
} from "../src/lib/arcade/inkBridge";
import { inkOracleRun } from "./ink-x200-oracle";

function inkChecks(ok: (cond: boolean, label: string) => void) {
  const normal = visualDeals.inkbridge.normal;
  const spec = GAME_BY_TYPE.get("inkbridge")!;
  const shape = Object.entries(expected.inkbridge);
  for (const n of [0, 7, 19]) {
    const seed = normal[n]!;
    prepareSkyOracle(seed, null, 18);
    const o = inkOracleRun(seed, 18);
    const log = route("inkbridge", seed, o.events);
    const r = spec.replay(seed, log.raw, 18);
    ok(
      !r.flagged &&
        o.levels === INK_LEVELS &&
        o.replayed === 200 &&
        o.score === 200 &&
        r.score === 200,
      "Ink Ribbon live oracle " + n,
    );
    const pts = inkV13Score(r.state);
    assert.deepEqual(
      Object.entries({ core: pts.core, ...pts.features }),
      shape,
    );
  }
  for (const n of [0, 1]) {
    const seed = normal[n]!;
    for (const stroke of [false, true]) {
      const log = route(
        "inkbridge",
        seed,
        stroke
          ? [{ t: 30, k: INK_INPUT_STROKE, a: 100, b: 100, c: 1, d: 0 }]
          : [],
      );
      const replay = spec.replay(seed, log.raw, 18);
      ok(
        !replay.flagged && replay.score === (stroke ? 1 : 0),
        "Ink Ribbon " + n + (stroke ? " unreleased stroke" : " idle"),
      );
    }
  }
  const game = spec.gameFor(18, normal[3]!);
  const full = {
    ...game.init(normal[3]!),
    acted: 1,
    levels: INK_LEVELS,
    ended: 1,
    endedTick: 1800,
    tick: 1800,
    inkPar: 1000 * INK_LEVELS,
    parLevels: INK_LEVELS,
    tricks: INK_CLOUD_LEVELS,
    shamrocks: INK_V13_CLOVERS,
  };
  const pts = inkV13Score(full);
  ok(game.score(full) === 200, "Ribbon built clear");
  assert.deepEqual(Object.entries({ core: pts.core, ...pts.features }), shape);
}
