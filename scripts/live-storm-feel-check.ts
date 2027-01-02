/**
 * live-storm-feel-check (docs/live/games/storm.md): what a player of The Storm live sees and hears, measured on whole matches between
 * two scripted players through the real server and phone code on a simulated network, at 60 frames a second. No browser: the
 * screen's own parts (view.ts, action.ts, hud.ts) are driven as StormLive.tsx drives them.
 *
 *  1. This player's spark, hits and gold are drawn on the frame their phone plays them; nothing of theirs is taken back on a good line.
 *  2. How far behind the rival is drawn, printed for each line; their spark never jumps, but for the shared return.
 *  3. One sound for each sent, taken off, marked, struck; the walls are lit for three seconds before anything is marked.
 *  4. The words: coming, whose lightning, hit, the last hit, out and back, a quiet rival, this player's own drop.
 *  5. The result, the chart, the replay and the TV's line, from the stored record alone, and the same from either end.
 *
 *   bun scripts/live-storm-feel-check.ts
 */
import { STORM_RUN_TICKS } from "../src/lib/arcade/storm";
import type { LiveFieldExtra } from "../src/lib/live/field/round";
import { FieldWatch } from "../src/lib/live/field/watch";
import { StormLiveAction, type ArenaFrame } from "../src/lib/live/games/storm/action";
import { seatIn, stormLiveGame as game, stormLiveSwap, type StormLiveState } from "../src/lib/live/games/storm/game";
import { StormLiveHud, type Hud } from "../src/lib/live/games/storm/hud";
import { keyMoments, momentWords, sentBy, stormMatchOf, stormWhy } from "../src/lib/live/games/storm/match";
import { stormTvLine } from "../src/lib/live/games/storm/tv";
import { HURRY, StormLiveCamera, type StormLiveView } from "../src/lib/live/games/storm/view";
import { ATTACK, waitingIn } from "../src/lib/live/games/kit/attack";
import type { MatchLineState } from "../src/lib/live/match/line";
import { checker, same } from "./live-field-prove";
import { playSim, type SimMatch } from "./live-field-sim";
import { StormBot, type StormSkill } from "./live-storm-bot";

const check = checker("live-storm-feel-check");

/** A bot whose phone is also drawn by the screen's own parts. */
class Watched extends StormBot {
  readonly eyes = new StormLiveCamera(this.phone);
  readonly words = new StormLiveHud(this.phone, "Marlowe");
  readonly cues = { sent: 0, off: 0, coming: 0, marked: 0, strikes: 0, hitThem: 0 };
  readonly action = new StormLiveAction({
    run: () => undefined,
    sent: (n) => void (this.cues.sent += n),
    off: (n) => void (this.cues.off += n),
    coming: () => void this.cues.coming++,
    marked: () => void this.cues.marked++,
    strikes: () => void this.cues.strikes++,
    hitThem: () => void this.cues.hitThem++,
  });
  state: MatchLineState = "connecting";
  huds: Hud[] = [];
  behind: number[] = [];
  drawnAt = 0;
  /** This player's own spark's worst error, px; the rival's longest step, px a tick's worth of time. */
  slip = 0;
  glide = 0;
  watched = 0;
  private seen: { v: StormLiveView; now: number } | null = null;

  override frame(now: number, dt: number): void {
    super.frame(now, dt);
    this.drawnAt = now;
    const { phone } = this;
    this.state = phone.phase === "done" ? "settled" : phone.phase === "joining" ? "connecting" : phone.phase === "playing" && now - phone.heardAt > 2_500 ? "lost" : "live";
    const v = this.eyes.view(now);
    const hud = this.words.read(this.state, v, now);
    this.huds.push(hud);
    if (!v) return;
    const arena: ArenaFrame = this.action.frame(v, now, { running: hud.mode === "play" });
    if (!arena.own) this.watched++;
    if (phone.phase !== "playing") return void (this.seen = null);
    this.behind.push(v.behindMs);
    const real = phone.frames(now).at(-1)!.seats[phone.seat as 0 | 1];
    if (arena.own) this.slip = Math.max(this.slip, Math.hypot(arena.run.px - real.run.px, arena.run.py - real.run.py) / 256);
    const { seen } = this;
    this.seen = { v, now };
    if (!seen || !seatIn(v.theirs) || !seatIn(seen.v.theirs) || v.theirTick % 1800 < 3) return;
    const far = Math.hypot(v.theirs.run.px - seen.v.theirs.run.px, v.theirs.run.py - seen.v.theirs.run.py) / 256;
    this.glide = Math.max(this.glide, far / Math.max(1, ((now - seen.now) * 60) / 1000));
  }
}

async function play(seed: number, ms: number, over: Partial<SimMatch<StormLiveState>> = {}, skills: [StormSkill, StormSkill] = ["near", "near"]) {
  const bots = [new Watched(seed, skills[0]), new Watched(seed + 1000, skills[1])] as const;
  const r = await playSim({ game, bots, seed, links: [{ ms: ms / 2, jitter: 6 }, { ms: ms / 2, jitter: 6 }], ...over });
  for (const b of bots) b.frame(b.drawnAt + 17, 17);
  return { bots, r };
}
const median = (a: number[]): number => [...a].sort((x, y) => x - y)[a.length >> 1] ?? 0;
const said = (b: Watched) => new Set(b.huds.flatMap((h) => (h.word ? [h.word.text] : [])));

/* 1 to 3. */
const LINES: [string, number, object][] = [["a good line, 20 ms there and back", 20, {}], ["40 ms", 40, {}], ["80 ms", 80, {}], ["150 ms", 150, {}], ["60 ms with stalls", 60, { links: [{ ms: 30, jitter: 20, stallEvery: 60, stallMs: 260 }, { ms: 30, jitter: 20, stallEvery: 60, stallMs: 260 }] }]];
for (const [name, ms, over] of LINES) {
  const played = [await play(1000, ms, over), await play(1111, ms, over)];
  const bots = played.flatMap((p) => [...p.bots]);
  const worst = (f: (b: Watched) => number) => Math.max(...bots.map(f));
  check(worst((b) => b.slip) === 0, `${name}: this player's spark is drawn where their phone has it, on that frame`);
  check(worst((b) => b.corrected) === 0, `${name}: nothing in their own arena is ever taken back`);
  let even = true;
  for (const { bots: pair, r } of played) {
    const last = r.phones[0].settled!;
    pair.forEach((b, i) => {
      const [me, them] = [last.seats[i as 0 | 1], last.seats[i ? 0 : 1]];
      const { cues } = b;
      // On a stalling line a phone can hear late that the other had just gone out, and that what it told as sent had nobody to go to.
      const late = cues.sent - me.lane.sent;
      even &&= (late === 0 || (name.includes("stalls") && late > 0 && late <= 2 * (them.run.hits >> 1))) && cues.off === me.lane.answered && Math.abs(cues.hitThem - them.struck) <= 1 && cues.strikes <= cues.marked && cues.marked >= Math.min(1, me.lane.landed);
    });
  }
  check(even, `${name}: each strike sent and taken off is told once, on both phones`);
  const behind = bots.flatMap((b) => b.behind.slice(60));
  check.note(`${name}: rival drawn ${Math.round(median(behind))} ms behind in the middle, ${Math.round(Math.max(...behind))} at most; their spark's longest step ${worst((b) => b.glide).toFixed(1)} px a tick (its own speed is 13)`);
  check(median(behind) < 420, `${name}: the rival is drawn ${(median(behind) / 1000).toFixed(2)} s behind`);
  check(worst((b) => b.glide) <= HURRY + 0.1, `${name}: the rival's spark never jumps (${worst((b) => b.glide).toFixed(1)} px a tick at most)`);
}

/* 4. The words, over matches where everything happens. */
{
  const all = new Set<string>();
  let [lit, flashes, watching] = [0, 0, 0];
  for (const [seed, skills] of [[9, ["near", "good"]], [30, ["good", "near"]], [51, ["great", "great"]], [72, ["average", "near"]]] as [number, [StormSkill, StormSkill]][]) {
    const { bots } = await play(seed, 40, {}, skills);
    for (const b of bots) {
      for (const t of said(b)) all.add(t);
      lit += b.huds.filter((h) => h.mode === "play" && h.sides[1].out !== null).length;
      flashes += b.huds.filter((h) => h.flash).length;
      watching += b.huds.filter((h) => h.watching).length ? 1 : 0;
      check((b.watched > 0) === b.huds.some((h) => h.watching), `${seed}: whoever is told they are watching is shown the other's arena`);
    }
    const count = (w: Watched) => [...new Set(w.huds.filter((h) => h.mode === "count").map((h) => h.count))];
    check(same(count(bots[0]), [3, 2, 1]) && same(count(bots[1]), [3, 2, 1]), `${seed}: both phones count 3, 2, 1`);
    const ends = bots.map((b) => b.huds.at(-1)!);
    check(ends.every((h) => h.mode === "over") && same([...ends[0]!.points].reverse(), ends[1]!.points), `${seed}: over, and the two headers say the same points`);
  }
  for (const [text, what] of [[/^\d strikes? in \d$/, "what is coming"], [/^Marlowe’s lightning$/, "whose lightning it is"], [/^You’re out of this storm$/, "being out"], [/^You’re back in$/, "being back"], [/^Marlowe’s out of this storm$/, "the rival out"], [/^Marlowe’s back in$/, "the rival back"]] as const)
    check([...all].some((t) => text.test(t)), `the words say ${what}`);
  check(lit > 0 && watching > 0 && flashes >= 0, `the header says a rival is out, and one who is out for good watches (${watching})`);
}
{
  // The words of a sent strike that hits, on the states themselves.
  const { r } = await play(1000, 40);
  const s = r.phones[0].settled!;
  const phone = r.phones[0];
  const fresh = (hit: 0 | 1 | 2, mine: boolean) => {
    const words = new StormLiveHud(Object.assign(Object.create(phone) as typeof phone, { phase: "playing", seat: 0 }), "Marlowe");
    const seat = s.seats[0];
    const v = { xs: [100], at: 4000, go: 4054, end: 4069, hit: 0 as const };
    const base = { mine: { ...seat, run: { ...seat.run, ended: 0 as const, out: 0 }, volley: v }, theirs: { ...seat, run: { ...seat.run, ended: 0 as const, out: 0 }, volley: v }, tick: 4060, theirTick: 4060, points: [0, 0] as const, seconds: 20, count: 0, behindMs: 0 };
    words.read("live", base, 1000);
    const struck = { ...base, [mine ? "mine" : "theirs"]: { ...base.mine, volley: { ...v, hit } } };
    words.read("live", struck, 1017);
    return words.read("live", struck, 1034);
  };
  check(fresh(1, true).word?.text === "Marlowe’s lightning hit you" && fresh(1, true).flash === "them", "hit by a sent strike: said, and it lights the rival's side");
  check(fresh(2, true).word?.text === "Your last hit is safe" && fresh(2, true).flash === null, "on the last hit: said to be safe");
  check(fresh(1, false).word?.text === "You hit Marlowe" && fresh(1, false).flash === "me", "the rival hit: said, and it lights this player's side");
}
{
  const { bots } = await play(5, 40, { events: [{ at: 20_000, seat: 1, forMs: 6_000 }] });
  const [a, b] = bots;
  const quiet = [...new Set(a.huds.flatMap((h) => (h.quiet === null ? [] : [h.quiet])))];
  check(quiet.length > 2 && quiet.every((n, i) => i === 0 || n < quiet[i - 1]!) && said(a).has("Marlowe’s gone quiet") && said(a).has("Marlowe’s back"), `a rival who goes quiet is said, counted down and said to be back (${quiet.join(", ")})`);
  const lost = [...new Set(b.huds.flatMap((h) => (h.mode === "lost" ? [h.lostLeft] : [])))];
  check(lost.length > 1 && lost.every((n, i) => i === 0 || n < lost[i - 1]!) && said(b).has("You’re back"), `the one who dropped is told what is left (${lost.join(", ")}), and that they are back`);
}

/* 5. From the stored record alone. */
for (const [seed, skills] of [[1000, ["near", "near"]], [30, ["good", "near"]], [72, ["average", "near"]]] as [number, [StormSkill, StormSkill]][]) {
  const { r } = await play(seed, 40, {}, skills);
  const { record, result } = r.row.done!;
  const extra = (seat: 0 | 1) => ({ ...result!, seat, setup: r.phones[0].setup }) as unknown as LiveFieldExtra;
  const [one, two] = [stormMatchOf(seed, extra(0), record!), stormMatchOf(seed, extra(1), record!)];
  check(one.states.length === result!.endTick + 1 && same(one.final, result!.points) && same([...one.final].reverse(), two.final) && same([...one.scores].reverse(), two.scores), `${seed}: the replay has every tick, and the two ends agree`);
  check(same(one.states[2000], stormLiveSwap(two.states[2000]!)) && one.marks.length === two.marks.length, `${seed}: each sees their own arena first`);
  check(sentBy(one.marks, true) === one.states.at(-1)!.seats[0].lane.sent && one.marks.filter((m) => m.mine && m.kind === "struck").length === one.states.at(-1)!.seats[0].struck, `${seed}: the chart has every strike sent and every hit`);
  const why = [stormWhy(one, "Marlowe"), stormWhy(two, "Marlowe")];
  check(why[0]!.length > 8 && why[0] === why[1] && !/undefined|NaN/.test(why.join()), `${seed}: one line says how it was won (${why[0]})`);
  const moments = keyMoments(one);
  check(moments.length > 2 && moments.every((m, i) => !i || m.tick - moments[i - 1]!.tick >= 30 || m.kind !== moments[i - 1]!.kind), `${seed}: the replay's buttons go to ${moments.length} moments`);
  check(moments.every((m) => momentWords(one, m.tick, "Marlowe").length > 4) && momentWords(one, 0, "Marlowe") === "The first storm", `${seed}: and each is said`);
  // The walls: whatever lands has been on them for its three seconds.
  let early = 0;
  const since: [number, number] = [-1, -1];
  for (const s of one.states)
    s.seats.forEach((p, i) => {
      if (p.volley?.at === s.tick && s.tick - since[i as 0 | 1] < ATTACK.warn) early++;
      if (!waitingIn(p.lane)) since[i as 0 | 1] = -1;
      else if (since[i as 0 | 1] < 0) since[i as 0 | 1] = s.tick;
    });
  check(early === 0, `${seed}: nothing is marked that was not on the walls for three seconds`);
  const lines = new Set(one.states.filter((_, t) => t % 30 === 0).map((s) => stormTvLine(s, [80, 70], one.marks.filter((m) => m.tick <= s.tick && s.tick - m.tick < 300), ["Ana", "Marlowe"])));
  check(lines.size > 4 && [...lines].every((l) => l.length <= 52 && !/undefined|you/i.test(l)), `${seed}: the TV's line says what goes on, and never "you" (${lines.size} lines, the longest ${Math.max(...[...lines].map((l) => l.length))} letters)`);
}
{
  const { r } = await play(1000, 40, { watchAt: 1_000 });
  const look = new FieldWatch(r.watcher!).look(1_800_000_000_000 + STORM_RUN_TICKS * 20);
  const { done } = r.watcher!;
  check(look !== null && look.over && done?.record === r.row.done!.record && r.watcher!.desyncs === 0, `the TV, which only watches, is told the same match (it had seen to tick ${look?.a.tick} of ${r.row.done!.result!.endTick})`);
}
check.report();
