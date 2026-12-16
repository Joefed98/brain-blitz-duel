// Frozen legacy transcripts from f2d73cc27 and the new deals. No live data or fixture rewrites in verification.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync, gunzipSync } from "node:zlib";
import { hoverGameFor, hoverCheckpoint, HOVER_CHECKPOINT_INTERVAL } from "../src/lib/arcade/hover";
import { brkAim, breakerGameFor, brkCheckpoint, BRK_CHECKPOINT_INTERVAL } from "../src/lib/arcade/breaker";
import { bfMultiPoints, blockfallGameFor, bfCheckpoint, BF_CHECKPOINT_INTERVAL } from "../src/lib/arcade/blockfall";
import { encodeHoverRun, replayHoverRun } from "../src/lib/duel/hover";
import { encodeBreakerRun, replayBreakerRun } from "../src/lib/duel/breaker";
import { encodeBlockfallRun, replayBlockfallRun } from "../src/lib/duel/blockfall";
import { readHoverWitnesses } from "./hover-level-deal";
import { readBreakerWitnesses } from "./breaker-level-deal";
import { blockfallLimitedEvents } from "./blockfall-limited-oracle";
import { BLOCKFALL_LEVEL_DEALS } from "../src/lib/duel/blockfallLevelDeals.server";
import { BLOCKFALL_DEAL_V2 } from "../src/lib/duel/blockfallDealV2.server";
import type { Level } from "../src/lib/levels/levels";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";

import { withDealOptions } from "../src/lib/duel/dealEra";
import { generateHover } from "../src/lib/duel/hover.server";
import { generateBreaker, generateBlockfall } from "../src/lib/duel/arcade.server";

const levels: Level[] = ["normal", "easy", "hard", "expert"];
const games = {
  hover: [hoverGameFor, hoverCheckpoint, HOVER_CHECKPOINT_INTERVAL, encodeHoverRun, replayHoverRun, 14],
  breaker: [breakerGameFor, brkCheckpoint, BRK_CHECKPOINT_INTERVAL, encodeBreakerRun, replayBreakerRun, 15],
  blockfall: [blockfallGameFor, bfCheckpoint, BF_CHECKPOINT_INTERVAL, encodeBlockfallRun, replayBlockfallRun, 5],
} as const;
type Id = keyof typeof games;
type Proof = { id: Id; level: Level; rev: number; seed: number; raw: string; digest: string };
function transcript(id: Id, level: Level, rev: number, seed: number, log: (number | ArcadeInputEvent)[]) {
  const [make, checkpoint, interval, encode, replay] = games[id];
  const game = make(rev, level);
  if (id === "breaker" && rev < 9) log = (log as ArcadeInputEvent[]).map((e) => ({ ...e, a: Math.min(e.a, 390) }));
  const at = new Map(log.map((e) => [typeof e === "number" ? e : e.t, e]));
  let s = game.init(seed);
  const checkpoints = [];
  while (!game.isOver(s) && s.tick < game.runTicks) {
    const input = at.get(s.tick + 1);
    s = game.step(s as never, (id === "hover" ? !!input : (input ?? null)) as never);
    if (s.tick % interval === 0) checkpoints.push(checkpoint(s as never));
  }
  const inputs = log.filter((e) => (typeof e === "number" ? e : e.t) <= s.tick);
  const raw = encode({
    seed,
    claimedScore: game.score(s as never),
    inputs,
    events: inputs,
    endTick: s.tick,
    checkpoints,
  } as never);
  const result = replay(seed, raw, rev, level);
  assert(!result.flagged, id + " " + rev + " " + result.reason);
  assert.equal(result.score, game.score(s as never));
  return { proof: { id, level, rev, seed, raw, digest: digest(result) }, score: result.score };
}
const digest = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const file = (name: string) => "scripts/fixtures/retro-redesign-" + name + ".json.gz";
const save = (name: string, data: Proof[]) => writeFileSync(file(name), gzipSync(JSON.stringify(data)), { flag: "wx" });
const hover = readHoverWitnesses().levels;
const breaker = readBreakerWitnesses();
const blocks = { normal: BLOCKFALL_DEAL_V2, ...BLOCKFALL_LEVEL_DEALS };
if (process.argv.includes("--legacy")) {
  const rows: Proof[] = [];
  for (const level of levels) {
    const h = hover[level]!.witnesses[0]!,
      b = breaker.find((s) => s.level === level)!.witnesses[0]!;
    const seed = blocks[level][0]!,
      events = blockfallLimitedEvents(seed, 4, level).events;
    for (const id of Object.keys(games) as Id[]) {
      for (let rev = level === "normal" ? 1 : { hover: 11, breaker: 12, blockfall: 2 }[id]; rev < games[id][5]; rev++) {
        const log = id === "hover" ? h.taps : id === "breaker" ? b.events : events;
        rows.push(transcript(id, level, rev, id === "hover" ? h.seed : id === "breaker" ? b.seed : seed, log).proof);
      }
    }
  }
  save("legacy", rows);
  console.log(rows.length, "legacy replays");
}
import { hoverProofTaps } from "./hover-proof-player";
import { bot } from "./arcade-skill-bands/bots/breaker";
import { Human, HUMAN_LIMITS } from "./arcade-skill-bands/human";
import { roomSeed } from "./arcade-skill-bands/games";
const build = process.argv[2];
if (build === "breaker" || build === "hover" || build === "blockfall") {
  const rows: Proof[] = [];
  for (const level of levels) {
    const before = rows.length;
    const candidates =
      build === "hover"
        ? hover[level]!.witnesses
        : build === "breaker"
          ? Array.from({ length: 1200 }, (_, i) => ({ seed: roomSeed(i) }))
          : blocks[level].slice(0, 3).map((seed) => ({ seed }));
    for (const w of candidates) {
      const seed = w.seed;
      const game = hoverGameFor(14, level);
      const log =
        build === "hover"
          ? hoverProofTaps(game, game.init(seed), 160).taps
          : build === "breaker"
            ? bot({
                game: breakerGameFor(15, level),
                seed,
                rev: 15,
                human: new Human("breaker", seed, "perfect", HUMAN_LIMITS),
                fixes: true,
              }).events!
            : blockfallLimitedEvents(seed, 4, level).events;
      const { proof, score } = transcript(build, level, games[build][5], seed, log);
      if (score === 200) rows.push(proof);
      if (build === "hover") console.log(level, seed, score, rows.length - before);
      if (rows.length - before === (build === "hover" ? 24 : 100)) break;
    }
    console.log(build, level, rows.length - before);
    assert(rows.length > before);
  }
  save(build, rows);
}
function proofs(name: string): Proof[] {
  return JSON.parse(gunzipSync(readFileSync(file(name))).toString());
}
if (!build || build === "--deals") {
  const live = ["hover", "breaker", "blockfall"].flatMap(proofs);
  const banks = Object.fromEntries(
    (["hover", "breaker"] as const).map((id) => [
      id,
      Object.fromEntries(levels.map((level) => [level, live.filter((r) => r.id === id && r.level === level).map((r) => r.seed)])),
    ]),
  );
  const source = `// Generated by scripts/retro-redesign-proof.ts --deals. Logs stay outside the client.
import type { Level } from "../levels/levels";

const banks: Record<"breaker" | "hover", Record<Level, number[]>> = ${JSON.stringify(banks).replaceAll('],"', '],\n"')};

export function retroDeal(game: keyof typeof banks, level: Level | null | undefined, seed: number): number {
  const list = banks[game][level ?? "normal"];
  return list[((seed % list.length) + list.length) % list.length]!;
}
`;
  const path = "src/lib/duel/retroFiveDeals.server.ts";
  if (build) writeFileSync(path, source);
  else assert.equal(readFileSync(path, "utf8"), source);
  for (const level of levels) {
    const stamps = () => [generateHover(level).hoverRev, generateBreaker(level).brkRev, generateBlockfall(level).blockfallRev];
    assert.deepEqual(stamps(), [14, 15, 5]);
    assert.deepEqual(withDealOptions({ pins: ["hoverPreZoom", "breakerPreSmooth", "blockfallPreChain"] }, stamps), [13, 14, 4]);
    assert.equal(hoverGameFor(14, level).init(1).discR, 13.5 * 256);
  }
  for (const width of [36, 84, 112]) {
    const half = width * 128;
    assert.deepEqual(brkAim(0, width), [0, -1000000]);
    assert.deepEqual(brkAim(half, width), [866025, -500000]);
    for (let x = 1; x <= half; x++) {
      const [dx, dy] = brkAim(x, width);
      assert(dx > brkAim(x - 1, width)[0]);
      assert.deepEqual(brkAim(-x, width), [-dx, dy]);
    }
  }
  assert.equal(bfMultiPoints({ doubles: 0, triples: 1, quads: 0, backToBack: 1 }), 16);
  const old = proofs("legacy");
  assert.equal(old.length, 58);
  for (const row of [...old, ...live]) {
    const result = games[row.id][4](row.seed, row.raw, row.rev, row.level);
    assert(!result.flagged);
    assert.equal(digest(result), row.digest);
    if (live.includes(row)) assert.equal(result.score, 200);
  }
  for (const id of Object.keys(games) as Id[])
    for (const level of levels) {
      const runs = live.filter((r) => r.id === id && r.level === level && r.rev === games[id][5]);
      assert.equal(new Set(runs.map((r) => r.seed)).size, runs.length);
      assert(runs.length >= { hover: 16, breaker: 100, blockfall: 3 }[id]);
      console.log(id, level, runs.length, "perfect");
    }
  console.log(old.length, "unchanged");
}
