import { DECOY, lampsOf, type DecoyState } from "@/lib/live/games/party/decoys";
import { WATCH, type PadOf } from "../pad";

const COUNT = ["No", "One", "Two", "Three", "Four", "Five"];
const SHOWN = 90;
export const pad: PadOf<DecoyState> = (s, seat) => {
  const p = s.seats[seat];
  if (!p) return WATCH;
  const have = lampsOf(p.lamps);
  const left = DECOY.lamps - have;
  const base = { score: have + p.caught, status: "", lives: [have, DECOY.lamps] as const, lit: p.lamps, unseen: true, knock: have + p.caught + s.race * 10, hit: p.out ? 1 : 0 };
  const hands = { stick: "Walk", button: { label: "Expose", danger: true, ready: 1 - p.ready / DECOY.again } };
  // The hands stay where they are: in a moment they are wanted again.
  const waits = { ...hands, button: { ...hands.button, ready: 0 } };
  if (s.part === 2) return { ...base, head: "Good game", sub: "Look at the TV", rest: true };
  if (s.part === 3) return { ...base, head: s.first === seat ? "You lit all five!" : "That’s who you were", sub: "Next race: somebody else, for double", rest: true };
  if (p.out) return p.why === 1 ? { ...base, head: "Found out!", sub: p.out > SHOWN ? "You keep your lamps" : "You’ll be somebody else", ...waits } : { ...base, head: "That was a decoy", sub: p.out > SHOWN ? "One of your lamps is out" : "You’ll be somebody else", ...waits };
  if (s.part === 0) return { ...base, head: "Which one is you?", sub: "Move the stick and watch who turns", ...waits };
  return { ...base, head: "Which one is you?", sub: left === 1 ? "One lamp still to touch" : `${COUNT[left]} lamps still to touch`, ...hands };
};
