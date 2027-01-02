/** Return to Sender's stored winning runs (senderRev 3): each input as four base 36 numbers, its tick counted from the one before. */
import { readFileSync } from "node:fs";

import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { senderCheckpoint, SENDER_CHECKPOINT_INTERVAL, type SenderCheckpoint } from "../src/lib/arcade/sender";
import { volleyInit, volleyStep, volleyScore, type VolleyState } from "../src/lib/arcade/senderVolley";
import { encodeSenderRun, replaySenderRun, type SenderResult } from "../src/lib/duel/sender";
import type { Level } from "../src/lib/levels/levels";
import { senderVolleyOracle } from "./sender-volley-oracle";

export function packVolleyRun(events: readonly ArcadeInputEvent[]): string {
  let last = 0;
  return events
    .map((e) => {
      const row = [e.t - last, e.k, e.a, e.b].map((n) => n.toString(36)).join(".");
      last = e.t;
      return row;
    })
    .join(" ");
}
export function unpackVolleyRun(raw: string): ArcadeInputEvent[] {
  let t = 0;
  return raw.split(" ").map((row) => {
    const [dt, k, a, b] = row.split(".").map((n) => parseInt(n, 36)) as [number, number, number, number];
    t += dt;
    return { t, k, a, b, c: 0, d: 0 };
  });
}
/** What the phone would hand in for this run: its log, its checkpoints and the score it claims. */
export function volleyAnswer(seed: number, level: Level, events: readonly ArcadeInputEvent[]): { answer: string; state: VolleyState } {
  const at = new Map(events.map((e) => [e.t, e]));
  const checks: SenderCheckpoint[] = [];
  let s = volleyInit(seed, level);
  while (!s.ended) {
    s = volleyStep(s, at.get(s.tick + 1) ?? null);
    if (s.tick % SENDER_CHECKPOINT_INTERVAL === 0 || s.ended) checks.push(senderCheckpoint(s));
  }
  return { answer: encodeSenderRun({ seed, claimedScore: volleyScore(s), events: events.filter((e) => e.t <= s.tick), endTick: s.tick, checkpoints: checks }), state: s };
}
export function volleyDealtRun(seed: number, level: Level, packed: string): SenderResult {
  return replaySenderRun(seed, volleyAnswer(seed, level, unpackVolleyRun(packed)).answer, level, undefined, 3);
}
/** A dealt seed's winning run as a phone would hand it in; a seed that was never dealt is looked into by the oracle. */
export function volleyWin(seed: number, level: Level): { answer: string; state: VolleyState; events: ArcadeInputEvent[] } {
  const stored = (JSON.parse(readFileSync(new URL("./fixtures/sender-volley-runs.json", import.meta.url), "utf8")) as Record<Level, Record<string, string>>)[level][seed];
  const events = stored ? unpackVolleyRun(stored) : senderVolleyOracle(seed, level, 24)?.events;
  if (!events) throw new Error(`sender: no winning run for ${level} seed ${seed}`);
  return { ...volleyAnswer(seed, level, events), events };
}
/** The server's score for a stored run (-1 when it is flagged). */
export function volleyDealtScore(seed: number, level: Level, packed: string): number {
  const r = volleyDealtRun(seed, level, packed);
  return r.flagged ? -1 : r.score;
}
