/**
 * Scripted players for the party games and the quickest way to play one: the sim alone, no network (docs/live/party-games.md).
 * A tool, not a check. A bot sees the field a little late and a little wrong, as a person does; `skill` 0 to 1 says how little.
 */
import { CROWD_SEATS, type CrowdSetup } from "../../src/lib/live/crowd/game";
import { PAD_AGAIN_MS, type PartySim, type PartyState } from "../../src/lib/live/games/party/kit";
import { SecretDraw } from "../../src/lib/live/match/draw";
import { SIM_ROOM, SIM_SECRET, simRandom } from "../live-field-sim";

export interface PadNow { x: number; y: number; held: boolean; pick?: number }
export interface Mind {
  skill: number;
  /** A whole number below `n`, from the bot's own chance. */
  roll(n: number): number;
  /** Whatever the bot wants to remember. */
  note: Record<string, number>;
  /** The tick of the field it is looking at. */
  tick: number;
  /** The TV's picture, in a game that keeps some of it from the phones; null when there is no TV to look at. */
  tv: PartyState | null;
  /** What only its own phone is told (a game with secrets): this hand's numbers. */
  own: readonly number[];
}
/** What a bot would do with the field as it sees it. Asked about ten times a second. */
export type Play<S> = (s: S, seat: number, mind: Mind) => PadNow;

export const SETUP: CrowdSetup = { level: "normal", deal: [], rules: 1 };
export const mindOf = (seed: number, skill: number): Mind => ({ skill, roll: simRandom(seed), note: {}, tick: 0, tv: null, own: [] });
/** A stick pushed toward (x, y), as the phone sends it. */
export function stick(x: number, y: number, push = 1): { x: number; y: number } {
  const long = Math.hypot(x, y);
  return long < 1e-6 ? { x: 0, y: 0 } : { x: Math.round((16 * push * x) / long), y: Math.round((16 * push * y) / long) };
}

export interface Played<S> { state: S; ticks: number; states: S[]; /** What every thumb was doing, tick by tick. */ hands: PadNow[][]; ms: number; worst: number }
/** A whole match, in an instant. `quietFrom`: a seat whose phone says nothing between two ticks. */
export function playSim<S extends PartyState>(game: PartySim<S>, play: Play<S>, { seats, seed, skills, setup = SETUP, keep = false, quiet }: { seats: number; seed: number; skills?: readonly number[]; setup?: CrowdSetup; keep?: boolean; quiet?: readonly [seat: number, from: number, to: number] }): Played<S> {
  let s = game.init(seed, setup);
  const minds = Array.from({ length: seats }, (_, i) => mindOf(seed * 31 + i + 1, skills?.[i] ?? 0.6));
  const pads: PadNow[] = Array.from({ length: seats }, () => ({ x: 0, y: 0, held: false }));
  const said = pads.map(() => "");
  const saidAt = pads.map(() => -999);
  const seen: S[] = [s];
  const states: S[] = keep ? [s] : [];
  const hands: PadNow[][] = keep ? [pads] : [];
  let [ms, worst] = [0, 0];
  // Hidden things are drawn as the live server does, and a bot is told only its own; in a game with a `view` it sees only that.
  const draw = game.secrets ? new SecretDraw(SIM_SECRET, { room: SIM_ROOM, gi: 0, round: 1, game: game.id, rev: game.rev, seed }) : null;
  const ownOf = (view: S, seat: number): number[] => (game.secrets?.held(view) ?? []).flatMap((ask) => (ask.seat === seat ? draw!.draw(ask) : []));
  const each = Math.round((PAD_AGAIN_MS * 60) / 1000);
  while (!game.isOver(s)) {
    const t = s.tick + 1;
    const inputs = Array.from({ length: CROWD_SEATS }, (_, i) => {
      if (i >= seats || t < 2 || (quiet && quiet[0] === i && t >= quiet[1] && t < quiet[2])) return null;
      const m = minds[i]!;
      const late = Math.round(24 - 10 * m.skill);
      if ((t + i * 3) % 6 === 0) {
        const view = seen[Math.max(0, seen.length - late)]!;
        m.tick = view.tick;
        m.own = ownOf(view, i);
        if (game.view) m.tv = game.view(view, -1);
        if (view.seats[i]) pads[i] = play(game.view ? game.view(view, i) : view, i, m);
      }
      const p = pads[i]!;
      const word = `${p.x},${p.y},${p.held},${p.pick ?? 0}`;
      if (word === said[i] && t - saidAt[i]! < each) return null;
      said[i] = word;
      saidAt[i] = t;
      return { t, k: 1, a: p.x, b: p.y, c: p.held ? 1 : 0, d: p.pick ?? 0 };
    });
    const asks = game.secrets?.opens(s) ?? [];
    const from = performance.now();
    s = game.step(s, { inputs, enter: t === 1 ? Array.from({ length: seats }, (_, i) => i) : [], leave: [], ...(draw ? { opened: asks.length ? draw.open(asks) : null } : {}) });
    const took = performance.now() - from;
    ms += took;
    worst = Math.max(worst, took);
    seen.push(s);
    if (seen.length > 40) seen.shift();
    if (keep) states.push(s), hands.push([...pads]);
  }
  return { state: s, ticks: s.tick, states, hands, ms, worst };
}
