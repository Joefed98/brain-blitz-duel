/**
 * live-puck-rush-feel-check (docs/live/server-plan.md 2.3; docs/live/next-live): what a player of Puck Rush live sees and hears,
 * measured on whole matches between two scripted players through the real server and phone code on a simulated network, at 60
 * frames a second. No browser: the screen's own parts (view.ts, action.ts, hud.ts) are driven as PuckRushLive.tsx drives them.
 *
 *  1. The puck never jumps, the rival's stick glides, and this player's stick is where their thumb has it, on that frame.
 *  2. One sound a strike and a goal, and this player's own strike on the frame their phone plays it.
 *  3. How far behind the rival is drawn, printed for each line, and the puck at this player's own strikes.
 *  4. The words: a goal, match point, four each, a puck kept too long, a quiet rival and one who is back, this player's own drop, extra time.
 *  5. The result's line and the replay's match, from the stored record alone; seen from either end. The TV's line.
 *
 *   bun scripts/live-puck-rush-feel-check.ts
 */
import { TICKS_PER_SECOND } from "../src/lib/arcade/engine";
import { PR_U } from "../src/lib/arcade/puckrush";
import { plMatchLamp, type PlMatch } from "../src/lib/arcade/puckrushLook.renderer";
import type { FieldResult } from "../src/lib/live/field/game";
import { GOAL_MS, PuckRushAction, restMoment } from "../src/lib/live/games/puckrush/action";
import { puckRushLiveGame, puckRushLiveTurn, type PuckRushLiveState } from "../src/lib/live/games/puckrush/game";
import { PuckRushHud, type Hud } from "../src/lib/live/games/puckrush/hud";
import { momentWords, puckRushMatchOf, puckRushWhy } from "../src/lib/live/games/puckrush/match";
import { puckRushLiveTouch } from "../src/lib/live/games/puckrush/picture.renderer";
import { PUCK_RUSH_LIVE_TUNING as T } from "../src/lib/live/games/puckrush/tuning";
import { puckRushTvLine } from "../src/lib/live/games/puckrush/tv";
import { PuckRushLiveCamera, type PuckRushLiveView } from "../src/lib/live/games/puckrush/view";
import type { MatchLineState } from "../src/lib/live/match/line";
import { checker, same } from "./live-field-prove";
import { playSim, type SimMatch } from "./live-field-sim";
import { PUCK_RUSH_EVEN, PuckRushBot, type PuckRushSkill } from "./live-puck-rush-bot";

const check = checker("live-puck-rush-feel-check");
const BLANK = restMoment(puckRushLiveGame.init(1, { level: "normal", decider: false }));

/** A bot whose phone is also drawn by the screen's own parts. */
class Watched extends PuckRushBot {
  readonly eyes = new PuckRushLiveCamera(this.phone);
  readonly words = new PuckRushHud(this.phone, "Marlowe");
  readonly cues = { mine: 0, theirs: 0, rail: 0, won: 0, lost: 0 };
  readonly action = new PuckRushAction({
    hit: (_, mine) => void this.cues[mine ? "mine" : "theirs"]++,
    rail: () => void this.cues.rail++,
    goal: (mine) => void this.cues[mine ? "won" : "lost"]++,
    glide: () => {},
  });
  huds: Hud[] = [];
  drawnAt = 0;
  behind: number[] = [];
  /** This player's own stick's worst error, and how late the picture's spark was for each of their hard strikes, frames. */
  slip = 0;
  late: number[] = [];
  /** How late the puck was drawn as this player struck it, ms. */
  atStrike: number[] = [];
  /** How many hard strikes this phone itself played. */
  played = 0;
  private known = 0;

  override frame(now: number, dt: number): void {
    super.frame(now, dt);
    this.drawnAt = now;
    const { phone } = this;
    const state: MatchLineState = phone.phase === "done" ? "settled" : phone.phase === "joining" ? "connecting" : phone.phase === "playing" && now - phone.heardAt > 2_500 ? "lost" : "live";
    const v: PuckRushLiveView | null = this.eyes.view(now);
    this.huds.push(this.words.read(state, v, now));
    const before = this.cues.mine;
    const table = this.action.frame(v ?? BLANK, now, { waiting: v === null, hold: phone.phase === "done" });
    if (!v || phone.phase !== "playing") return;
    this.behind.push(v.behindMs);
    const raw = phone.frames(now).at(-1)!;
    const real = phone.seat === 1 ? puckRushLiveTurn(raw) : raw;
    this.slip = Math.max(this.slip, Math.hypot(table.mx! - real.sticks[0].x, table.my! - real.sticks[0].y));
    if (real.hits[0] <= this.known) return;
    this.known = real.hits[0];
    if (real.hitV < 0.1 * T.puckMax * PR_U) return;
    this.played++;
    this.late.push(this.cues.mine > before ? 0 : 1);
    this.atStrike.push((this.eyes.behind * 1000) / TICKS_PER_SECOND);
  }
}

async function play(seed: number, ms: number, over: Partial<SimMatch<PuckRushLiveState>> = {}, skills: [PuckRushSkill, PuckRushSkill] = [PUCK_RUSH_EVEN, PUCK_RUSH_EVEN]) {
  const bots = [new Watched(seed, skills[0]), new Watched(seed + 1000, skills[1])] as const;
  const r = await playSim({ game: puckRushLiveGame, bots, seed, links: [{ ms: ms / 2, jitter: 6 }, { ms: ms / 2, jitter: 6 }], ...over });
  // The frame after the last message.
  for (const b of bots) b.frame(b.drawnAt + 17, 17);
  return { bots, r };
}
const median = (a: number[]): number => [...a].sort((x, y) => x - y)[a.length >> 1] ?? 0;

/* 1 to 3. Whole matches on four lines, and one that stalls. */
const lines: [string, number, object][] = [["a good line, 20 ms there and back", 20, {}], ["40 ms", 40, {}], ["80 ms", 80, {}], ["150 ms", 150, {}], ["60 ms with stalls", 60, { links: [{ ms: 30, jitter: 20, stallEvery: 60, stallMs: 260 }, { ms: 30, jitter: 20, stallEvery: 60, stallMs: 260 }] }]];
const loud = (r: { phones: readonly { settled: PuckRushLiveState | null }[] }, seat: number) => r.phones[0]!.settled!.hits[seat]!;
for (const [name, ms, over] of lines) {
  const played = await Promise.all([3, 11, 29].map((seed) => play(seed, ms, over)));
  const bots = played.flatMap((p) => [...p.bots]);
  const sum = (f: (b: Watched) => number) => bots.reduce((n, b) => n + f(b), 0);
  const [drawn, stick, frames, plain] = [sum((b) => b.jumps.drawn), sum((b) => b.jumps.stick), sum((b) => b.jumps.frames), sum((b) => b.jumps.plainDrawn)];
  const worst = Math.max(...bots.map((b) => b.jumps.worst));
  check.note(`${name}: puck jumps ${drawn} in ${frames} frames (${plain} without the camera), worst step ${worst.toFixed(3)} of a table 3.6 long; rival's stick jumps ${stick}`);
  // A line that stops for a quarter of a second has news to catch up on: there the camera is held to what it takes away.
  const fair = name.includes("stalls") ? drawn * 5 < plain : drawn < frames / 1_000;
  check(frames > 2_000 && fair, `${name}: the puck hardly ever moves faster than twice its top speed (${drawn} of ${frames} frames; ${plain} without the camera)`);
  check(Math.max(...bots.map((b) => b.slip)) === 0, `${name}: this player's stick is drawn where their thumb has it, on that frame`);
  const late = bots.flatMap((b) => b.late);
  check(late.length > 20 && late.every((n) => n === 0), `${name}: every one of a player's own strikes (${late.length}) sounds and sparks on the frame their phone plays it (${late.filter((n) => n).length} late)`);
  let even = true;
  for (const { bots: pair, r } of played) {
    const { points } = r.phones[0].done!.result!;
    pair.forEach((b, seat) => {
      if (b.cues.won !== points[seat] || b.cues.lost !== points[1 - seat]) even = false;
      // Soft touches make no sound, so never more strikes heard than the match had, but for a guess put right: a stalled line makes a few.
      if (b.cues.mine > loud(r, seat) * 1.1 + 2 || b.cues.theirs > loud(r, 1 - seat) * 1.1 + 2 || b.cues.theirs < 1) even = false;
    });
  }
  check(even, `${name}: one sound a goal and a strike, on both phones`);
  const behind = bots.flatMap((b) => b.behind.slice(60));
  const own = bots.flatMap((b) => b.atStrike);
  check.note(`${name}: rival drawn ${Math.round(median(behind))} ms behind in the middle, ${Math.round(Math.max(...behind))} at most; the puck at this player's own strikes ${Math.round(median(own))} ms, ${Math.round(Math.max(...own))} at most`);
  check(median(behind) < 330, `${name}: the rival is drawn ${(median(behind) / 1000).toFixed(2)} s behind (at most ${(Math.max(...behind) / 1000).toFixed(2)})`);
  check(median(own) < 17, `${name}: a struck puck is drawn at this very moment`);
}

/* 4. The words. */
const said = (b: Watched) => new Set(b.huds.flatMap((h) => (h.word ? [h.word.text] : [])));
const SHARP: PuckRushSkill = { speed: 0.11, error: 0.05, reaction: 120 };
const POOR: PuckRushSkill = { speed: 0.05, error: 0.6, reaction: 320 };
{
  const { bots } = await play(9, 40, {}, [SHARP, POOR]);
  const [a, b] = bots;
  const count = (w: Watched) => [...new Set(w.huds.filter((h) => h.mode === "count").map((h) => h.count))];
  check(same(count(a), [3, 2, 1]) && same(count(b), [3, 2, 1]), "both phones count 3, 2, 1 on the server's clock");
  const final = [a.huds.at(-1)!, b.huds.at(-1)!];
  check(Math.max(...final[0]!.points) === 5 && final[0]!.mode === "over" && final[0]!.flash === "me" && final[1]!.flash === "them", `over: the last goal stays up, in its winner's colour on both phones (${final[0]!.points.join("-")})`);
  check(same([...final[0]!.points].reverse(), final[1]!.points), "the two headers say the same score");
  check(said(a).has("Goal") && said(b).has("Marlowe scores") && said(a).has("Match point") && b.huds.some((h) => h.word?.text === "Match point" && h.word.small === "Marlowe"), "a goal is said on both phones, and match point, with whose it is on the other's");
  const flashes = a.huds.filter((h) => h.flash === "me" && h.mode === "play").length / 60;
  check(flashes > 0.5 * final[0]!.points[0] * (GOAL_MS / 1000) && flashes <= 1.2 * final[0]!.points[0] * (GOAL_MS / 1000), `each goal lights its player's side for ${GOAL_MS} ms`);
}
{
  const { bots } = await play(5, 40, { events: [{ at: 20_000, seat: 1, forMs: 6_000 }] });
  const [a, b] = bots;
  const quiet = [...new Set(a.huds.flatMap((h) => (h.quiet === null ? [] : [h.quiet])))];
  check(quiet[0] === 8 && quiet.every((n, i) => i === 0 || n < quiet[i - 1]!) && quiet.at(-1)! >= 3, `a rival who goes quiet: said after two seconds, then counted down (${quiet.join(", ")})`);
  check(said(a).has("Marlowe’s gone quiet") && said(a).has("Marlowe’s back"), "and said again when they are back");
  const lost = [...new Set(b.huds.flatMap((h) => (h.mode === "lost" ? [h.lostLeft] : [])))];
  check(lost.length > 1 && lost[0]! <= 8 && lost.every((n, i) => i === 0 || n < lost[i - 1]!) && said(b).has("You’re back"), `the one who dropped is told what is left, and that they are back (${lost.join(", ")})`);
}
{
  // A player who never touches the puck: it goes over after seven seconds, and the last three are said.
  const idle: PuckRushSkill = { speed: 0, error: 0, reaction: 200 };
  const { bots } = await play(9, 40, {}, [idle, idle]);
  const held = (b: Watched, text: RegExp) => b.huds.flatMap((h, i) => (h.word && text.test(h.word.text) && !(b.huds[i - 1]?.word && text.test(b.huds[i - 1]!.word!.text)) ? [h.word.small] : []));
  const [mine, theirs] = [held(bots[0], /^Shoot$/), held(bots[0], /^Marlowe must shoot$/)];
  check(mine.length >= 3 && theirs.length >= 3 && mine.every((s) => s === "or the puck goes to Marlowe") && theirs.every((s) => s === "or the puck comes to you"), `a puck kept too long is warned of each time (${mine.length} and ${theirs.length}), and says where it goes`);
  const spell = bots[0].huds.filter((h) => h.word?.text === "Shoot").length / mine.length;
  check(spell > 150 && spell <= 190, `for its last three seconds (${(spell / 60).toFixed(1)} s each)`);
  check(!said(bots[0]).has("Next goal wins") && bots[0].huds.at(-1)!.extra === 0, "none each at 60 seconds in an ordinary round: a draw, with no extra time");
}
{
  const idle: PuckRushSkill = { speed: 0, error: 0, reaction: 200 };
  const { bots } = await play(9, 40, { setup: { level: "normal", decider: true } }, [idle, idle]);
  const over = bots[0].huds.filter((h) => h.extra > 0);
  check(same([...new Set(over.map((h) => h.extra))].slice(0, 3), [1, 2, 3]) && over.every((h) => h.seconds === 0) && said(bots[0]).has("Next goal wins"), "a last round level at 60 seconds: extra time is counted up, and it says the next goal wins");
}
{
  // Driven by hand: four each, and a goal while a puck is being kept.
  const hud = new PuckRushHud({ phase: "playing", settled: { tick: 1 }, known: [1, 1], seat: 0, heardAt: 0 } as never, "Marlowe");
  const see = (points: [number, number], now: number, hold: number | null = null) => hud.read("in", { points, seconds: 30, extra: 0, count: 0, hold, holding: true } as never, now);
  see([3, 4], 0);
  check(see([4, 4], 100).word?.text === "Goal" && see([4, 4], 100 + GOAL_MS).word?.text === "Next goal wins", "four each: the goal first, then that the next one wins");
  check(see([4, 4], 1_200, 3).word?.text === "Shoot", "a puck about to be lost comes before it");
  const extra = (now: number) => hud.read("in", { points: [4, 4], seconds: 0, extra: 1, count: 0, hold: 2, holding: true } as never, now).word?.text;
  check(extra(9_000) === "Next goal wins" && extra(9_500) === "Next goal wins" && extra(14_000) === "Shoot", "but not before extra time is said as it starts");
}

/* The lamps: five a player, whoever they are, filled from their own side. */
{
  const m: PlMatch = { x: 0, y: 1, away: false, goals: [2, 1], of: 5, goal: { near: true, k: 1 }, struck: "near", flip: false };
  const row = (p: PlMatch) => Array.from({ length: 10 }, (_, i) => plMatchLamp(p, i)).map((l) => (l.glow ? (l.who ? "r" : "g") + (l.glow > 0.5 ? "!" : "") : ".")).join("");
  check(row(m) === "gg!.......r", `the hood's lamps are both scores, the newest brightest (${row(m)})`);
  check(row({ ...m, flip: true, goal: null }) === "rr.......g", "and from the rival's end, the other way about");
}
/* A touch: the stick goes just ahead of the thumb, a mouse holds its middle, and neither leaves its own half. */
for (const size of [{ width: 390, height: 730 }, { width: 375, height: 599 }]) {
  const [thumb, mouse] = [puckRushLiveTouch(size, size.width / 2, size.height * 0.6, false)!, puckRushLiveTouch(size, size.width / 2, size.height * 0.6, true)!];
  check(Math.abs(thumb.b - mouse.b - 0.2 * PR_U) <= 1 && thumb.a === 0, `${size.width} x ${size.height}: the stick is just ahead of a thumb, so the strike is seen`);
  const ends = [puckRushLiveTouch(size, 0, size.height, false), puckRushLiveTouch(size, size.width, size.height * 0.3, false)].map((p) => p!);
  check(ends.every((p) => Math.abs(p.a) <= Math.round(T.stickX * PR_U) && p.b < 0), `${size.width} x ${size.height}: and never outside its own half`);
}

/* 5. The stored match, read back. */
{
  const { r } = await play(9, 40);
  const { record, result } = r.phones[0].done!;
  const setup = r.phones[0].setup;
  const of = (seat: number) => puckRushMatchOf(9, { id: "puckrushlive", rev: 1, rules: 1, ...(result as FieldResult), setup, seat, slots: [1, 2] }, record!);
  const [mine, theirs] = [of(0), of(1)];
  check(mine.states.length === result!.endTick + 1 && mine.end === result!.endTick, "the replay is the stored match, tick for tick");
  check(mine.points.length > 0 && same(mine.points.at(-1)!.score, mine.final) && same(mine.final, result!.points), "its goals add up to the stored result");
  check(mine.points.length === theirs.points.length && mine.points.every((p, i) => p.mine !== theirs.points[i]!.mine && p.tick === theirs.points[i]!.tick), "the other player sees the same goals from their end");
  check((mine.won === null ? theirs.won === null : mine.won !== theirs.won) && same([...mine.scores].reverse(), theirs.scores), "and the other result");
  check([mine, theirs].every((m) => m.states.every((s) => s.sticks[0].y < 0)), "each with their own stick at the bottom");
  check(momentWords(mine, 0, "Marlowe") === "The first puck" && /^(Your|Marlowe’s) \w+ goal$/.test(momentWords(mine, mine.end, "Marlowe")), "and the replay names the goal it is at");
}
{
  const why = (final: [number, number], won: boolean | null, end: number, left: "me" | "them" | null = null) => puckRushWhy({ final, won, left, end: end * TICKS_PER_SECOND }, "Marlowe");
  check(why([5, 3], true, 52.5) === "First to five, with 7 seconds left." && why([3, 5], false, 43.2) === "Marlowe got to five with 16 seconds left.", "the result says how it was won, and with how long to go");
  check(why([5, 3], true, 59.5) === "First to five in the last second." && why([5, 3], true, 58.5) === "First to five, with 1 second left.", "to the last second");
  check(why([4, 4], null, 60) === "Four each after 60 seconds." && why([0, 0], null, 60) === "No goals after 60 seconds." && why([0, 0], null, 120) === "No goals after extra time.", "a draw");
  check(why([2, 1], true, 60) === "Ahead when the time ran out." && why([5, 4], true, 63) === "Level after 60 seconds, so the next goal won it.", "on the clock, and in extra time");
  check(why([2, 1], true, 30, "them") === "Marlowe was gone for ten seconds, so the game is yours." && why([2, 1], false, 30, "me").startsWith("You were gone for ten seconds"), "and a player who left");
}
{
  const at = (list: [0 | 1, number][], tick: number, more = {}) => puckRushTvLine({ points: list.map(([seat, s]) => ({ seat, tick: s * 60 })), tick: tick * 60, extra: false, hold: null, ...more }, ["Priya", "Sam"]);
  check(at([], 2) === "First to five goals" && at([[0, 5]], 9) === "Priya leads 1–0" && at([[0, 5], [1, 20]], 30) === "Level at 1–1", "the TV's line: the start, the leader, level");
  check(at([[1, 10], [0, 20], [0, 26]], 28) === "Two goals in 6 seconds for Priya" && at([[0, 5], [0, 20], [0, 33]], 50) === "Three goals in a row for Priya", "goals one after another");
  check(at([[0, 5], [0, 20], [1, 30], [0, 33], [0, 40]], 50) === "One more goal wins it for Priya" && at([[0, 5]], 9, { extra: true }) === "Next goal wins" && at([[0, 5]], 9, { hold: { seat: 1, left: 2 } }) === "Sam must shoot: 2", "match point, extra time and a puck kept too long");
}
check.report();
