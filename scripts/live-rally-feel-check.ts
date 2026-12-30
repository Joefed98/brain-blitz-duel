/**
 * live-rally-feel-check (docs/live/server-plan.md 2.3; signed Dec 2026): what a player of Rally live sees and hears, measured on
 * whole matches between two scripted players through the real server and phone code on a simulated network, at 60 frames a
 * second. No browser: the screen's own parts (view.ts, action.ts, hud.ts) are driven as RallyLive.tsx drives them.
 *
 *  1. The ball never jumps, the rival's paddle glides, and this player's paddle is where they put it on the same frame.
 *  2. One sound a return, a point and a serve, and this player's own return on the frame their phone plays it.
 *  3. How far behind the rival is drawn, printed for each line.
 *  4. The words: waiting, match point, a quiet rival and one who is back, this player's own drop, extra time, a point.
 *  5. The result's line and the replay's matches, from the stored record alone; seen from either end.
 *
 *   bun scripts/live-rally-feel-check.ts
 */
import { TICKS_PER_SECOND } from "../src/lib/arcade/engine";
import type { FieldResult } from "../src/lib/live/field/game";
import type { MatchLineState } from "../src/lib/live/match/line";
import { POINT_MS, RallyLiveAction } from "../src/lib/live/games/rally/action";
import { RALLY_LIVE_FACES, RALLY_LIVE_H, rallyLiveGame, rallyLiveTurn, type RallyLiveState } from "../src/lib/live/games/rally/game";
import { RallyLiveHud, type Hud } from "../src/lib/live/games/rally/hud";
import { rallyMatchOf, rallyWhy } from "../src/lib/live/games/rally/match";
import { CATCH_UP, RallyLiveCamera, type RallyLiveView } from "../src/lib/live/games/rally/view";
import { checker, same } from "./live-field-prove";
import { playSim, type SimMatch } from "./live-field-sim";
import { RallyBot } from "./live-rally-bot";

const check = checker("live-rally-feel-check");

/** A bot whose phone is also drawn by the screen's own parts. */
class Watched extends RallyBot {
  readonly eyes = new RallyLiveCamera(this.phone);
  readonly words = new RallyLiveHud(this.phone, "Marlowe");
  readonly cues = { mine: 0, theirs: 0, wall: 0, serve: 0, won: 0, lost: 0 };
  readonly action = new RallyLiveAction({
    hit: (_, mine) => void this.cues[mine ? "mine" : "theirs"]++,
    wall: () => void this.cues.wall++,
    serve: () => void this.cues.serve++,
    point: (won) => void this.cues[won ? "won" : "lost"]++,
  });
  state: MatchLineState = "connecting";
  huds: Hud[] = [];
  drawnAt = 0;
  behind: number[] = [];
  /** The ball's worst step over what its own speed allows, the rival paddle's worst step, px, and this player's own paddle's worst error. */
  over = 0;
  glide = 0;
  slip = 0;
  /** Frames between this phone playing this player's return and its sound. */
  late: number[] = [];
  private seen: { v: RallyLiveView; now: number } | null = null;
  private due: { returns: number; at: number } | null = null;
  private played = 0;

  override frame(now: number, dt: number): void {
    super.frame(now, dt);
    this.drawnAt = now;
    const { phone } = this;
    this.state = phone.phase === "done" ? "settled" : phone.phase === "joining" ? "connecting" : phone.phase === "playing" && now - phone.heardAt > 2_500 ? "lost" : "live";
    const v = this.eyes.view(now);
    this.huds.push(this.words.read(this.state, v, now));
    const before = this.cues.mine;
    const court = this.action.frame(v ?? BLANK, now, { waiting: v === null, hold: phone.phase === "done" });
    if (!v || phone.phase !== "playing") return void (this.seen = null);
    this.behind.push(v.behindMs);
    // This player's returns, as their own phone has just played them.
    const raw = phone.frames(now).at(-1)!;
    const real = (phone.seat === 1 ? rallyLiveTurn(raw) : raw) as RallyLiveState;
    this.slip = Math.max(this.slip, Math.abs(court.mine - real.paddle[0]));
    if (real.returns[0] > this.played) {
      this.played = real.returns[0];
      this.late.push(this.cues.mine > before ? 0 : 1);
    }
    const { seen } = this;
    this.seen = { v, now };
    if (!seen || seen.v.resting || v.resting || seen.v.ball !== v.ball || v.gone || seen.v.gone) return;
    const step = Math.hypot(v.x - seen.v.x, v.y - seen.v.y);
    const fair = 1 + (CATCH_UP * Math.max(v.speed, seen.v.speed) * (now - seen.now)) / 1000;
    this.over = Math.max(this.over, step - fair);
    this.glide = Math.max(this.glide, Math.abs(v.theirs - seen.v.theirs));
  }
}
const BLANK = { mine: 210, theirs: 210, x: 210, y: 425, resting: true, rest: 1, gone: true, leaving: false, way: 0, returns: [0, 0] as const, ball: 0, points: [0, 0] as const, away: false };

const GOOD = { speed: 9, error: 50 };
async function play(seed: number, ms: number, over: Partial<SimMatch<RallyLiveState>> = {}, skills = [GOOD, { speed: 8, error: 58 }]) {
  const bots = [new Watched(seed, skills[0]!), new Watched(seed + 1000, skills[1]!)] as const;
  const r = await playSim({ game: rallyLiveGame, bots, seed, links: [{ ms: ms / 2, jitter: 6 }, { ms: ms / 2, jitter: 6 }], ...over });
  // The frame after the last message.
  for (const b of bots) b.frame(b.drawnAt + 17, 17);
  return { bots, r };
}
const median = (a: number[]): number => [...a].sort((x, y) => x - y)[a.length >> 1] ?? 0;

/* 1 to 3. Whole matches on four lines, and one that stalls. */
const lines: [string, number, object][] = [["a good line, 20 ms there and back", 20, {}], ["40 ms", 40, {}], ["80 ms", 80, {}], ["150 ms", 150, {}], ["60 ms with stalls", 60, { links: [{ ms: 30, jitter: 20, stallEvery: 60, stallMs: 260 }, { ms: 30, jitter: 20, stallEvery: 60, stallMs: 260 }] }]];
for (const [name, ms, over] of lines) {
  const played = await Promise.all([3, 11, 29].map((seed) => play(seed, ms, over)));
  const bots = played.flatMap((p) => [...p.bots]);
  const worst = (f: (b: Watched) => number) => Math.max(...bots.map(f));
  check(worst((b) => b.over) <= 0.01, `${name}: the ball never moves more than ${CATCH_UP} of its own steps in a frame (worst over: ${worst((b) => b.over).toFixed(2)} px)`);
  check(worst((b) => b.glide) <= 40, `${name}: the rival's paddle glides (its longest step ${worst((b) => b.glide).toFixed(1)} px a frame, under half its own width)`);
  check(worst((b) => b.slip) === 0, `${name}: this player's paddle is drawn where they have it, on that frame`);
  check(worst((b) => Math.max(0, ...b.late)) === 0 && bots.some((b) => b.late.length > 5), `${name}: every one of a player's own returns (${bots.reduce((n, b) => n + b.late.length, 0)}) sounds and flashes on the frame their phone plays it`);
  let even = true;
  for (const { bots: pair, r } of played) {
    const { points } = r.phones[0].done!.result!;
    const last = r.phones[0].settled!;
    pair.forEach((b, seat) => {
      const { won, lost, mine, theirs, serve } = b.cues;
      if (won !== points[seat] || lost !== points[1 - seat]) even = false;
      // A guess that turned out wrong may sound a return the match then hadn't; never one a player hears missing.
      if (mine < last.returns[seat]! || mine > last.returns[seat]! + 2 || theirs < last.returns[1 - seat]! - 1 || theirs > last.returns[1 - seat]! + 1) even = false;
      if (Math.abs(serve - (points[0]! + points[1]!)) > 1) even = false;
    });
  }
  check(even, `${name}: one sound a point, a serve and a return, on both phones`);
  const behind = bots.flatMap((b) => b.behind.slice(60));
  check.note(`${name}: rival drawn ${Math.round(median(behind))} ms behind in the middle, ${Math.round(Math.max(...behind))} at most; their paddle's longest step ${worst((b) => b.glide).toFixed(0)} px`);
  check(median(behind) < 330, `${name}: the rival is drawn ${(median(behind) / 1000).toFixed(2)} s behind (at most ${(Math.max(...behind) / 1000).toFixed(2)})`);
}

/* 4. The words. */
const said = (b: Watched) => new Set(b.huds.flatMap((h) => (h.word ? [h.word.text] : [])));
{
  const { bots } = await play(9, 40);
  const [a, b] = bots;
  const count = (w: Watched) => [...new Set(w.huds.filter((h) => h.mode === "count").map((h) => h.count))];
  check(same(count(a), [3, 2, 1]) && same(count(b), [3, 2, 1]), "both phones count 3, 2, 1 on the server's clock");
  const final = [a.huds.at(-1)!, b.huds.at(-1)!];
  const ended = Math.max(...final[0]!.points) === 5;
  check(ended && final[0]!.mode === "over" && final[0]!.flash === (final[0]!.points[0] === 5 ? "me" : "them") && final[1]!.flash === (final[1]!.points[0] === 5 ? "me" : "them"), "over: the last point stays up, in its winner's colour on both phones");
  check(same([...final[0]!.points].reverse(), final[1]!.points), "the two headers say the same score");
  check(said(a).has("Match point") || said(a).has("Next point wins"), "at four points it says so");
  const flashes = a.huds.filter((h) => h.flash === "me" && h.mode === "play").length / 60;
  check(flashes > 0.5 * final[0]!.points[0] * (POINT_MS / 1000) && flashes <= 1.2 * final[0]!.points[0] * (POINT_MS / 1000), `each point lights its player's side for ${POINT_MS} ms`);
}
{
  const { bots } = await play(5, 40, { events: [{ at: 20_000, seat: 1, forMs: 6_000 }] });
  const [a, b] = bots;
  const quiet = [...new Set(a.huds.flatMap((h) => (h.quiet === null ? [] : [h.quiet])))];
  check(quiet[0] === 8 && quiet.every((n, i) => i === 0 || n < quiet[i - 1]!) && quiet.at(-1)! >= 3, `a rival who goes quiet: said after two seconds, then counted down (${quiet.join(", ")})`);
  check(said(a).has("Marlowe’s gone quiet") && said(a).has("Marlowe’s back"), "and said again when they are back");
  const lost = [...new Set(b.huds.flatMap((h) => (h.mode === "lost" ? [h.lostLeft] : [])))];
  check(lost.length > 1 && lost[0]! <= 8 && lost.every((n, i) => i === 0 || n < lost[i - 1]!), `the one who dropped is told what is left (${lost.join(", ")})`);
  check(said(b).has("You’re back"), "and that they are back");
}
{
  const { bots } = await play(7, 40, { events: [{ at: 20_000, seat: 1, forMs: 1_200 }] });
  check(!bots[0].huds.some((h) => h.quiet !== null) && !said(bots[0]).has("Marlowe’s back"), "a drop of a second says nothing");
}
{
  const { bots } = await play(9, 40, { absent: 1 });
  const left = [...new Set(bots[0].huds.flatMap((h) => (h.waitLeft === null ? [] : [h.waitLeft])))];
  check(left[0] === 12 && left.at(-1)! <= 1 && left.every((n, i) => i === 0 || n < left[i - 1]!), `a rival who never comes: counted from the fourth second (${left.join(", ")})`);
  check(bots[0].huds.every((h) => h.mode === "wait") && bots[0].phone.settled === null, "and the match never starts");
}
let extra = false;
for (const seed of [2, 4, 6, 8, 10, 12, 14, 16, 18, 20]) {
  // Two who hardly miss, in a decider: level at the end more often than not.
  const { bots } = await play(seed, 40, { setup: { level: "normal", decider: true } }, [{ speed: 14, error: 30 }, { speed: 14, error: 30 }]);
  const over = bots[0].huds.filter((h) => h.extra > 0);
  if (!over.length) continue;
  extra = same([...new Set(over.map((h) => h.extra))].slice(0, 2), over.length > 70 ? [1, 2] : [1]) && over.every((h) => h.seconds === 0) && said(bots[0]).has("Next point wins");
  break;
}
check(extra, "a last round level at 60 seconds: extra time is counted up, and it says the next point wins");

/* 5. The stored match, read back. */
{
  const { r } = await play(9, 40);
  const { record, result } = r.phones[0].done!;
  const setup = r.phones[0].setup;
  const of = (seat: number) => rallyMatchOf(9, { id: "rallylive", rev: 1, rules: 1, ...(result as FieldResult), setup, seat, slots: [1, 2] }, record!);
  const [mine, theirs] = [of(0), of(1)];
  check(mine.states.length === result!.endTick + 1 && mine.end === result!.endTick, "the replay is the stored match, tick for tick");
  check(same(mine.points.at(-1)!.score, mine.final) && same(mine.final, result!.points), "its points add up to the stored result");
  check(mine.points.length === theirs.points.length && mine.points.every((p, i) => p.mine !== theirs.points[i]!.mine && p.tick === theirs.points[i]!.tick), "the other player sees the same points from their end");
  check(mine.won !== theirs.won && same([...mine.scores].reverse(), theirs.scores), "and the other result");
  const near = (m: typeof mine) => m.states.every((s) => s.paddle[0] >= 0 && s.y <= (RALLY_LIVE_H + 60) * 256) && RALLY_LIVE_FACES[0] > RALLY_LIVE_FACES[1];
  check(near(mine) && near(theirs), "each with their own paddle at the bottom");
}
{
  const at = (list: [number, boolean][]) => {
    let score: [number, number] = [0, 0];
    return list.map(([s, m]) => {
      score = m ? [score[0] + 1, score[1]] : [score[0], score[1] + 1];
      return { tick: s * TICKS_PER_SECOND, mine: m, score };
    });
  };
  const why = (list: [number, boolean][], won: boolean | null, end = 50, left: "me" | "them" | null = null) => {
    const points = at(list);
    return rallyWhy({ points, final: points.at(-1)?.score ?? [0, 0], won, left, end: end * TICKS_PER_SECOND }, "Marlowe");
  };
  const run: [number, boolean][] = [[5, true], [10, false], [15, false], [20, false], [40, true], [43, true], [46, true], [48, true]];
  check(why(run, true) === "Four points in a row in eight seconds.", "the result says how it was won: a run");
  check(why([[5, true], [10, false], [15, true], [20, false], [25, true], [30, false], [40, true], [45, true]], true) === "Level at 3–3, then two quick points.", "level, then two quick points");
  check(why([[5, true], [9, false], [15, false], [25, true]], null, 60) === "Two each when the time ran out." && why([], null, 60) === "No points when the time ran out.", "a draw");
  check(why([[5, true]], true, 60) === "Ahead when the time ran out." && why([[5, true], [9, false], [70, false]], false, 70) === "Level after 60 seconds, so the next point won it.", "on the clock, and in extra time");
  check(why(run.slice(0, 3), true, 30, "them") === "Marlowe was gone for ten seconds, so the game is yours." && why(run.slice(0, 3), false, 30, "me").startsWith("You were gone for ten seconds"), "and a player who left");
}
{
  // A point played while this phone was away is heard of as it returns, on that frame or one just after.
  const back = (after: number) => {
    const hud = new RallyLiveHud({ phase: "playing", settled: { tick: 1 }, known: [1, 1], seat: 0, heardAt: 0 } as never, "Marlowe");
    const see = (state: MatchLineState, points: [number, number], now: number) => hud.read(state, { points, seconds: 30, extra: 0, count: 0 } as never, now).word?.text;
    see("in", [1, 1], 0);
    see("lost", [1, 1], 100);
    see("in", [1, after ? 1 : 2], 5_000);
    return see("in", [1, 2], 5_000 + after);
  };
  check(back(0) === "You’re back" && back(100) === "You’re back", "a point lost while away doesn't hide that they are back");
}
check.report();
