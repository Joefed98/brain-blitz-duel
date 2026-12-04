/**
 * Wavefront on the arcade scoring standard (wavRev 12, 29 Oct 2026; docs/arcade-standard/wavefront.md).
 * Perfect: the flawless skill-band player's recorded 200 runs (scripts/wavefront-std-record.ts) through the server
 * replay, and a built state with every part full. Played: one drag, random drags and a run that loses every life
 * at once, each at least 1. Idle: no input at all, 0. wavefront-phone-check proves the core's full figure (294, the
 * units at the mothership's arrival), the five saucers a run flies and that wavRev 11 logs replay tick for tick.
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): the entry moved to the dealt
 * stamp, wavRev 14 (wavRev 13 plus the charged shot; the recorded flawless runs, which never charge, replay on it).
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../../src/lib/arcade/engine";
import {
  wavCheckpoint,
  wavefrontGameFor,
  WAVEFRONT_STD_KEEP,
  WAV_REV_CHARGE,
  WAV_REV_BIG,
  WAV_REV_WIDE, // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16)
  WAVEFRONT_STD_OC, // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
  WAV_REV_OVERCHARGE, // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
  WAV_REV_KEEP,
  WAVEFRONT_STD_CHARGE,
  WAV_REV_STD,
  WAV_STD_CORE_FULL,
  WAV_STD_KILL_FULL,
  WAV_X_BOSS_HP,
  WAV_X_MID_HP,
  WAV_X_SAUCERS,
  WAV_WORLD_W,
  wavStdSaucers, // Changed with Joe's approval, 26 Nov 2026 (wavRev 16's refit saucer part)
  wavStdWeakPoints, // Changed with Joe's approval, 26 Nov 2026 (wavRev 16's refit weak-point part)
  WAV_V16_SAUCERS_FULL, // Changed with Joe's approval, 26 Nov 2026
  WAV_V16_WEAK_FULL, // Changed with Joe's approval, 26 Nov 2026
  type WavState,
} from "../../src/lib/arcade/wavefront";
import { decodeWavefrontRun, encodeWavefrontRun, replayWavefrontRun } from "../../src/lib/duel/wavefront";
import { roomSeed } from "../arcade-skill-bands/games";
import { randomLog } from "../room-identity/wavefront";
import type { StdEntry, StdRun } from "./entry";

const game = wavefrontGameFor(WAV_REV_OVERCHARGE); // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)

/** A log played on wavRev 12, checkpointed as the phone does, through the server's encode + replay. */
function serverRun(seed: number, events: ArcadeInputEvent[]): number {
  const byTick = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed) as WavState;
  const checkpoints: unknown[] = [];
  while (!game.isOver(s) && s.tick < game.runTicks) {
    s = game.step(s, byTick.get(s.tick + 1) ?? null) as WavState;
    if (s.tick % 300 === 0) checkpoints.push(wavCheckpoint(s));
  }
  const raw = encodeWavefrontRun({ seed, claimedScore: game.score(s), events, inputs: [], taps: [], endTick: s.tick, checkpoints } as never);
  const r = replayWavefrontRun(seed, raw, WAV_REV_OVERCHARGE); // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
  if (r.flagged) throw new Error(`seed ${seed}: the server replay flagged the run (${r.reason})`);
  return r.score;
}

export const entry: StdEntry = {
  type: "wavefront",
  field: "wavRev",
  // wavRev 13 since Nov 2026 (the scoring audit): wavRev 12's play and parts; the life that ends the run is free.
  // wavRev 14 since 15 Nov 2026 (the Retro overhaul): wavRev 13 and its parts plus the charged shot.
  // wavRev 15 since 16 Nov 2026 (the Retro overhaul, stage 3): wavRev 14 and its parts with larger hit cells.
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul).
  // wavRev 16 since 22 Nov 2026 (D5, the wider formation): wavRev 15 and its parts with the formation spread wider.
  // Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's wavRev 16): the four lines below.
  // Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): the four lines below.
  rev: WAV_REV_OVERCHARGE,
  before: WAV_REV_WIDE,
  parts: WAVEFRONT_STD_OC.parts,
  spec: WAVEFRONT_STD_OC,
  perfect: (): StdRun[] => {
    // Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's wavRev 16): the perfect runs below.
    // wavRev 16: the deal's own Normal witnesses (scripts/wavefront-wide-deal.ts: the flawless player held to the human
    // limits), the first five; the wavRev 15 runs in wavefront-big-runs.json.gz meet a narrower formation.
    // Changed with Joe's approval, 26 Nov 2026 (the witness file is per level: its Normal witnesses carry their own events).
    const data = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/wavefront-wide-deal-witness.json.gz")).toString()) as { normal: { witnesses: { n: number; seed: number; jitter: number; events: ArcadeInputEvent[] }[] } };
    const runs: StdRun[] = data.normal.witnesses.slice(0, 5).map((w) => { // Changed with Joe's approval, 26 Nov 2026
      const r = { n: w.n, seed: w.seed };
      // Each witness's Normal run, checkpointed again and sent through the server replay.
      const events = w.events; // Changed with Joe's approval, 26 Nov 2026
      const byTick = new Map(events.map((e) => [e.t, e]));
      let st = game.init(r.seed) as WavState;
      const checkpoints: unknown[] = [];
      while (!game.isOver(st) && st.tick < game.runTicks) {
        st = game.step(st, byTick.get(st.tick + 1) ?? null) as WavState;
        if (st.tick % 300 === 0) checkpoints.push(wavCheckpoint(st));
      }
      const raw = encodeWavefrontRun({ seed: r.seed, claimedScore: game.score(st), events, inputs: [], taps: [], endTick: st.tick, checkpoints } as never);
      const res = replayWavefrontRun(r.seed, raw, WAV_REV_OVERCHARGE); // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16); Proposed by S3 for Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
      const s = res.state as WavState;
      // A clean replay of a run that took everything: no life lost, the boss down in time, and the saucers and weak points their parts are full at. Changed with Joe's approval, 26 Nov 2026.
      const clean = !res.flagged && s.lives === 3 && (s.bossKilled ?? 0) === 1 && s.tick - (s.bossAt ?? 0) <= WAV_STD_KILL_FULL && wavStdWeakPoints(s) >= WAV_V16_WEAK_FULL && wavStdSaucers(s) >= WAV_V16_SAUCERS_FULL; // Changed with Joe's approval, 26 Nov 2026
      return { label: `flawless bot, room seed #${r.n} (server replay${clean ? "" : ", NOT clean"})`, score: clean ? res.score : -1 };
    });
    // A built state with every part full (the arithmetic, apart from any player): every pre-boss unit, the boss down
    // 10 s after it arrived, five saucers shot, four cannons and both cores, three lives.
    const init = game.init(roomSeed(0)) as WavState;
    const built: WavState = { ...init, acted: 1, shapesDown: 180 - 28, armourHits: 36, wavesCleared: 6, bossDmg: WAV_X_MID_HP + WAV_X_BOSS_HP, bossKilled: 1, midKilled: 1, bossAt: 4000, tick: 4600, saucers: WAV_X_SAUCERS, cannonsDown: 4, coresHit: 3, lives: 3, ended: 1 };
    // (180 − 28 ships: waves 2–5's 28 armour cells are not ships; their 36 hits count instead: 152 + 36 + 6 × 15 + 16 = 294.)
    runs.push({ label: `built state at ${WAV_STD_CORE_FULL} units with every feature`, score: game.score(built) });
    return runs;
  },
  played: (): StdRun[] => {
    const seed = roomSeed(1);
    const one: ArcadeInputEvent[] = [{ t: 1, k: ARCADE_INPUT_DRAG, a: WAV_WORLD_W, b: 0, c: 0, d: 0 }];
    const init = game.init(seed) as WavState;
    return [
      { label: "one drag to the edge, then nothing (server replay)", score: serverRun(seed, one) },
      { label: "random drags (server replay)", score: serverRun(seed, randomLog(seed)) },
      { label: "built: one input, nothing earned, every life lost", score: game.score({ ...init, acted: 1, lives: 0, ended: 2 }) },
    ];
  },
  idle: (): StdRun[] => [
    { label: "no input for the whole run (server replay)", score: serverRun(roomSeed(2), []) },
    { label: "built: a full board but no input", score: game.score({ ...(game.init(roomSeed(2)) as WavState), acted: 0, shapesDown: 100, saucers: 3 }) },
  ],
  help: { terms: ["Ships, hits and waves", "within 20 s", "5 for each saucer", "Each life lost costs 5", "Power-ups score nothing"] }, // Changed with Joe's approval, 26 Nov 2026 (wavRev 16's refit: 5 a saucer)
};
