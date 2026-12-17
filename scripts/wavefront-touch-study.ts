import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { writeFileSync } from "node:fs";
import {
  wavShipY,
  wavCheckpoint,
  wavWorldH,
  WAV_CHECKPOINT_INTERVAL,
  WAV_CHECKPOINT_KEYS,
  type WavState,
} from "../src/lib/arcade/wavefront";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { retroSeeds } from "../src/lib/duel/retroDeals.server";
import { makeArcadeRun } from "../src/lib/duel/arcadeRun";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { Human, HUMAN_LIMITS, type SkillLevel } from "./arcade-skill-bands/human";
import { bot, touch, wavefrontBotOptions } from "./wavefront-touch-bot";
import { pointer, experiment } from "./wavefront-touch";

const [version, mode, ms] = process.argv.slice(2);
assert(version === "A" || version === "C");
const level = process.argv[5] ?? "expert";
assert(level === "expert" || level === "hard" || level === "easy" || level === "normal");
assert(version === "A" || level === "expert");
const game = experiment(version, level),
  delay = Number(ms ?? 0);
const codec = makeArcadeRun({
  game,
  tag: "wavefront",
  checkpoint: wavCheckpoint,
  keys: WAV_CHECKPOINT_KEYS,
  interval: WAV_CHECKPOINT_INTERVAL,
});
const dealt = generatePuzzle("wavefront", { level });
assert(dealt.type === "wavefront" && dealt.wavRev === 18);
const puzzle = dealt;
assert(["trial", "repeat", "search", "warning"].includes(mode!));
assert(mode === "trial" ? [0, 3, 6].includes(delay) : delay === 0);
function play(seed: number, skill: SkillLevel, noise: number) {
  const finger = pointer(game, wavWorldH(game.init(seed)));
  const history: WavState[] = [];
  const queue = new Map<number, ArcadeInputEvent>();
  const checkpoints: ReturnType<typeof wavCheckpoint>[] = [];
  let w = 1,
    divers = 0,
    bolts = 0,
    s = game.init(seed);
  const hits: number[] = [];
  bot({
    seed,
    rev: 18,
    human: new Human("wavefront", seed ^ noise, skill, HUMAN_LIMITS),
    fixes: true,
    game: {
      ...game,
      step(prev: WavState, input: ArcadeInputEvent | null) {
        history.push(prev);
        if (input) queue.set(input.t + delay, input);
        const t = prev.tick + 1,
          e = queue.get(t);
        if (e) assert(Math.abs(e.a - prev.aimX) <= touch.speed);
        s = game.step(prev, e ? finger.sample(t, e.a, e.c) : null);
        if (!s.boss && s.wave <= 5) w = Math.max(w, s.wave);
        if (s.lives < prev.lives) {
          hits.push(t);
          if ((s.rammed ?? 0) > (prev.rammed ?? 0)) divers++;
          else bolts++;
        }
        if (t % WAV_CHECKPOINT_INTERVAL === 0) checkpoints.push(wavCheckpoint(s));
        return s;
      },
    },
  });
  const score = game.score(s);
  const raw = codec.encode({
    seed,
    claimedScore: score,
    endTick: s.tick,
    events: finger.events,
    checkpoints,
  });
  if (mode === "search" && score !== 200) return;
  const result = codec.replay(seed, raw);
  assert(!result.flagged && result.score === score && result.state.heavies === s.heavies);
  if (version === "A") {
    const g = gradeAnswer({ ...puzzle, seed }, raw, 0);
    assert(g.score === score && g.extra?.["flagged"] === false);
  }
  // Local forks preserve the pre-hit prefix. Try sustained travel either way
  // and short dodges, holding position until 12 ticks after the original hit.
  function escape(hit: number, speed: number) {
    for (const lead of [1, 3, 6, 9, 12, 15, 18, 24, 30, 45])
      for (const dir of [-1, 1])
        for (const dist of [60, 390]) {
          let a = history[hit - lead]!;
          const start = a.aimX,
            lives = a.lives;
          if (speed !== 6 && !a.chargeAt) continue;
          while (
            a.tick < hit + 12 &&
            !game.isOver(a) &&
            a.tick < game.runTicks &&
            a.lives === lives
          ) {
            const x = Math.max(
              0,
              Math.min(390, start + dir * Math.min(dist, (a.tick + 1 - hit + lead) * speed)),
            );
            a = game.step(a, x === a.aimX ? null : { k: 7, t: a.tick + 1, a: x, b: 0, c: 0, d: 0 });
          }
          if (a.lives === lives) return lead;
        }
    return 0;
  }
  // Trace the nearest-time overlapping red back to its first visible tick.
  // Use the shortest warning if multiple bolts hit together.
  function warning(hit: number) {
    const p = history[hit - 1]!,
      q = history[hit] ?? s;
    if (q.rammed !== p.rammed) return "ram";
    const y = wavShipY(p);
    const ages = p.reds
      .filter(
        (r) =>
          Math.abs(r.x / 256 - q.shipX) < 28 &&
          (r.y + p.redSpeed) / 256 >= y - 32 &&
          (r.y + p.redSpeed) / 256 <= y + 20,
      )
      .map((r) => {
        let t = hit - 1,
          h = r.y;
        while (t > 0) {
          const prev = history[t - 1]!;
          h -= prev.redSpeed;
          if (!prev.reds.some((b) => b.x === r.x && b.y === h)) break;
          t--;
        }
        return hit - t;
      });
    assert(ages.length);
    return Math.min(...ages);
  }
  if (mode === "warning")
    for (const t of hits)
      console.error(
        [version, skill, noise, seed, t, warning(t), escape(t, 6), escape(t, 14)].join(","),
      );
  const windows = hits.map((t) => [t, escape(t, 6), escape(t, 14)].join("/")).join("|");
  console.log(
    [
      version,
      skill,
      noise,
      seed,
      delay,
      touch.speed,
      touch.hold,
      wavefrontBotOptions.reactJitter,
      score,
      s.tick,
      w,
      s.bossAt || 0,
      s.bossKilled ? "kill" : s.lives <= 0 ? "death" : s.ended === 2 ? "line" : "time",
      divers,
      bolts,
      s.heavies,
      s.shieldBlocks ?? 0,
      windows,
    ].join(","),
  );
  return raw;
}
const seeds = retroSeeds.wavefront[level];
if (mode === "search") {
  const proofs = [];
  for (const seed of seeds) {
    let won = false;
    outer: for (const speed of [14, 16])
      for (const hold of [90, 66, 78, 105, 120, 150, 180, 240, 300, 420, 600, 62])
        for (const j of [0, 6, 12, 22, 32, 44]) {
          touch.speed = speed;
          touch.hold = hold;
          wavefrontBotOptions.reactJitter = j;
          const raw = play(seed, "perfect", 0);
          if (raw) {
            proofs.push({ seed, raw });
            won = true;
            break outer;
          }
        }
    if (!won) console.error("unproved", version, seed);
  }
  assert.equal(proofs.length, seeds.length);
  writeFileSync(
    "scripts/fixtures/wavefront-" + level + "-" + version + ".json.gz",
    gzipSync(JSON.stringify(proofs)),
  );
} else {
  for (const skill of mode === "repeat"
    ? (["near", "elite"] as const)
    : delay || mode === "warning"
      ? (["perfect", "near", "elite"] as const)
      : (["perfect", "near", "elite", "great", "good", "average"] as const))
    for (const n of mode === "repeat"
      ? [907, 1009, 1103, 1201, 1301, 1409, 1501, 1601, 1709, 1801]
      : skill === "perfect"
        ? [0]
        : [407, 509, 613, 719, 821])
      for (const seed of seeds) play(seed, skill, n);
}
