import { JUMP, type JumpState } from "@/lib/live/games/party/jumpStart";
import { nth, WATCH, type PadOf } from "../pad";

export const pad: PadOf<JumpState> = (s, seat) => {
  const p = s.seats[seat];
  if (!p) return WATCH;
  const felt = { score: p.cleared, knock: p.cleared, hit: p.came - p.cleared };
  const lives = [p.lamps, JUMP.lamps] as const;
  const button = { label: "Tap to jump, hold to duck", sign: "up" as const };
  if (s.part === 0) return { status: "", lives, head: "Find yourself", sub: "Try a tap, then a hold", button, ...felt };
  if (s.part === 2) return { status: "", lives, head: p.place === 70 ? "You lasted longest!" : p.lamps ? "Still lit" : `Out after ${Math.round(p.lasted / 60)} s`, sub: `${nth(p.cleared)} arm cleared`.replace(/^\d+\w+ arm cleared$/, `${p.cleared} cleared`), rest: true, ...felt };
  if (p.out) return s.at < JUMP.lastStretch ? { status: "", lives, head: "Hop back in", sub: `Clear ${Math.max(1, JUMP.backAfter - p.run)} more in a row`, button, ...felt } : { status: "", lives, head: "You’re out", sub: "Watch the last stretch", rest: true, ...felt };
  return { status: "", lives, head: "Tap to jump", sub: "Hold to duck", button, ...felt };
};
