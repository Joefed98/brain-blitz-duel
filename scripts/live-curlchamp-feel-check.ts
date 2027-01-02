/**
 * live-curlchamp-feel-check (docs/live/games/curl-champ.md "Rev 2"): what a player of live Curl Champ sees and hears, measured on whole matches
 * between two scripted players through the real server and phone code on a simulated network, at 60 frames a second. No browser: the
 * screen's own parts (view.ts, look.ts, hud.ts, action.ts) are driven as CurlChampLive.tsx drives them.
 *
 *  1. The picture never goes back, and no stone on it ever jumps, whoever threw it.
 *  2. A player's own stone leaves on the next frame, and is heard as it leaves; each stone is heard once.
 *  3. How far behind the rival's stones are drawn, printed for each line. Their aim is the red ring, where they have it.
 *  4. The words on the card and the header's ends, stones, points and shot clock, through a whole match; a quiet rival, one who is
 *     back, this player's own drop, a rival who never comes; the stake with the last stone.
 *  5. The result's line, the chart and the replay's moments, from the stored record alone, seen from either end.
 *  6. The TV's line, clock and points, from the same match.
 *
 *   bun scripts/live-curlchamp-feel-check.ts
 */
import { CU, CURL_INPUT_TAP, CURL_INPUT_THROW, CURL_SLIDE, CURL_TRAVEL, TEAM_MINE } from "../src/lib/arcade/curling";
import { curl9AidsFor, type CurlGuide, CurlGuideMaker } from "../src/lib/arcade/curlingGuide";
import { TICKS_PER_SECOND } from "../src/lib/arcade/engine";
import type { FieldResult } from "../src/lib/live/field/game";
import type { MatchLineState } from "../src/lib/live/match/line";
import { CurlChampAction } from "../src/lib/live/games/curlchamp/action";
import { curlChampLiveGame2, type CurlChampLiveState } from "../src/lib/live/games/curlchamp/game";
import { CurlHand } from "../src/lib/live/games/curlchamp/hand";
import { CurlChampHud, winsWith, type Hud } from "../src/lib/live/games/curlchamp/hud";
import { countedOf, CurlScene, ghostShow, ghostShown, isLast, type CurlLook, unguessed } from "../src/lib/live/games/curlchamp/look";
import { curlMatchOf, curlWhy, momentWords } from "../src/lib/live/games/curlchamp/match";
import { curlTvLine } from "../src/lib/live/games/curlchamp/tv";
import { tvView } from "../src/lib/live/games/curlchamp/tvView";
import { CURL_CHAMP_LIVE_TUNING_V2 as T } from "../src/lib/live/games/curlchamp/tuning";
import { curlChampCamera } from "../src/lib/live/games/curlchamp/view";
import { CURL2_SKILLS, Curl2SimBot, type Curl2Skill } from "./live-curlchamp-v2-bots";
import { checker, same } from "./live-field-prove";
import { playSim, type SimMatch } from "./live-field-sim";

const check = checker("live-curlchamp-feel-check");
const GUIDE = { say: "Stop it on the button", sub: "Stone 2 of 4. Drag to aim, push up to throw", tone: "gold", push: null } as unknown as CurlGuide;

/** A bot whose phone is also drawn by the screen's own parts. */
class Seen extends Curl2SimBot {
  readonly eyes = curlChampCamera(this.phone, T);
  readonly scene = new CurlScene();
  readonly words = new CurlChampHud(this.phone, "Marlowe");
  readonly heard = { mine: 0, theirs: 0, counts: 0, turns: 0, ticks: 0 };
  readonly action = new CurlChampAction({
    slide: () => {}, sweep: () => {}, hit: () => {}, board: () => {}, notch: () => {}, stop: () => {},
    release: (mine) => void this.heard[mine ? "mine" : "theirs"]++,
    count: () => void this.heard.counts++,
    turn: () => void this.heard.turns++,
    tick: () => void this.heard.ticks++,
  });
  huds: Hud[] = [];
  behind: number[] = [];
  /** The furthest a stone went in a frame beyond what its speed allows, cm; whether the picture ever went back, and frames from a throw to the stone leaving. */
  jump = 0;
  back = 0;
  leaves: number[] = [];
  ring: string[] = [];
  drawnAt = 0;
  private was: { look: CurlLook; tick: number } | null = null;
  private threw: number | null = null;
  private sent = 0;

  override frame(now: number): ReturnType<Curl2SimBot["frame"]> {
    const out = super.frame(now);
    this.drawnAt = now;
    const { phone } = this;
    const state: MatchLineState = phone.phase === "done" ? "settled" : phone.phase === "joining" ? "connecting" : phone.phase === "playing" && now - phone.heardAt > 2_500 ? "lost" : "live";
    const raw = this.eyes.view(now);
    const v = raw && { ...raw, state: unguessed(raw.state, phone.settled) };
    const look = v && this.scene.frame(v.state, phone.seat, now, { over: isLast(phone, v.state) });
    const aim = v && look!.rival ? ghostShown(phone.shown[1 - phone.seat], v.state.play.turns) : null;
    if (aim) this.ring.push(`${v!.state.play.turns}:${aim.x}:${aim.y}`);
    const hud = this.words.read(state, v, look, now, { guide: look && !look.rival && look.seat !== null ? GUIDE : null, ghost: aim !== null });
    this.huds.push(hud);
    if (!v || !look || (phone.phase !== "playing" && phone.phase !== "done") || v.count > 0) {
      this.was = null;
      this.action.jump();
      return out;
    }
    const counted = v.state.openedAt ? countedOf(v.state) : null;
    this.action.frame(look, { count: counted ? counted.gain[phone.seat]! > 0 : null, clock: look.rival ? null : hud.clock });
    if (look.rival && look.s.phase === CURL_TRAVEL) this.behind.push(((phone.time(now) - v.state.tick) * 1000) / TICKS_PER_SECOND);
    // This player's throw: the frames until its stone is on its way in the picture.
    if (this.threw !== null) {
      this.threw++;
      if (!look.rival && look.s.phase !== 0) {
        this.leaves.push(this.threw);
        this.threw = null;
      }
    }
    const { was } = this;
    const { s } = look;
    if (was) {
      const ticks = v.state.tick - was.tick;
      if (ticks < 0) this.back++;
      if (was.look.key === look.key && was.look.s.x.length === s.x.length) {
        const fast = Math.max(0, ...[was.look.s, s].flatMap((at) => at.vx.map((vx, i) => Math.hypot(vx, at.vy[i]!)))) / CU;
        s.x.forEach((x, i) => (this.jump = Math.max(this.jump, Math.hypot(x - was.look.s.x[i]!, s.y[i]! - was.look.s.y[i]!) / CU - fast * Math.min(ticks, 1.6 * ((now - this.lastAt) * 60) / 1000 + 1))));
      }
    }
    this.lastAt = now;
    this.was = { look, tick: v.state.tick };
    return out;
  }
  private lastAt = 0;
  note(k: number): void {
    if (k === CURL_INPUT_THROW) [this.threw, this.sent] = [0, this.sent + 1];
  }
  get thrown(): number {
    return this.sent;
  }
  constructor(seat: 0 | 1, seed: number, skill: Curl2Skill) {
    super(seat, seed, skill);
    const input = this.phone.input.bind(this.phone);
    this.phone.input = (k, p, now) => {
      input(k, p, now);
      this.note(k);
    };
  }
}

async function play(seed: number, ms: number, over: Partial<SimMatch<CurlChampLiveState>> = {}, skills = [CURL2_SKILLS.club, CURL2_SKILLS.casual]) {
  const bots = [new Seen(0, seed, skills[0]!), new Seen(1, seed + 1000, skills[1]!)] as const;
  const r = await playSim({ game: curlChampLiveGame2, bots, seed, links: [{ ms: ms / 2, jitter: 6 }, { ms: ms / 2, jitter: 6 }], ...over });
  // The screen stays while the last stone stops on it, as the room's does.
  for (let i = 0; i < 60; i++) for (const b of bots) b.frame(b.drawnAt + 17);
  return { bots, r };
}
const median = (a: number[]): number => [...a].sort((x, y) => x - y)[a.length >> 1] ?? 0;
const said = (b: Seen) => new Set(b.huds.flatMap((h) => (h.card ? [h.card.say] : [])));
const subs = (b: Seen) => new Set(b.huds.flatMap((h) => (h.card ? [h.card.sub] : [])));

/* 1 to 3. Whole matches on four lines, and one that stalls. */
const stall = { ms: 30, jitter: 20, stallEvery: 60, stallMs: 260 };
const lines: [string, number, object][] = [["a good line, 20 ms there and back", 20, {}], ["40 ms", 40, {}], ["80 ms", 80, {}], ["150 ms", 150, {}], ["60 ms with stalls", 60, { links: [stall, stall] }]];
let whole: Awaited<ReturnType<typeof play>> | null = null;
for (const [name, ms, over] of lines) {
  const played = [await play(3, ms, over), await play(11, ms, over)];
  if (ms === 40) whole = played[0]!;
  const bots = played.flatMap((p) => [...p.bots]);
  const worst = (f: (b: Seen) => number) => Math.max(...bots.map(f));
  check(worst((b) => b.back) === 0, `${name}: the picture never goes back`);
  check(worst((b) => b.jump) <= 1, `${name}: no stone ever jumps (the worst is ${worst((b) => b.jump).toFixed(2)} cm beyond its own speed, under 1 cm)`);
  check(bots.every((b) => b.thrown >= 7 && b.leaves.length === b.thrown && Math.max(...b.leaves) <= 2), `${name}: a player's own stone is on its way within two frames of the finger lifting, all ${bots.reduce((n, b) => n + b.thrown, 0)} of them`);
  check(played.every(({ bots: [a, b] }) => a.heard.mine === a.thrown && b.heard.mine === b.thrown && a.heard.theirs === b.thrown - 1 && b.heard.theirs === a.thrown - 1), `${name}: each stone is heard once as it leaves, the other player's too (but for their first, which is hidden)`);
  const behind = bots.flatMap((b) => b.behind);
  check.note(`${name}: rival's stone drawn ${Math.round(median(behind))} ms behind in the middle, ${Math.round(Math.max(...behind))} at most`);
  check(median(behind) < 500, `${name}: the rival's stone is drawn ${(median(behind) / 1000).toFixed(2)} s behind (at most ${(Math.max(...behind) / 1000).toFixed(2)})`);
}
check(whole!.bots.every((b) => new Set(b.ring.map((x) => x.split(":")[0])).size >= 3), "the rival's aim is there to be drawn on each of their turns");
check(same(ghostShown(ghostShow(4, { startX: 12.4, x: -33.6, y: 91.2, turn: 1 }), 4), { startX: 12, x: -34, y: 91, turn: 1 }) && ghostShown([4, 0, 0, 0, 0], 5) === null && ghostShown([4, 9999, -9999, 9999, 7], 4)!.x === -170 && ghostShown([4, 1], 4) === null, "an aim is sent in whole numbers, kept to the ice, and only for the turn it is for");

/* 4. The words and the header. */
{
  const [a, b] = whole!.bots;
  const count = (w: Seen) => [...new Set(w.huds.filter((h) => h.mode === "count").map((h) => h.count))];
  check(same(count(a), [3, 2, 1]) && same(count(b), [3, 2, 1]), "both phones count 3, 2, 1 on the server's clock");
  check([a, b].every((w) => said(w).has("Nearest picks the order") && subs(w).has("You both throw one, hidden till they stop")), "the first stone says what it is for");
  const picks = [a, b].filter((w) => w.huds.some((h) => h.pick));
  check(picks.length === 1 && [...subs(picks[0]!)].some((t) => /^You choose\. \d seconds?$/.test(t)) && said(picks[0]! === a ? b : a).has("Marlowe is nearer"), "one of the two is nearer and picks the order, with the seconds they have");
  check([a, b].every((w) => said(w).has("Marlowe’s stone") && subs(w).has("The red ring is where they’re aiming") && subs(w).has("Watch where it stops")), "the rival's turn: their aim, then their stone");
  check([a, b].every((w) => [1, 2, 3].every((n) => [...subs(w)].some((t) => t === `Stone ${n} of 3. Drag to aim, push up to throw`)) && ![...subs(w)].some((t) => / of 4/.test(t))), "this player's own stones are counted of three, not Practice's four");
  const wheres = (w: Seen) => [...new Set(w.huds.map((h) => h.where.join(" ")))];
  check([a, b].every((w) => same(wheres(w).slice(0, 3), ["First stone", "End 1 of 2", "End 2 of 2"])), "the header goes from the first stone through the two ends");
  check([a, b].every((w) => w.huds.every((h) => h.clock === null || (h.clock >= 0 && h.clock <= T.shotSeconds))), `the shot clock is never more than ${T.shotSeconds}`);
  const last = [a.huds.at(-1)!, b.huds.at(-1)!];
  check(same([...last[0]!.points].reverse(), last[1]!.points) && same([...last[0]!.points], whole!.r.phones[0].done!.result!.points), "the two headers say the same score at the end, the stored one");
  check([a, b].every((w) => w.huds.every((h, i) => !i || h.mode !== "play" || w.huds[i - 1]!.mode !== "play" || h.points[0] + h.points[1] >= w.huds[i - 1]!.points[0] + w.huds[i - 1]!.points[1])), "and the points shown never go down");
  const ends = (w: Seen) => [...said(w)].filter((t) => /^(You score|Marlowe scores|Nobody scores)/.test(t));
  check(ends(a).length >= 1 && ends(a).length === ends(b).length && ends(a).every((t) => ends(b).includes(t.startsWith("You score") ? t.replace("You score", "Marlowe scores") : t.replace("Marlowe scores", "You score"))), `each end is counted in words, the same from both sides (${ends(a).join(", ")})`);
  check([a, b].every((w) => w.huds.some((h) => h.last === "me") && w.huds.some((h) => h.last === "them")), "the last stone of an end is marked, and each player has it once");
  check([a, b].every((w) => w.heard.counts >= 3 && w.heard.turns >= 5), "an end counted and a turn come round are heard");
}
{
  const { bots: [a, b] } = await play(5, 40, { events: [{ at: 40_000, seat: 1, forMs: 6_000 }] });
  const quiet = [...new Set(a.huds.flatMap((h) => (h.quiet === null ? [] : [h.quiet])))];
  check(quiet[0] === 8 && quiet.every((n, i) => i === 0 || n < quiet[i - 1]!), `a rival who goes quiet: counted down in the header (${quiet.join(", ")})`);
  const lost = [...new Set(b.huds.flatMap((h) => (h.mode === "lost" ? [h.lostLeft] : [])))];
  check(lost.length > 1 && lost.every((n, i) => i === 0 || n < lost[i - 1]!), `the one who dropped is told what is left (${lost.join(", ")})`);
  check(said(b).has("You’re back"), "and that they are back");
  check(a.huds.every((h) => h.word === null), "nothing is written over the ice: the card has it");
}
{
  // The same, on the rival's turn: the card says it, and that their clock runs.
  let found = false;
  for (const at of [34_000, 41_000, 48_000, 55_000]) {
    const { bots: [a] } = await play(5, 40, { events: [{ at, seat: 1, forMs: 4_500 }] });
    found ||= said(a).has("Marlowe’s gone quiet") && subs(a).has("Their shot clock keeps running") && said(a).has("Marlowe’s back") && subs(a).has("Still their stone");
  }
  check(found, "on the rival's own turn the card says they have gone quiet, and that they are back");
}
{
  const { bots: [a] } = await play(9, 40, { absent: 1 });
  const left = [...new Set(a.huds.flatMap((h) => (h.waitLeft === null ? [] : [h.waitLeft])))];
  check(left[0] === 12 && left.at(-1)! <= 1 && a.huds.every((h) => h.mode === "wait") && a.phone.settled === null, `a rival who never comes: counted down, and the match never starts (${left.join(", ")})`);
}
{
  // Somebody who never throws: the last three seconds are said and heard, and then that the stone is lost.
  const { bots: [a, b] } = await play(9, 40, {}, [{ ...CURL2_SKILLS.club, think: 99_999 }, CURL2_SKILLS.club]);
  check([3, 2, 1].every((n) => said(a).has(`${n} second${n === 1 ? "" : "s"}`)) && subs(a).has("Throw, or you lose this stone") && a.heard.ticks >= 9, "the last three seconds of the shot clock are said and heard");
  check(said(a).has("Out of time") && said(b).has("Marlowe ran out of time"), "and a stone that was lost, to both");
}
{
  const table = (over: object) => ({ left: [1, 0], banked: [0, 1], ends: 1, extras: 0, owner: [0, 1, 0, 1, 1], sheet: { live: [1, 1, 1, 1, 1] }, ...over }) as never;
  check(winsWith(table({}), 0) === 2 && winsWith(table({ banked: [1, 1] }), 0) === 1 && winsWith(table({ banked: [2, 0] }), 0) === 1, "the last stone: how many must lie nearest to win with it");
  check(winsWith(table({ banked: [0, 3] }), 0) === null && winsWith(table({ ends: 0 }), 0) === null && winsWith(table({ left: [1, 1] }), 0) === null && winsWith(table({ extras: 1 }), 0) === null, "and nothing is said where it can't win, or isn't the last");
}

/* 5. The stored match, read back. */
const stored = (r: Awaited<ReturnType<typeof play>>["r"], seed: number, seat: number) => {
  const { record, result } = r.phones[0].done!;
  return curlMatchOf(seed, { id: "curlchamp", rev: 2, rules: 1, ...(result as FieldResult), setup: r.phones[0].setup, seat, slots: [1, 2] }, record!);
};
{
  const [mine, theirs] = [stored(whole!.r, 3, 0), stored(whole!.r, 3, 1)];
  const { result } = whole!.r.phones[0].done!;
  check(mine.states.length === result!.endTick + 1 && mine.states.at(-1)!.tick === result!.endTick, "the replay is the stored match, tick for tick");
  const stones = mine.throws.filter((t) => t.what === "end");
  check(mine.throws.filter((t) => t.what === "first").length % 2 === 0 && (stones.length === 12 || !mine.states.at(-1)!.play.table.over) && mine.throws.every((t) => t.to > t.from || t.lost), `its stones are all there: two first ones and ${stones.length} in the ends`);
  check(mine.points.filter((p) => p.mine).at(-1)?.n === (mine.final[0] || undefined) && mine.points.filter((p) => !p.mine).at(-1)?.n === (mine.final[1] || undefined), "the chart's numbers come to the stored result");
  check(mine.won !== theirs.won && same([...mine.scores].reverse(), theirs.scores) && mine.throws.every((t, i) => t.mine !== theirs.throws[i]!.mine && t.from === theirs.throws[i]!.from), "and the other player sees the same from their side");
  const look = new CurlScene().frame(mine.states.at(-1)!, 0, 0, { over: true });
  const last = mine.states.at(-1)!.play.table;
  check(look.s.team.every((t, i) => (t === TEAM_MINE) === (last.owner[i] === 0)), "this player's stones are the gold ones in it");
  const words = new Set(mine.states.map((s) => momentWords(mine, s.tick, "Marlowe")));
  check(["Nearest picks the order", "The first stones", "Your first stone, end 1", "Marlowe’s first stone, end 1", "End 1 is counted"].every((t) => words.has(t)) && (words.has("Your last stone") || words.has("Marlowe’s last stone")), "each moment of it has its words");
  check.note(`its moments: ${[...words].join("; ")}`);
}
{
  const over = { play: { table: { over: true } } } as unknown as CurlChampLiveState;
  const why = (o: object) => curlWhy({ won: true, left: null, extras: 0, closing: { gain: [2, 0], made: true }, throws: [{ mine: true }] as never, states: [over], ...o }, "Marlowe");
  check(why({}) === "Your last stone counted two." && why({ won: false, closing: { gain: [0, 2], made: true }, throws: [{ mine: false }] }) === "Marlowe’s last stone counted two.", "the result says how it was won: the last stone");
  check(why({ closing: { gain: [1, 0], made: false } }) === "One in the last end." && why({ closing: { gain: [0, 1], made: true } }) === "Ahead after the first end, and held on.", "the last end, or the first");
  check(why({ won: null, extras: 2 }) === "Two extra stones each, and still level." && why({ extras: 1 }) === "Level after two ends. Your extra stone was nearer.", "extra stones, drawn and won");
  check(why({ left: "them" }).startsWith("Marlowe was gone for ten seconds") && why({ left: "me" }).startsWith("You were gone"), "and a player who left");
}

/* 6. The TV. */
{
  const { states, final } = stored(whole!.r, 3, 0);
  const tv = tvView(["Ada", "Bo"], ["red", "blue"]);
  const reads = states.map((s, i) => tv.read({ a: s, b: s, share: 0, tick: s.tick, lagMs: 0, count: 0, quiet: [null, null], over: i === states.length - 1 }, (s.tick * 1000) / 60));
  const text = new Set(reads.map((r) => r.line));
  check(reads.every((r, i) => !i || r.points[0] + r.points[1] >= reads[i - 1]!.points[0] + reads[i - 1]!.points[1]) && same([...reads.at(-1)!.points], final), "the TV's points only go up, to the stored result");
  check(["One stone each: the nearest picks the order", "Ada’s first stone", "Bo’s first stone"].every((t) => text.has(t)) && [...text].some((t) => /scores (one|two|three)$/.test(t)) && /^(Ada|Bo) wins \d–\d$|^Level at/.test(reads.at(-1)!.line), "its line says whose stone it is, what an end came to, and who won");
  check([...text].every((t) => !/\b(you|your)\b/i.test(t)) && reads.every((r) => r.clock === "" || /^0:(0\d|10)$/.test(r.clock)), "never \"you\", and a shot clock of ten seconds");
  check(reads.some((r) => r.won !== null) && curlTvLine(states[200]!, ["Ada", "Bo"]) === "One stone each: the nearest picks the order", "a counted end lights its player");
}
// A finger put on the ice while the stone is still in the hand ("Get ready to sweep"), and held quite still, sweeps once the stone runs.
{
  const maker = new CurlGuideMaker(curl9AidsFor("normal"));
  const hand = new CurlHand(() => maker, () => {});
  const at = (phase: number, travelTicks = 0, sweep = 0) => ({ phase, travelTicks, sweep });
  const early = [hand.pointer("down", 195, 500, 0, "sweep", at(CURL_SLIDE)), hand.holding("sweep", at(CURL_SLIDE))];
  const begins = [hand.holding("sweep", at(CURL_TRAVEL, 1)), hand.holding("sweep", at(CURL_TRAVEL, 2)), hand.pointer("move", 197, 500, 40, "sweep", at(CURL_TRAVEL, 3))];
  const ends = hand.pointer("up", 197, 500, 400, "sweep", at(CURL_TRAVEL, 20, 100));
  check(early.every((p) => p === null) && begins[0]?.k === CURL_INPUT_TAP && begins[0].p[0] === 1 && !begins[1] && !begins[2] && ends?.k === CURL_INPUT_TAP && ends.p[0] === 0, "a finger held still on the ice before the stone gets there sweeps it, once, till it is lifted");
}
check.report();
