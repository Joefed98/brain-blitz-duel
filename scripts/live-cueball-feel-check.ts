/**
 * live-cueball-feel-check (docs/live/next-live, c-01 to c-25): what a player of Cue Ball live sees and hears, measured on whole
 * matches between two scripted players through the real server and phone code on a simulated network, at 60 frames a second.
 * No browser: the screen's own parts (view.ts, drawn.ts, action.ts, hud.ts) are driven as CueBallLive.tsx drives them.
 *
 *  1. No ball ever jumps in a shot, the picture never goes back, and this player's own shot is drawn on the frame it is played.
 *  2. How far behind the rival's shot and the rival's cue are drawn, for each line.
 *  3. One sound a strike and a pot, on both phones, and a foul's on both.
 *  4. The words on the rail: the lag, each turn and why, ball in hand, the last seconds to shoot, the black, the last of the
 *     clock, extra time, a quiet rival and one who is back, this player's own drop, and the end.
 *  5. The header: the balls still up, the clock, the shot clock.
 *  6. The result's line, the replay's match and the TV's line, from the stored record alone, from either end.
 *
 *   bun scripts/live-cueball-feel-check.ts
 */
import { POOL_BLACK, POOL_CUE, POOL_INPUT_SHOT, POOL_ROLL } from "../src/lib/arcade/pool";
import type { FieldClientMessage } from "../src/lib/live/field/protocol";
import type { MatchLineState } from "../src/lib/live/match/line";
import { CueBallAction } from "../src/lib/live/games/cueball/action";
import { CueGlide, cueBallDrawn, cueBallTableState } from "../src/lib/live/games/cueball/drawn";
import { cueBallBlackOpen, cueBallLiveGame, HAND_ANY, HAND_BAULK, type CueBallCall, type CueBallLiveState, type CueBallTable } from "../src/lib/live/games/cueball/game";
import { clockOf, CueBallHud, toGo, type CueBallView, type Foot, type Hud } from "../src/lib/live/games/cueball/hud";
import { cueBallMatchOf, cueBallWhy } from "../src/lib/live/games/cueball/match";
import { CUE_BALL_LIVE_TUNING } from "../src/lib/live/games/cueball/tuning";
import { cueBallTvLine } from "../src/lib/live/games/cueball/tv";
import { cueBallShow, cueBallShown } from "../src/lib/live/games/cueball/view";
import { CUE_SKILLS, CueBallSimBot, playCueBall, type CueSkill } from "./live-cueball-bots";
import { checker, same } from "./live-field-prove";
import { playSim, type SimMatch } from "./live-field-sim";

const check = checker("live-cueball-feel-check");
/** The rival's cue turns steadily in these matches, so how old the drawn one is can be read from where it points. */
const SWEEP = 1 / 4_000;
/** live-cueball-check's own limit on a step between two frames, px: two and a half of the fastest ball's. */
const JUMP = (2.5 * CUE_BALL_LIVE_TUNING.lagMaxV * CUE_BALL_LIVE_TUNING.breakPct) / 100;

class Watched extends CueBallSimBot {
  readonly words: CueBallHud;
  readonly cues = { strike: [0, 0], pot: [0, 0], foul: [0, 0], turn: 0, hurry: 0, onBlack: 0, end: 0, click: 0, cushion: 0 };
  readonly action = new CueBallAction({
    strike: (_, mine) => void this.cues.strike[mine ? 0 : 1]!++,
    click: () => void this.cues.click++,
    cushion: () => void this.cues.cushion++,
    pot: (mine) => void this.cues.pot[mine ? 0 : 1]!++,
    foul: (mine) => void this.cues.foul[mine ? 0 : 1]!++,
    turn: () => void this.cues.turn++,
    hurry: () => void this.cues.hurry++,
    onBlack: () => void this.cues.onBlack++,
    end: () => void this.cues.end++,
  });
  private readonly glide = new CueGlide();
  huds: Hud[] = [];
  /** When each of this player's shots was played, and when each shot was first drawn rolling here, by turn. */
  played = new Map<number, number>();
  drawn = new Map<number, number>();
  cueLate: number[] = [];
  private before = 0;
  drawnAt = 0;
  private told = 0;

  constructor(seat: 0 | 1, seed: number, skill: CueSkill) {
    super(seat, seed, skill);
    this.words = new CueBallHud(this.phone, "Marlowe", "Cue Ball");
    const input = this.phone.input.bind(this.phone);
    this.phone.input = (k, p, now) => {
      if (k === POOL_INPUT_SHOT) this.played.set(this.phone.at(Infinity, now)!.play.turns, this.clock(now));
      return input(k, p, now);
    };
  }

  /** The match's own clock, ms: the two phones' clocks differ, and this is what they share. */
  private clock = (now: number): number => (this.phone.time(now) * 1000) / 60;

  override frame(now: number): FieldClientMessage | null {
    super.frame(now);
    this.drawnAt = now;
    const { phone } = this;
    const state: MatchLineState = phone.phase === "done" ? "settled" : phone.phase === "joining" ? "connecting" : phone.phase === "playing" && now - phone.heardAt > 2_500 ? "lost" : "live";
    const v = phone.phase === "joining" ? null : this.camera.view(now);
    const seat = Math.max(0, phone.seat);
    const said = v && !v.opening && v.turn !== seat && !v.state.play.moving ? cueBallShown(phone.shown[1 - seat], v.state.play.turns) : null;
    const theirs = this.glide.next(said, now - this.before);
    this.before = now;
    if (theirs && state === "live") this.cueLate.push(((((this.clock(now) * SWEEP) % 1) - theirs.angle + 1.5) % 1 - 0.5) / SWEEP);
    this.huds.push(this.words.read(state, v, now));
    if (!v) return null;
    const over = phone.phase === "done";
    this.action.frame(v.state, seat, now, { clock: v.mine ? v.clock : null, ...(over ? { end: phone.done!.result?.winner === seat } : {}) });
    const s = cueBallDrawn(v.state, seat);
    if (!v.opening && s.phase === POOL_ROLL && !this.drawn.has(v.state.play.turns)) this.drawn.set(v.state.play.turns, this.clock(now));
    if (!v.mine || now - this.told < 100) return null;
    this.told = now;
    return phone.show(cueBallShow({ turns: v.state.play.turns, angle: (this.clock(now) * SWEEP) % 1, power: 0, back: 14, tip: { x: 0, y: 0 }, white: null }), now);
  }
}

const QUICK = { aim: 0.5, pull: 5, think: 150 };
async function play(seed: number, ms: number, over: Partial<SimMatch<CueBallLiveState>> = {}, skills: [CueSkill, CueSkill] = [QUICK, QUICK]) {
  const bots = [new Watched(0, seed, skills[0]), new Watched(1, seed + 1000, skills[1])] as const;
  const r = await playSim({ game: cueBallLiveGame, bots, seed, links: [{ ms: ms / 2, jitter: 6 }, { ms: ms / 2, jitter: 6 }], ...over });
  // The frame after the last message.
  for (const b of bots) b.frame(b.drawnAt + 17);
  return { bots, r };
}
const median = (a: number[]): number => [...a].sort((x, y) => x - y)[a.length >> 1] ?? 0;

/* 1 to 3. Whole matches on five lines. */
const STALLS = { ms: 30, jitter: 20, stallEvery: 60, stallMs: 260 };
const lines: [string, number, object][] = [["20 ms there and back", 20, {}], ["40 ms", 40, {}], ["80 ms", 80, {}], ["150 ms", 150, {}], ["60 ms with stalls", 60, { links: [STALLS, STALLS] }]];
for (const [name, ms, over] of lines) {
  const played = await Promise.all([3, 11].map((seed) => play(seed, ms, over)));
  const bots = played.flatMap((p) => [...p.bots]);
  const shots = bots.reduce((n, b) => n + b.played.size, 0);
  check(bots.every((b) => b.backwards === 0), `${name}: the picture never goes back`);
  const jump = Math.max(...bots.map((b) => b.worst.drawn));
  check(jump <= JUMP, `${name}: no ball jumps (the longest step between two frames ${jump.toFixed(0)} px)`);
  const own = bots.flatMap((b) => [...b.played].map(([turn, at]) => (b.drawn.get(turn) ?? Infinity) - at));
  check(own.length > 10 && own.every((late) => late <= 34), `${name}: every one of a player's own ${shots} shots leaves the cue on the next frame or the one after (${Math.max(...own).toFixed(0)} ms at most)`);
  const late = played.flatMap(({ bots: [a, b] }) => [...[...a.played].map(([t, at]) => (b.drawn.get(t) ?? NaN) - at), ...[...b.played].map(([t, at]) => (a.drawn.get(t) ?? NaN) - at)]);
  check(late.every((l) => l > 0), `${name}: and every one of them is drawn from the cue on the other phone too`);
  const cue = bots.flatMap((b) => b.cueLate);
  check.note(`${name}: the rival's shot is drawn ${Math.round(median(late))} ms after it is struck in the middle, ${Math.round(Math.max(...late))} at most; their cue is ${Math.round(median(cue))} ms old`);
  check(median(late) < 550, `${name}: the rival's shot is drawn ${(median(late) / 1000).toFixed(2)} s behind`);
  check(median(cue) < 330, `${name}: and their cue ${(median(cue) / 1000).toFixed(2)} s behind`);
  const even = played.every(({ bots: [a, b], r }) => {
    const last = r.phones[0].settled!;
    const down = last.play.table.balls.filter((q) => q.down && q.id !== POOL_CUE).length;
    const strikes = a.played.size + b.played.size;
    return [a, b].every((w, i) => {
      const { strike, pot } = w.cues;
      // Each player's lag is a strike as well, one or two of them. The black goes down with the match over: it may be the end's sound alone.
      const lags = last.opener.retakes + 1;
      return strike[0]! === [a, b][i]!.played.size + lags && strike[0]! + strike[1]! === strikes + 2 * lags && pot[0]! + pot[1]! <= down && pot[0]! + pot[1]! >= down - 1;
    });
  });
  check(even, `${name}: one sound a strike and one a ball potted, on both phones`);
}

/* 4. The words, and 5. the header, over whole matches. */
const titles = (b: Watched) => new Set(b.huds.map((h) => h.foot.title));
const smalls = (b: Watched) => new Set(b.huds.map((h) => h.foot.small));
const all = [...(await Promise.all([5, 9, 14, 23].map((seed) => play(seed, 40, {}, [CUE_SKILLS.expert, CUE_SKILLS.club]))))];
const seen = all.flatMap((p) => [...p.bots]);
const anyTitle = (t: string) => seen.some((b) => titles(b).has(t));
const anySmall = (t: string) => seen.some((b) => smalls(b).has(t));
check(["Cue Ball", "Who breaks?", "You break", "Marlowe breaks", "Your break", "Marlowe’s break", "Your shot", "In. You go again", "Marlowe’s shot", "Marlowe pots one", "For the match"].every(anyTitle), "the rail says who breaks, whose shot it is, a pot, and when it is for the match");
check(["Yours is nearer the foot", "Pot the black to win", "Marlowe is on the black", "One more, then the black"].every(anySmall), "and under it why, and what is left");
for (const b of seen) {
  const turnsMatch = b.huds.every((h) => h.mode !== "play" || !h.turn || (h.turn === "me") !== h.foot.face);
  check(turnsMatch && b.huds.every((h) => !h.foot.controls || h.turn === "me"), "the rival's face is on the rail only on their turn, and the cue's controls only on this player's");
}
check(seen.every((b) => b.huds.every((h) => h.shot === null || (h.shot >= 0 && h.shot <= 1))), "the shot clock runs from full to empty");
check(seen.every((b) => b.cues.end === 1 && b.huds.at(-1)!.mode === "over"), "the end is said and sounds once");
check(seen.every((b) => { const last = b.huds.at(-1)!; const t = b.phone.settled!.play.table; return last.up[0].length + last.up[1].length === t.balls.filter((q) => !q.down && q.id !== POOL_CUE).length + (t.balls[POOL_BLACK]!.down ? 0 : 1); }), "the header's balls are the ones still on the table, and the black in both rows");

/** A rail's words for a moment made by hand. */
const start = cueBallLiveGame.init(1, { level: "normal", decider: false });
const at = (table: Partial<CueBallTable>, { turn = 0, age = 300, tick = 3_000, decider = false, seat = 0, read = {}, moving = false }: { turn?: number; age?: number; tick?: number; decider?: boolean; seat?: number; read?: { pulling?: boolean; placing?: boolean }; moving?: boolean } = {}): Foot => {
  const full = { ...start.play.table, breaking: false, hand: 0, tick, ...table } as CueBallTable;
  const state = { ...start, tick, openedAt: 300, opener: { ...start.opener, first: 0, last: [0, 0] }, play: { ...start.play, tick, turn, turns: 9, since: tick - age, moving, table: full } } as CueBallLiveState;
  const phone = { phase: "playing", settled: state, known: [tick, tick], seat, heardAt: 0, done: null, setup: { level: "normal", decider }, startsIn: () => 0 };
  const clock = moving ? null : Math.max(0, Math.ceil((720 - age) / 60));
  const view = { state, theirs: state, opening: false, mine: turn === seat && !moving, turn, clock, count: 0, away: false } as CueBallView;
  return new CueBallHud(phone as never, "Marlowe", "Cue Ball").read("live", view, 0, read).foot;
};
const says = (foot: Foot, title: string, small: string, tone: Foot["tone"]) => foot.title === title && foot.small === small && foot.tone === tone;
const downOf = (seat: number, n: number) => start.play.table.balls.map((b) => (b.id > 0 && (seat === 0 ? b.id <= n : b.id >= 9 && b.id < 9 + n) ? { ...b, down: 1 } : b));
const call = (what: CueBallCall, seat: number, tick = 2_990) => ({ what, seat, tick });
check(says(at({}), "Your shot", "Any four, then the black", "you") && says(at({}, { turn: 1 }), "Marlowe’s shot", "Any four, then the black", "them"), "a turn: whose shot, and what they have left");
check(says(at({ balls: downOf(0, 3) }), "Your shot", "One more, then the black", "you") && toGo({ ...start.play.table, balls: downOf(1, 2) } as CueBallTable, 1) === "Two more, then the black", "one and two more");
check(says(at({}, { read: { pulling: true } }), "Push to shoot", "Let go to think again", "you"), "the cue drawn back: what shoots and what doesn't");
check(says(at({ balls: downOf(0, 2), call: call("pot", 0) }, { age: 20 }), "In. You go again", "Two more, then the black", "you") && says(at({ balls: downOf(1, 3), call: call("pot", 1) }, { age: 20, turn: 1 }), "Marlowe pots one", "They go again. One more, then the black", "them"), "a pot, from both sides");
const FOUL: [CueBallCall, string, string][] = [["scratch", "the white went in", "the white went in"], ["wrong-ball", "you hit the wrong ball first", "they hit the wrong ball first"], ["no-ball", "you hit nothing", "they hit nothing"], ["their-ball", "you potted theirs", "they potted yours"]];
check(FOUL.every(([what, mine, theirs]) => says(at({ hand: HAND_ANY, call: call(what, 0) }, { age: 20, turn: 1 }), "Marlowe places the white", `Your foul: ${mine}`, "them") && says(at({ hand: HAND_ANY, call: call(what, 1) }, { age: 20 }), "Ball in hand", `Their foul: ${theirs}`, "you")), "every foul, from both sides, by name");
check(says(at({ hand: HAND_ANY }), "Ball in hand", "Drag the white anywhere", "you") && says(at({ hand: HAND_BAULK, breaking: true }), "Your break", "Drag the white anywhere behind the line", "you") && at({ hand: HAND_ANY }, { turn: 1, read: { placing: true } }).title === "Marlowe places the white", "ball in hand, and a break");
check(says(at({}, { age: 545 }), "3 seconds", "Shoot, or it’s Marlowe’s turn", "hot") && says(at({}, { age: 665 }), "1 second", "Shoot, or it’s Marlowe’s turn", "hot") && at({}, { age: 725 }).title === "Now!", "the last three seconds to shoot");
check(says(at({ call: call("timeout", 1) }, { age: 20 }), "Your shot", "They ran out of time", "you") && says(at({ call: call("timeout", 0) }, { age: 20, turn: 1 }), "Marlowe’s shot", "You ran out of time", "them"), "a turn that ran out");
check(says(at({ balls: downOf(0, 4) }), "For the match", "Pot the black to win", "you") && says(at({ balls: downOf(1, 4) }, { turn: 1 }), "For the match", "Marlowe is on the black", "them") && at({ balls: downOf(1, 4) }).title === "Your shot", "on the black, for the one who is");
check(says(at({}, { tick: (175 - 16) * 60 }), "16 seconds left", "Level. A pot puts you ahead", "you") && at({ balls: downOf(0, 1) }, { tick: 9_600 }).small === "You’re ahead on points" && at({ balls: downOf(1, 1) }, { tick: 9_600 }).small === "You’re behind on points", "the last of the three minutes, and how it stands");
check(says(at({}, { tick: 8_900, decider: true }), "Next lead wins", "Pot this and the match is yours", "you") && clockOf(8_900, true).text === "+4" && clockOf(0, true).text === "2:25" && clockOf(0, false).text === "2:55" && clockOf(8_900, false).text === "0:27", "a last round level at its time: extra time is counted up, and the next lead wins");

/* The lag is played unseen. One of them takes five seconds over it: the other, who has played, is told nothing by it. */
{
  const bots = [new Watched(0, 5, QUICK), new Watched(1, 1005, QUICK)] as const;
  const [quick, slow] = bots;
  const late = slow.phone.input.bind(slow.phone);
  slow.phone.input = (k, p, now) => (slow.phone.time(now) < 300 ? undefined : late(k, p, now));
  await playSim({ game: cueBallLiveGame, bots, seed: 5, links: [{ ms: 20, jitter: 6 }, { ms: 20, jitter: 6 }] });
  const struck = [quick, slow].map((b) => b.huds.findIndex((h) => h.turn !== null));
  check(struck.every((i) => i > 300), `a player who takes five seconds over their lag (who breaks is known ${struck.join(" and ")} frames in)`);
  check(bots.every((b) => b.huds.every((h) => h.quiet === null)) && !titles(quick).has("Marlowe’s back"), "a slow lag isn't a rival gone quiet, and neither is a quick one: nobody learns who has played");
}

/* Lines that drop. */
{
  const { bots } = await play(5, 40, { events: [{ at: 30_000, seat: 1, forMs: 6_000 }] });
  const [a, b] = bots;
  const quiet = [...new Set(a.huds.flatMap((h) => (h.quiet === null ? [] : [h.quiet])))];
  check(quiet[0] === 8 && quiet.every((n, i) => i === 0 || n < quiet[i - 1]!) && quiet.at(-1)! >= 3, `a rival who goes quiet: counted down from eight (${quiet.join(", ")})`);
  const lost = [...new Set(b.huds.flatMap((h) => (h.mode === "lost" ? [h.lostLeft] : [])))];
  check(lost.length > 1 && lost.every((n, i) => i === 0 || n < lost[i - 1]!), `the one who dropped is told what is left (${lost.join(", ")})`);
  check(titles(b).has("You’re back") && !titles(a).has("You’re back"), "and that they are back");
}
{
  // The rival's line goes on the rival's own turn: the rail says so, and that they are back.
  let found = false;
  for (const when of [20_000, 24_000, 28_000, 32_000]) {
    const { bots } = await play(14, 40, { events: [{ at: when, seat: 1, forMs: 5_000 }] });
    found ||= titles(bots[0]).has("Marlowe’s gone quiet") && titles(bots[0]).has("Marlowe’s back") && smalls(bots[0]).has("Still their shot");
  }
  check(found, "a rival quiet on their own turn: the rail says so, and that it is still their shot when they are back");
}
{
  const { bots } = await play(9, 40, { absent: 1 });
  const left = [...new Set(bots[0].huds.flatMap((h) => (h.waitLeft === null ? [] : [h.waitLeft])))];
  check(left[0] === 12 && left.at(-1)! <= 1 && bots[0].huds.every((h) => h.mode === "wait"), `a rival who never comes: counted from the fourth second (${left[0]} to ${left.at(-1)})`);
}

/* 6. The stored match, read back from both ends. */
for (const { r } of all.slice(0, 2)) {
  const { record, result } = r.phones[0].done!;
  const setup = r.phones[0].setup;
  const of = (seat: number) => cueBallMatchOf(r.phones[0].settled!.play.table.seed, { id: "cueball", rev: 1, rules: 1, ...result!, setup, seat, slots: [1, 2] }, record!);
  const [mine, theirs] = [of(0), of(1)];
  check(mine.states.length === result!.endTick + 1 && same(cueBallLiveGame.standing(mine.states.at(-1)!).points, result!.points), "the replay is the stored match, tick for tick, and comes to the stored result");
  check(same([...mine.final].reverse(), theirs.final) && same([...mine.scores].reverse(), theirs.scores) && (mine.won === null ? theirs.won === null : mine.won === !theirs.won), "the other player sees the other result");
  check(mine.beats.length === theirs.beats.length && mine.beats.every((b, i) => b.mine !== theirs.beats[i]!.mine && b.struck <= b.tick) && mine.shots.length <= mine.beats.length, "and the same shots, theirs above the line");
  const why = cueBallWhy(mine, "Marlowe");
  check(why.length > 10 && !/undefined|null/.test(why) && !/\b[Yy]ou/.test(cueBallWhy(mine, "Sam", "Priya")), `the result's line, and the TV's, which never says "you" (${why})`);
  const drawn = cueBallTableState(mine.states.at(-1)!.play.table, 1, 1);
  check(drawn.balls.filter((b) => b.id >= 1 && b.id <= 7 && b.down).length === theirs.states.at(-1)!.play.table.balls.filter((b) => b.id >= 9 && b.down).length, "each player's own balls are drawn as the plain ones");
}
{
  const why = (over: object, me: string | null = null) => cueBallWhy({ black: null, won: true, left: null, extra: false, ...over } as never, me ? "Sam" : "Marlowe", me);
  const black = { mine: true, potted: true, open: true, both: true };
  check(why({ black }) === "Both on the black, and you potted it." && why({ black: { ...black, mine: false }, won: false }) === "Both on the black, and Marlowe potted it." && why({ black: { ...black, both: false } }, "Priya") === "Priya potted the black.", "won on the black");
  check(why({ black: { mine: false, potted: false, open: false, both: false } }) === "Marlowe potted the black too soon." && why({ black: { mine: true, potted: false, open: true, both: true }, won: false }) === "You potted the black with a foul.", "lost on it");
  check(why({ won: null }) === "Level on points when the time ran out." && why({}) === "Ahead on points when the time ran out." && why({ extra: true }) === "Level when the time ran out, so the next lead won it.", "on the clock, a draw and extra time");
  check(why({ left: "them" }) === "Marlowe was gone for ten seconds, so the game is yours." && why({ left: "them" }, "Priya") === "Sam was gone for ten seconds.", "and a player who left");
}
{
  const m = playCueBall(5, [CUE_SKILLS.expert, CUE_SKILLS.expert]);
  const names = ["Priya", "Sam"] as const;
  const s = m.state;
  const mid = (over: Partial<CueBallTable>, turn = 1) => cueBallTvLine({ ...s, play: { ...s.play, turn, table: { ...s.play.table, blackTo: null, breaking: false, hand: 0, call: null, balls: start.play.table.balls, ...over } } }, names);
  check(mid({}) === "Sam’s shot. Four more, then the black" && mid({ balls: downOf(0, 4) }) === "Sam’s shot. Priya is on the black" && mid({ balls: downOf(1, 4) }) === "Sam is on the black", "the TV's line says whose shot it is and who is on the black");
  check(mid({ balls: start.play.table.balls.map((b) => ((b.id >= 1 && b.id <= 4) || (b.id >= 9 && b.id <= 12) ? { ...b, down: 1 } : b)) }) === "Both on the black. This one wins it" && cueBallTvLine(s, names, { over: true }).length > 8 && cueBallBlackOpen(s.play.table, 0) !== undefined, "and when one shot can win it");
}
check.report();
