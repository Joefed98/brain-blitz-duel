/**
 * live-blockzone-feel-check (docs/live/games/blockzone.md "Trade"): what a player of live Blockzone sees and hears, measured on
 * whole matches between two scripted players through the real server and phone code on a simulated network, at 60 frames a
 * second. No browser: the screen's own parts (tradeView.ts, tradeHud.ts, ../kit/attackWatch.ts) are driven as BlockzoneLive.tsx does.
 *
 *  1. This player's own well is their phone's own, on the frame of every press; the rival's is only ever what really happened.
 *  2. One moment (and so one sound) for each thing sent, coming, cancelled and landed, of the right size, and none twice.
 *  3. What is coming is seen long before it lands, and is on the walls for as long as it is on its way.
 *  4. How far behind the rival is drawn, printed for each line.
 *  5. The words: sent, coming, cancelled, landed, a well nearly full, a quiet rival and one who is back, this player's own drop.
 *  6. The result's line, the replay's moments and the TV's line, from the stored record alone; seen from either end.
 *
 *   bun scripts/live-blockzone-feel-check.ts
 */
import { TICKS_PER_SECOND } from "../src/lib/arcade/engine";
import type { FieldResult } from "../src/lib/live/field/game";
import { blockzoneTradeGame, tradeTurn, type BlockzoneTradeState } from "../src/lib/live/games/blockzone/trade";
import { TradeHud, type TradeHudRead } from "../src/lib/live/games/blockzone/tradeHud";
import { sentBy, tradeMatchOf, tradeMoment, tradeWhy, type TradeMatch } from "../src/lib/live/games/blockzone/tradeMatch";
import { tradeTvLine } from "../src/lib/live/games/blockzone/tradeTv";
import { TradeCamera } from "../src/lib/live/games/blockzone/tradeView";
import { waitingIn } from "../src/lib/live/games/kit/attack";
import { AttackWatch } from "../src/lib/live/games/kit/attackWatch";
import type { MatchLineState } from "../src/lib/live/match/line";
import { BOT_SHARP, BOT_STEADY } from "./live-blockzone-bot";
import { TradeBot } from "./live-blockzone-trade-bot";
import { checker, same } from "./live-field-prove";
import { playSim, type SimMatch } from "./live-field-sim";

const check = checker("live-blockzone-feel-check");
type Kind = "send" | "coming" | "cancel" | "land";

/** A bot whose phone is also drawn by the screen's own parts. */
class Watched extends TradeBot {
  readonly eyes = new TradeCamera(this.phone);
  readonly words = new TradeHud(this.phone, "Marlowe");
  readonly cues: Record<Kind, number[]> = { send: [], coming: [], cancel: [], land: [] };
  readonly watch = new AttackWatch({ send: (n) => this.cue("send", n), coming: (n) => this.cue("coming", n), cancel: (n) => this.cue("cancel", n), land: (n) => this.cue("land", n) });
  huds: TradeHudRead[] = [];
  behind: number[] = [];
  /** Frames on which the well drawn was not the phone's own; the rival's moments drawn, by their tick. */
  slips = 0;
  theirs = new Map<number, string>();
  /** Sends this phone took back: the rival's own hit had set off first, so the clear was an answer after all. */
  tookBack = 0;
  /** From a hit's first frame to its landing, ms. */
  warned: number[] = [];
  private since: number[] = [];
  at = 0;
  private sent = 0;
  cue(k: Kind, n: number): void {
    this.cues[k].push(n);
    if (k === "coming") this.since.push(this.at);
    if (k === "land") this.warned.push(this.at - this.since[0]!);
    if ((k === "land" || k === "cancel") && !waitingIn(this.lane)) this.since = [];
  }
  private lane: { waiting: readonly { n: number; at: number; from: number }[] } = { waiting: [] };

  override frame(now: number): void {
    super.frame(now);
    this.look(now);
  }
  look(now: number): void {
    const { phone } = this;
    this.at = now;
    const state: MatchLineState = phone.phase === "done" ? "settled" : phone.phase === "joining" ? "connecting" : phone.phase === "playing" && now - phone.heardAt > 2_500 ? "lost" : "live";
    const v = this.eyes.view(now);
    if (v) {
      if (v.mine.lane.sent < this.sent) this.tookBack++;
      this.sent = v.mine.lane.sent;
      this.lane = v.mine.lane;
    }
    const moments = v ? this.watch.frame(v.mine.lane, now) : [];
    this.huds.push(this.words.read(state, v, moments, now));
    if (!v || phone.phase !== "playing" || state !== "live") return;
    this.behind.push(v.behindMs);
    const raw = phone.at(phone.time(now), now)!;
    const own = raw.seats[phone.seat as 0 | 1];
    if (own.well !== v.mine.well) this.slips++;
    this.theirs.set(v.theirs.well.tick, picture(v.theirs));
  }
}
const picture = (p: BlockzoneTradeState["seats"][0]): string => JSON.stringify([p.well.board.join(""), p.well.piece, p.well.held, p.lane.sent, p.lane.landed]);

async function play(seed: number, ms: number, over: Partial<SimMatch<BlockzoneTradeState>> = {}, skills = [BOT_SHARP, BOT_SHARP]) {
  const bots = [new Watched(seed, skills[0]!), new Watched(seed + 1000, skills[1]!)] as const;
  const r = await playSim({ game: blockzoneTradeGame, bots, seed, links: [{ ms: ms / 2, jitter: 6 }, { ms: ms / 2, jitter: 6 }], ...over });
  // The frame after the last message.
  for (const b of bots) b.look(b.at + 17);
  return { bots, r, seed };
}
type Played = Awaited<ReturnType<typeof play>>;
const storedOf = ({ r, seed }: Played, seat: 0 | 1): TradeMatch => {
  const { record, result } = r.phones[seat].done!;
  return tradeMatchOf(seed, { ...result!, id: "blockzonelive", rev: 2, rules: 1, setup: r.phones[seat].setup, seat, slots: [1, 2] } as never, record!);
};
/** What the stored match did to its first player, each thing on its own. */
function real(m: TradeMatch): Record<Kind, number[]> {
  const out: Record<Kind, number[]> = { send: [], coming: [], cancel: [], land: [] };
  m.states.forEach((s, i) => {
    if (!i) return;
    const [a, b] = [m.states[i - 1]!.seats[0].lane, s.seats[0].lane];
    if (b.sent > a.sent) out.send.push(b.sent - a.sent);
    if (b.answered > a.answered) out.cancel.push(b.answered - a.answered);
    if (b.landed > a.landed) out.land.push(b.landed - a.landed);
    const last = a.waiting.at(-1)?.at ?? 0;
    const fresh = b.waiting.filter((h) => h.at > last && h.at === s.tick + 180).reduce((n, h) => n + h.n, 0);
    if (fresh) out.coming.push(fresh);
  });
  return out;
}
const median = (a: number[]): number => [...a].sort((x, y) => x - y)[a.length >> 1] ?? 0;
const sum = (a: number[]): number => a.reduce((x, y) => x + y, 0);

/* 1 to 4. Whole matches on four lines, and one that stalls. */
const stalls = { ms: 30, jitter: 20, stallEvery: 60, stallMs: 260 };
const lines: [string, number, object][] = [["a good line, 20 ms there and back", 20, {}], ["40 ms", 40, {}], ["80 ms", 80, {}], ["150 ms", 150, {}], ["60 ms with stalls", 60, { links: [stalls, stalls] }]];
let first: Played | null = null;
for (const [name, ms, over] of lines) {
  const played = await Promise.all([3, 11].map((seed) => play(seed, ms, over)));
  first ??= played[0]!;
  const bots = played.flatMap((p) => [...p.bots]);
  check(bots.every((b) => b.slips === 0 && b.corrected === 0), `${name}: a player's own well is drawn as their phone has it, on that frame, and never goes back`);
  let [wrong, drawn, back] = [0, 0, 0];
  const told: string[] = [];
  const totals: Record<Kind, number> = { send: 0, coming: 0, cancel: 0, land: 0 };
  for (const p of played)
    for (const seat of [0, 1] as const) {
      const m = storedOf(p, seat);
      const b = p.bots[seat];
      const theirs = new Map(m.states.map((s) => [s.seats[1].well.tick, picture(s.seats[1])]));
      for (const [tick, seen] of b.theirs) {
        drawn++;
        if (theirs.get(tick) !== seen) wrong++;
      }
      const want = real(m);
      back += b.tookBack;
      for (const k of ["send", "coming", "cancel", "land"] as const) {
        const [seen, was] = [b.cues[k], want[k]];
        totals[k] += was.length;
        // What lands is exact. A send may have been taken back, or made after the rival was out; a hit may be known only once some of it is answered, or the match is over.
        const fine = k === "land" ? same(seen, was) : k === "send" ? seen.length >= was.length && seen.length <= was.length + b.tookBack + 1 : Math.abs(seen.length - was.length) <= b.tookBack + 1;
        if (!fine) told.push(`${k} ${seen.join(",")} for ${was.join(",")}, ${b.tookBack} taken back`);
      }
    }
  check(wrong === 0 && drawn > 4_000, `${name}: every one of ${drawn} moments of the rival's well is the match as it was stored (${wrong} were not)`);
  check(told.length === 0 && back <= totals.send / 8 && totals.coming > 8 && totals.cancel > 4 && totals.land > 4, `${name}: one moment for each thing sent (${totals.send}), coming (${totals.coming}), cancelled (${totals.cancel}) and landed (${totals.land}), ${back} sends of them taken back as answers (${told.slice(0, 2).join("; ") || "all right"})`);
  const warned = bots.flatMap((b) => b.warned);
  check(Math.min(...warned) >= 2_000, `${name}: a hit is on the walls for ${(Math.min(...warned) / 1000).toFixed(2)} s at least before it lands (${(median(warned) / 1000).toFixed(2)} in the middle)`);
  const behind = bots.flatMap((b) => b.behind.slice(60));
  check.note(`${name}: rival drawn ${Math.round(median(behind))} ms behind in the middle, ${Math.round(Math.max(...behind))} at most; a hit is on the walls ${(Math.min(...warned) / 1000).toFixed(2)} s at least`);
  check(median(behind) < 500, `${name}: the rival's well is drawn ${Math.round(median(behind))} ms behind in the middle, ${Math.round(Math.max(...behind))} at most`);
}

/* 5. The words. */
const said = (b: Watched): Set<string> => new Set(b.huds.flatMap((h) => (h.word ? [h.word.text] : [])));
const has = (b: Watched, re: RegExp): boolean => [...said(b)].some((t) => re.test(t));
{
  const [a, b] = first!.bots;
  check([a, b].every((w) => has(w, /^\d+ rows?$/) && has(w, /^Marlowe sent \d$/) && has(w, /^\d+ rows? in [123]$/) && has(w, /^\d cancelled$/) && has(w, /^\d landed$/) && has(w, /^Streak$/)), `a match says what was sent, what is coming and when, what was cancelled, what landed, and a streak (${[...said(a)].slice(0, 9).join(" | ")})`);
  const count = (w: Watched) => [...new Set(w.huds.filter((h) => h.mode === "count").map((h) => h.count))];
  check(same(count(a), [3, 2, 1]) && same(count(b), [3, 2, 1]), "both phones count 3, 2, 1 on the server's clock");
  check(a.huds.some((h) => h.flash === "me") && a.huds.some((h) => h.flash === "them"), "the header lights on this player's side as they send, and on the rival's as what they sent lands");
  const last = [a.huds.at(-1)!, b.huds.at(-1)!];
  check(last.every((h) => h.mode === "over" && h.word === null) && same([...last[0]!.points].reverse(), last[1]!.points), `over: no more words, and both headers have the same points (${last[0]!.points.join(" and ")})`);
  check(a.huds.filter((h) => h.mode === "play").every((h) => h.seconds >= 0 && h.seconds <= 90), "the clock runs from 90 to 0");
}
{
  const { bots: [a, b] } = await play(5, 40, { events: [{ at: 20_000, seat: 1, forMs: 6_000 }] }, [BOT_STEADY, BOT_STEADY]);
  const quiet = [...new Set(a.huds.flatMap((h) => (h.quiet === null ? [] : [h.quiet])))];
  check(quiet[0] === 8 && quiet.every((n, i) => !i || n < quiet[i - 1]!) && quiet.at(-1)! >= 3, `a rival who goes quiet: said after two seconds, then counted down (${quiet.join(", ")})`);
  check(a.huds.some((h) => h.word?.text === "Quiet" && h.word.small === "Play on") && a.huds.some((h) => h.word?.text === "Marlowe" && h.word.small === "is back"), "and said again when they are back");
  check(b.huds.some((h) => h.mode === "lost"), "the one who dropped is told so");
}

const order = (m: TradeMatch, turned: boolean) => m.events.map((e) => [e.tick, e.mine !== turned, e.sent, e.off]).sort((x, y) => Number(x[0]) - Number(y[0]) || Number(x[1]) - Number(y[1]));
/* 6. The stored match, from either end; the result's line, the replay's words and the TV's. */
{
  const [a, b] = [storedOf(first!, 0), storedOf(first!, 1)];
  const last = first!.r.phones[0].done!.result as FieldResult;
  check(same(a.states.map((s) => s.tick), b.states.map((s) => s.tick)) && a.states.every((s, i) => i % 60 || JSON.stringify(s) === JSON.stringify(tradeTurn(b.states[i]!))), "the two players' replays are one match, turned round");
  check(same(a.final, last.points) && same([...b.final], [...last.points].reverse()) && a.won === (last.winner === null ? null : last.winner === 0), "with the stored points and winner");
  check(same(order(a, false), order(b, true)) && sentBy(a, true) === a.states.at(-1)!.seats[0].lane.sent && sentBy(a, false) === a.states.at(-1)!.seats[1].lane.sent, `every row sent is on the chart (${sentBy(a, true)} and ${sentBy(a, false)})`);
  const out = a.events.find((e) => e.mine && e.sent > 1)!;
  const off = a.events.find((e) => e.mine && !e.sent)!;
  check(tradeMoment(a, out.tick + 5, "Marlowe") === `${out.sent} rows sent to Marlowe` && tradeMoment(b, out.tick + 5, "Priya") === `Priya sent ${out.sent} rows` && tradeMoment(a, off.tick + 5, "Marlowe") === `You cancelled ${off.off}`, "the replay says each attack as it comes, from either end");
  const cases: [Parameters<typeof tradeWhy>[0], string][] = [
    [{ final: [200, 194], won: true, left: null, full: "them", end: 4_500 }, "Marlowe’s well filled up with 15 seconds left."],
    [{ final: [150, 194], won: false, left: null, full: "me", end: 5_341 }, "Your well filled up with a second left."],
    [{ final: [150, 194], won: false, left: null, full: "me", end: 5_500 }, "Your well filled up in extra time."],
    [{ final: [200, 200], won: true, left: null, full: null, end: 5_400 }, "Level on points, but your stack was lower."],
    [{ final: [200, 200], won: false, left: null, full: null, end: 5_400 }, "Level on points, but Marlowe’s stack was lower."],
    [{ final: [180, 180], won: null, left: null, full: null, end: 5_400 }, "Level on points, and both stacks as high."],
    [{ final: [181, 180], won: true, left: null, full: null, end: 5_400 }, "Ahead on points when the time ran out."],
    [{ final: [200, 200], won: true, left: null, full: null, end: 5_700 }, "Level after 90 seconds, so the next row won it."],
    [{ final: [20, 30], won: true, left: "them", full: null, end: 900 }, "Marlowe was gone for ten seconds, so the game is yours."],
  ];
  for (const [m, want] of cases) check(tradeWhy(m, "Marlowe") === want, `"${want}"${tradeWhy(m, "Marlowe") === want ? "" : ` (said "${tradeWhy(m, "Marlowe")}")`}`);

  const names = ["Priya", "Sam"] as const;
  const eyes = [new AttackWatch(), new AttackWatch()] as const;
  const tv = new Set(a.states.map((s, i) => tradeTvLine(s, [eyes[0].frame(s.seats[0].lane, (i * 1000) / TICKS_PER_SECOND), eyes[1].frame(s.seats[1].lane, (i * 1000) / TICKS_PER_SECOND)], (i * 1000) / TICKS_PER_SECOND, names, { over: i === a.states.length - 1, winner: last.winner })));
  check([/^(One|Two|Four|Five|Six) rows? on (its|their) way to (Priya|Sam)$/, /^(Priya|Sam) cancelled [a-z]+$/, /rows? landed on (Priya|Sam)$/, /leads by \d+|Level at \d+/].every((re) => [...tv].some((t) => re.test(t))) && ![...tv].some((t) => /\byou/i.test(t)), `the TV's line says each too, and never "you" (${[...tv].slice(0, 6).join(" | ")})`);
  check([...tv].at(-1) === (last.winner === null ? "Level at the end" : `${names[last.winner]} wins ${Math.max(...last.points)}–${Math.min(...last.points)}`), "and who won");
}
check.report();
process.exit(0);
