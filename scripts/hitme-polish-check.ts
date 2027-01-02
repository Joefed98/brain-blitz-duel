/**
 * Hit Me, hitRev 2 (30 Dec 2026; docs/arcade-standard/hitme.md "Rev 2").
 *
 *  1. hitRev 1 is untouched: sixteen runs recorded on main before hitRev 2 (fixtures/hitme-rev1.json) replay to the same score, parts,
 *     tick and state through the server replay.
 *  2. What hitRev 2 adds: a flick or tap made while a card lands is played, two cards deep and in order; a tap waits only for a card
 *     on its way to its own gun; a gun about to clear takes a card a moment early; a ship at the line waits for what is on its way.
 *  3. Rooms and Practice deal hitRev 2, the server grades it on its own stamp, and an unknown stamp is refused.
 *  4. Every dealt seed at every level reaches exactly 200 on hitRev 2 through the server replay, unflagged.
 *     The logs are the prover's, kept in fixtures/hitme-rev2-witness.json.gz (scripts/hitme-rev2-witness.ts).
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { HIT_REV, HIT_REV_DEALT, HIT_REV_QUEUE, HM_DEAL_REST, HM_EV, HM_JAM_SOON, HM_LATE, HM_LINE, hitmeAdvance, hitmeCheckpoint, hitmeInit, hmTotal, type HmShip, type HmState } from "../src/lib/arcade/hitme";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { setDealPin } from "../src/lib/duel/dealEra";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { hitmeDealOf } from "../src/lib/duel/hitme";
import { HITME_DEALS } from "../src/lib/duel/hitmeDeal.server";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { hitmeRunOf } from "./hitme-lib";

let checks = 0;
const failures: string[] = [];
const ok = (cond: boolean, label: string) => {
  checks++;
  if (!cond) {
    failures.push(label);
    console.log(`FAIL ${label}`);
  }
};

/* 1. */
const unpack = (packed: readonly number[]): ArcadeInputEvent[] => {
  let t = 0;
  const log: ArcadeInputEvent[] = [];
  for (let i = 0; i < packed.length; i += 2) {
    t += packed[i]!;
    log.push({ t, k: 1, a: packed[i + 1]! >> 1, b: packed[i + 1]! & 1, c: 0, d: 0 });
  }
  return log;
};
interface Kept { who: string; level: Level; seed: number; log: number[]; score: number; parts: number[]; tick: number; checksum: number }
const kept = (JSON.parse(readFileSync(new URL("fixtures/hitme-rev1.json", import.meta.url), "utf8")) as { runs: Kept[] }).runs;
ok(kept.length === 16, "hitRev 1: sixteen kept runs");
for (const k of kept) {
  const r = hitmeRunOf(k.seed, k.level, unpack(k.log)).result;
  ok(!r.flagged && r.score === k.score && r.parts.map((p) => p.points).join() === k.parts.join() && r.state.tick === k.tick && hitmeCheckpoint(r.state).checksum === k.checksum, `hitRev 1: ${k.level} ${k.who} still scores ${k.score} (got ${r.score})`);
}

/* 2. A table set by hand: whole cards by what they count for. */
const pack = hitmeInit(1, "normal").cards.slice(0, 52);
const worth = (n: number) => pack.find((c) => hmTotal([c]) === n)!;
const P = 256;
const ship = (lane: number, v = 1): HmShip => ({ lane, to: lane, hp: 1, shield: false, at: 0, v });
const table = (cards: number[], rev: number, over: Partial<HmState> = {}, ships = [ship(3)]): HmState => ({ ...hitmeInit(1, "normal", rev), ships, cards: [...cards, ...pack], y: ships.map(() => 60 * P), hp: ships.map((s) => s.hp), sh: ships.map(() => 0), ...over });
/** Moves by tick from now: [ticks on, lane, shot]. Then `more` quiet ticks. */
const play = (s: HmState, moves: [number, number, 0 | 1][], more = 40): HmState => {
  const end = Math.max(0, ...moves.map((m) => m[0])) + more;
  for (let i = 1; i <= end && !s.ended; i++) {
    const m = moves.find((q) => q[0] === i);
    hitmeAdvance(s, m ? { t: s.tick + 1, k: 1, a: m[1], b: m[2], c: 0, d: 0 } : null);
  }
  return s;
};
const hands = (s: HmState) => s.hands.map(hmTotal).join();
const three: [number, number, 0 | 1][] = [[1, 0, 0], [3, 1, 0], [5, 2, 0]];
ok(hands(play(table([worth(5), worth(6), worth(7)], HIT_REV_QUEUE), three)) === "5,6,7,0", "three quick flicks: every card goes where it was sent");
ok(hands(play(table([worth(5), worth(6), worth(7)], HIT_REV), three)) === "5,0,6,0", "(on hitRev 1 the second one is lost)");
const four = play(table([worth(5), worth(6), worth(7), worth(8)], HIT_REV_QUEUE), [[1, 0, 0], [2, 1, 0], [3, 2, 0], [4, 3, 0]]);
ok(hands(four) === "5,6,0,7" && four.at === 3, "two cards wait, no more: a third flick takes the last one's place, so no card goes that could not be seen");
{
  const late = (rev: number) => play(table([worth(10), worth(4)], rev), [[1, 0, 0], [3, 0, 0], [5, 0, 1]]);
  ok(late(HIT_REV_QUEUE).early === 1 && late(HIT_REV_QUEUE).last[0]!.n === 14 && late(HIT_REV_QUEUE).at === 2, "a tap right behind a flick fires the hand with that card in it");
  ok(late(HIT_REV).early === 0, "(on hitRev 1 the tap is refused)");
  const other = play(table([worth(4), worth(5)], HIT_REV_QUEUE, { hands: [[], [], [worth(10), worth(4)], []] }), [[1, 0, 0], [2, 1, 0], [3, 2, 1]], 0);
  ok(other.early === 1 && other.tick < HM_DEAL_REST, "a tap on another gun waits for nothing");
}
{
  const jam = (left: number, more = 40) => play(table([worth(9)], HIT_REV_QUEUE, { jam: [left, 0, 0, 0] }), [[1, 0, 0]], more);
  ok(hands(jam(HM_JAM_SOON)) === "9,0,0,0", "a flick at a gun about to clear waits for it");
  const no = jam(HM_JAM_SOON + 30);
  ok(no.at === 0 && no.ev.some((e) => e.k === HM_EV.refuse), "a flick at a gun jammed for longer is turned away, and the card is kept");
  ok(hands(play(table([worth(9)], HIT_REV_QUEUE, { jam: [HM_JAM_SOON, 0, 0, 0] }), [[1, 0, 0], [4, 2, 0]])) === "0,0,9,0", "and changing your mind while it waits sends the card to the other gun");
}
{
  const again = play(table([worth(6)], HIT_REV_QUEUE, { hands: [[worth(10), worth(5)], [], [], []] }), [[1, 0, 0], [6, 0, 1]], 4);
  ok(again.made === 1 && !again.ev.some((e) => e.k === HM_EV.refuse), "a tap just after the hand fired itself at 21 is not told off");
}
{
  // A ship one tick from the line, the card that makes 21 waiting for the last one to land.
  const edge = (rev: number, lane: number) => play(table([worth(6)], rev, { rest: 5, y: [HM_LINE * P - 90, 60 * P], hands: [[worth(10), worth(5)], [], [], []] }, [ship(0, 90), ship(3)]), [[1, lane, 0]], 12);
  ok(edge(HIT_REV_QUEUE, 0).killed === 1 && edge(HIT_REV_QUEUE, 0).lives === 3, "a ship at the line waits for the card already on its way to its gun");
  ok(edge(HIT_REV, 0).lives === 2 && edge(HIT_REV_QUEUE, 1).lives === 2, "(not on hitRev 1, and not for a card sent anywhere else)");
  const held = table([worth(4)], HIT_REV_QUEUE, { y: [HM_LINE * P - 90, 60 * P], jam: [HM_JAM_SOON, 0, 0, 0] }, [ship(0, 200), ship(3)]);
  const down = play(held, [[1, 0, 0]], 30);
  ok(down.lives === 2 && down.ev.some((e) => e.k === HM_EV.land) && HM_LATE === 8, "and never for more than 8 px");
}

/* 3. */
ok(HIT_REV_DEALT === 3 && LIVE_BANDS.hitme.rev === 3 && LIVE_BANDS.hitme.std!.rev === 3, "hitRev 3 is the stamp dealt and the live score's (hitRev 2 before it, dealt below)");
setDealPin("arcadePreDifficulty", true);
for (const level of LEVELS) {
  const p = generatePuzzle("hitme", { bankSeed: 11, ...(level === "normal" ? {} : { level }) } as never) as unknown as { seed: number; hitRev: number };
  ok(p.hitRev === 2 && HITME_DEALS[level].includes(p.seed) && hitmeDealOf(p) !== null, `${level}: generatePuzzle deals hitRev 2 on a proved seed`);
}
ok(hitmeDealOf({ type: "hitme", seed: 1, hitRev: 1 }) !== null && hitmeDealOf({ type: "hitme", seed: 1, hitRev: 4 }) === null && hitmeDealOf({ type: "hitme", seed: 1 }) === null, "a hitRev 1 round is still read, an unknown stamp is not");
{
  // One log, both stamps, graded as a room does: each on its own rules.
  const seed = HITME_DEALS.normal[3]!;
  const log: ArcadeInputEvent[] = Array.from({ length: 200 }, (_, i) => ({ t: 30 + i * 4, k: 1, a: (i * 3) % 4, b: i % 5 ? 0 : 1, c: 0, d: 0 }));
  const [one, two] = [1, 2].map((rev) => hitmeRunOf(seed, "normal", log, rev));
  const graded = (raw: string, hitRev: number) => gradeAnswer({ type: "hitme", seed, hitRev } as never, raw, 0).score;
  ok(!one!.result.flagged && !two!.result.flagged && hitmeCheckpoint(one!.state).checksum !== hitmeCheckpoint(two!.state).checksum, "the same thumb plays out differently on the two stamps");
  ok(graded(one!.raw, 1) === one!.result.score && graded(two!.raw, 2) === two!.result.score, "the server grades each on its own stamp");
}

/* 4. */
const witness = JSON.parse(gunzipSync(readFileSync(new URL("fixtures/hitme-rev2-witness.json.gz", import.meta.url))).toString("utf8")) as Record<Level, { seed: number; log: number[] }[]>;
for (const level of LEVELS) {
  let proved = 0;
  for (const seed of HITME_DEALS[level]) {
    const r = hitmeRunOf(seed, level, unpack(witness[level].find((w) => w.seed === seed)?.log ?? []), HIT_REV_QUEUE).result;
    if (r.score === 200 && !r.flagged) proved++;
    else console.log(`  ${level} ${seed}: ${r.score}`);
  }
  ok(proved === 120 && HITME_DEALS[level].length === 120, `${level}: ${proved} of ${HITME_DEALS[level].length} dealt seeds reach 200 on hitRev 2 through the server replay`);
  console.log(`  ${level}: ${proved} of ${HITME_DEALS[level].length} dealt seeds at 200 on hitRev 2`);
}
console.log(`${failures.length ? "FAIL" : "PASS"} hitme-polish-check: ${failures.length ? `${failures.length} of ${checks} failed` : `${checks} checks`}`);
process.exit(failures.length ? 1 : 0);
