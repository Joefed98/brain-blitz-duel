import { chooseFor, UP, type UpState } from "@/lib/live/games/party/goingUp";
import { WATCH, type PadOf } from "../pad";

const floors = (n: number): string => `${n} ${n === 1 ? "floor" : "floors"}`;
export const pad: PadOf<UpState> = (s, seat) => {
  const p = s.seats[seat];
  if (!p) return WATCH;
  const status = p.floor ? `Floor ${p.floor} of ${UP.floors}` : "Ground floor";
  const felt = { score: p.floor, knock: p.floor };
  const choose = (open: boolean, send: boolean, left: number) => ({ of: UP.lifts, now: p.lift, open, send, left });
  if (s.part === 1) return { status, head: "Pick a lift", choose: choose(true, false, 1 - s.at / chooseFor(s.go)), ...felt };
  if (s.part === 2) return { status, head: "Doors shutting", sub: "Look at the TV", choose: choose(false, true, 0), ...felt };
  if (s.part === 0) return { status, head: "Find yourself", sub: "The emptiest lift climbs highest", choose: choose(true, false, 1), ...felt };
  if (s.part === 4) return { status, head: p.floor >= UP.floors ? "You’re at the top!" : "Good game", sub: "Look at the TV", rest: true, ...felt };
  const there = s.at >= UP.arriveAt;
  return { status, head: !there ? "Going up?" : p.climb ? `Up ${floors(p.climb)}` : "Too full!", sub: there && !p.climb ? "You’re going nowhere" : "Look at the TV", choose: choose(false, false, 0), rest: true, ...felt };
};
