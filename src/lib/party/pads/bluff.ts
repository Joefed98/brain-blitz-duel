import { BLUFF, canBid, counts, diceOut, fewest, holds, maySide, SAID_AT, turnOfTable, type Bid, type BluffState } from "@/lib/live/games/party/bluff";
import { bidWords, capital } from "../diceWords";
import { WATCH, type PadOf, type PadRead } from "../pad";

const chips = (n: number): string => `${n} ${n === 1 ? "chip" : "chips"}`;
/** What the stepper begins at: the least that beats the table, or, to open, as many as they hold of their own best face. */
export function startBid(last: Bid | null, own: readonly number[], dice: number): Bid {
  const has = (face: number): number => own.filter((die) => counts(die, face)).length;
  const faces = [2, 3, 4, 5, 6];
  if (!last) {
    const best = faces.reduce((a, f) => (has(f) > has(a) ? f : a), 2);
    return [Math.max(1, has(best)), best];
  }
  const same: Bid = [last[0] + 1, last[1]];
  const up = faces.find((f) => canBid(last, [fewest(last, f), f], dice));
  return canBid(last, same, dice) || !up ? same : [fewest(last, up), up];
}
export const pad: PadOf<BluffState> = (s, seat, more) => {
  const p = s.seats[seat];
  if (!p) return WATCH;
  const held = more?.own.find(([hand]) => hand === s.hand)?.[1].map((v) => v + 1);
  const dice = s.part === 4 ? s.shown[seat] : held;
  const name = more?.name ?? (() => "They");
  const base = { score: p.chips, hit: -p.chips, status: chips(p.chips), knock: p.chips + (s.part === 2 && s.spot === seat ? 1_000 * (s.hand + 1) : 0), ...(dice?.length && s.part && s.part < 5 ? { dice, face: s.part >= 3 ? s.bid![1] : 0 } : {}) };
  const table = s.bid ? `The table says ${bidWords(s.bid)}` : "Nobody has said anything yet";
  const say = (head: string, sub: string, extra: Partial<PadRead> = {}): PadRead => ({ ...base, head, sub, ...extra });
  if (s.part === 0) return say("You get dice", "Only this phone shows them");
  if (s.part === 1) return say("Your dice", s.double ? "Double chips from now on" : "A bolt counts as any number");
  if (s.part === 2) {
    if (s.spot !== seat) return say(`${name(s.spot)}’s turn`, table);
    const all = diceOut(s);
    const start = startBid(s.bid, dice ?? [], all);
    const age = s.tick - s.since;
    return say(s.last && s.bid ? "You must call it" : s.bid ? "Raise, or lie?" : "Your bid", s.bid ? table : `${all} dice on the table`, {
      bid: { key: s.hand * 1_000 + (s.bid ? s.bid[0] * 10 + s.bid[1] : 0), last: s.bid, start, dice: all, open: !s.bid || age >= BLUFF.soonest, raise: !(s.last && s.bid) && canBid(s.bid, start, all) },
      left: Math.ceil((1 - age / turnOfTable(s)) * 24) / 24,
    });
  }
  const ask = s.bid ? `${capital(bidWords(s.bid))} on this table?` : "";
  if (s.part === 3) {
    const head = s.caller === seat ? "You called it" : `${name(s.caller)} called it`;
    if (maySide(s, seat)) return say(head, ask, { sides: { now: p.side, key: s.hand }, left: Math.ceil((1 - s.at / BLUFF.pauseTicks) * 24) / 24 });
    return say(head, s.bidder === seat ? "On you! Look at the TV" : "Look at the TV");
  }
  if (s.part === 4) {
    if (s.at < SAID_AT) return say("Count them", "Look at the TV");
    return say(p.won ? `${chips(p.won)} for you!` : holds(s) ? "It was true" : "It was a lie", p.won ? "You were right" : "Look at the TV");
  }
  return say("Good game", "Look at the TV", { rest: true });
};
