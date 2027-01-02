/**
 * The three questions a party game has to answer, as numbers, for rooms of 3, 8 and 16: `bun scripts/party/judge.ts [type…] [--times=40]`.
 * A tool, not a check: the players are scripted, so it says what the rules allow and never whether people laughed.
 *
 *  - shine: how often one very good player among ordinary ones comes first, against luck alone, and where they come on average.
 *  - back: everyone equally good; whoever is last halfway, and last with a quarter left. Where do they finish (0 first, 1 last; 0.5 would be
 *    a fresh start), and how often in the top half?
 *  - laughs: tumbles, blasts and the like a minute, the share of them that somebody did to somebody, and the longest quiet stretch.
 *  - idle: how much of the match a player has nothing to do in, on average, and for whoever had it worst.
 */
import { BALANCE_EVENT } from "../../src/lib/live/games/party/offBalance";
import { placesOf, type PartyEvent, type PartyState } from "../../src/lib/live/games/party/kit";
import { GAMES } from "./games";
import { playSim } from "./play";

type Seat = Record<string, number>;
/** [what is funny in it, who did it or nobody, when a seat has nothing to do]. Event numbers are each game's own `…_EVENT`. */
const READ: Record<string, { laugh: readonly number[]; done: (e: PartyEvent) => boolean; idle: (p: Seat, s: Record<string, number>, seat: number) => boolean }> = {
  offbalance: { laugh: [BALANCE_EVENT.fell, BALANCE_EVENT.hit], done: (e) => e[0] === BALANCE_EVENT.hit && e[5] === 2, idle: () => false },
  ringout: { laugh: [2, 4], done: (e) => e[0] === 2, idle: (p) => p["out"]! > 0 },
  joinstorm: { laugh: [2], done: (e) => e[5] >= 0, idle: () => false },
  jumpstart: { laugh: [2], done: () => false, idle: (p, s) => p["out"]! > 0 && s["at"]! > 50 * 60 },
  lastfloor: { laugh: [3], done: () => false, idle: () => false },
  hotpotato: { laugh: [3], done: () => true, idle: (p) => p["out"]! > 0 },
  brink: { laugh: [2, 3], done: (e) => e[0] === 2, idle: (p, s) => s["part"] === 2 || (s["part"] === 1 && (p["over"] === 1 || p["still"] === 1 || p["dug"] === 1)) },
  goldgrab: { laugh: [3, 8], done: (e) => e[0] === 3, idle: (p, s) => s["part"] !== 1 },
  deadstill: { laugh: [1], done: () => true, idle: (p) => p["back"]! > 0 },
  deflect: { laugh: [2], done: (e) => e[5] >= 0 && e[5] !== e[2], idle: (p, s) => p["out"]! > 0 && s["at"]! > 58 * 60 },
  blastmaze: { laugh: [3], done: (e) => e[5] >= 0 && e[5] !== e[2], idle: () => false },
  spitfire: { laugh: [2], done: () => true, idle: (p, s) => ((s as unknown as { planes: Seat[] }).planes[p["plane"]!]?.["down"] ?? 0) > 0 },
  goingup: { laugh: [4], done: () => true, idle: (_, s) => s["part"] !== 1 },
  bluff: { laugh: [5], done: () => true, idle: () => false },
  decoys: { laugh: [2, 3], done: (e) => e[0] === 2, idle: (p) => p["out"]! > 0 },
};

const mean = (l: readonly number[]): number => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
function judge(type: string, seats: number, times: number): string {
  const { game, play } = GAMES[type]!;
  const read = READ[type]!;
  const [wins, where, half, late, halfTop, lateTop, lateWin, rate, rival, quiet, idle, worst, gaps]: number[][] = Array.from({ length: 13 }, () => []);
  for (let i = 0; i < times; i++) {
    const one = playSim(game, play, { seats, seed: 7_000 + i * 131, skills: Array.from({ length: seats }, (_, k) => (k === i % seats ? 1 : 0.5)) });
    const p = game.standing(one.state).places[i % seats]!;
    wins!.push(p === 1 ? 1 : 0);
    where!.push((p - 1) / (seats - 1));
    const { states, state } = playSim(game, play, { seats, seed: 50_000 + i * 97, skills: Array.from({ length: seats }, () => 0.6), keep: true });
    const end = game.standing(state);
    // Halfway between the first tick that isn't the get-ready and the last before the cheer.
    const run = states.filter((s) => (s as unknown as Seat)["part"] !== 0 || (s as unknown as Seat)["go"]! > 0 || (s as unknown as Seat)["slide"]! > 0 || (s as unknown as Seat)["raid"]! > 0);
    const on = run.slice(0, Math.max(1, run.length - 270));
    const lastAt = (share: number): number[] => {
      // From the parts: a game that hides how it stands says nothing else.
      const then = on[Math.floor(on.length * share)]!;
      const places = placesOf(then.seats.map((p, k) => (p ? game.parts(then, k).reduce((sum, q) => sum + q.points, 0) : 0)), then.seats.map(Boolean));
      const low = Math.max(...places.slice(0, seats));
      return places.slice(0, seats).flatMap((q, k) => (q === low ? [k] : []));
    };
    const ended = (k: number): number => mean(end.places.slice(0, seats).flatMap((q, j) => (j === k ? [] : [q < end.places[k]! ? 1 : q === end.places[k] ? 0.5 : 0])));
    for (const k of lastAt(0.5)) half!.push(ended(k)), halfTop!.push(ended(k) < 0.5 ? 1 : 0);
    for (const k of lastAt(0.75)) late!.push(ended(k)), lateTop!.push(ended(k) < 0.5 ? 1 : 0), lateWin!.push(end.places[k] === 1 ? 1 : 0);
    const first = end.points.slice(0, seats).sort((a, b) => b - a);
    gaps!.push(first[0]! - first.at(-1)!);
    const seen = on.flatMap((s) => (s as PartyState).events.filter((e) => e[1] === s.tick && read.laugh.includes(e[0])));
    rate!.push(seen.length / (on.length / 3_600));
    rival!.push(seen.length ? seen.filter(read.done).length / seen.length : 0);
    const at = [on[0]!.tick, ...seen.map((e) => e[1]), on.at(-1)!.tick];
    quiet!.push(Math.max(...at.slice(1).map((t, k) => t - at[k]!)) / 60);
    const out = Array.from({ length: seats }, (_, k) => mean(on.map((s) => (s.seats[k] && read.idle(s.seats[k] as unknown as Seat, s as unknown as Seat, k) ? 1 : 0))));
    idle!.push(mean(out));
    worst!.push(Math.max(...out));
  }
  const pc = (l: number[] | undefined): string => `${Math.round(100 * mean(l!))}%`.padStart(4);
  const n = (l: number[] | undefined, d = 2): string => mean(l!).toFixed(d).padStart(5);
  return `${type.padEnd(10)} ${String(seats).padStart(2)} | shine ${pc(wins)} (luck ${Math.round(100 / seats)}%) place ${n(where)} | back half ${n(half)} top ${pc(halfTop)}, late ${n(late)} top ${pc(lateTop)} won ${pc(lateWin)} | laughs ${n(rate, 1)}/min, by a rival ${pc(rival)}, quiet ${n(quiet, 1)} s | idle ${pc(idle)} worst ${pc(worst)} | spread ${n(gaps, 0)}`;
}

const args = process.argv.slice(2);
const times = Number(args.find((a) => a.startsWith("--times="))?.slice(8) ?? 40);
const types = args.filter((a) => !a.startsWith("--"));
const one = args.find((a) => a.startsWith("--seats="));
if (one) console.log(judge(types[0]!, Number(one.slice(8)), times));
else {
  // Four at once, the big rooms first: each in its own process.
  const jobs = [16, 8, 3].flatMap((seats) => (types.length ? types : Object.keys(GAMES)).map((type) => ({ type, seats })));
  const lines = new Map<string, string>();
  const order = jobs.map((j) => `${j.type}${j.seats}`);
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let j = jobs.shift(); j; j = jobs.shift()) {
      const run = Bun.spawn(["bun", import.meta.path, j.type, `--seats=${j.seats}`, `--times=${times}`], { stdout: "pipe", stderr: "inherit" });
      lines.set(`${j.type}${j.seats}`, (await new Response(run.stdout).text()).trim());
    }
  }));
  for (const type of new Set(order.map((o) => o.replace(/\d+$/, "")))) for (const seats of [3, 8, 16]) console.log(lines.get(`${type}${seats}`) ?? "");
}
