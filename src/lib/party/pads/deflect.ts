import { iatan2 } from "@/lib/arcade/trig";
import { DEFLECT, type DeflectState } from "@/lib/live/games/party/deflect";
import { turnOf } from "@/lib/live/games/party/kit";
import { WATCH, type PadOf } from "../pad";

const MANY = ["Hold your stretch", "One coming at you", "Two coming at you", "Three coming at you"] as const;
export const pad: PadOf<DeflectState> = (s, seat) => {
  const p = s.seats[seat];
  if (!p) return WATCH;
  const lives = [p.lamps, DEFLECT.lamps] as const;
  const slide = "Slide your shield";
  const felt = { knock: p.saves + p.past, hit: DEFLECT.lamps - p.lamps };
  if (s.part === 0) return { status: "", lives, head: "Find yourself", sub: "Slide your thumb", slide, ...felt };
  if (s.part === 2) return { status: "", lives, head: p.place >= 50 ? "Still lit!" : "Good game", sub: `${p.saves} ${p.saves === 1 ? "save" : "saves"}`, rest: true, ...felt };
  if (p.out) return s.at < DEFLECT.lastStretch ? { status: "", lives, head: "You’re sealed", sub: `Save ${Math.max(1, DEFLECT.backAfter - p.run)} running to come back`, slide, ...felt } : { status: "", lives, head: "You’re out", sub: "Beat somebody with a burning ball", slide, ...felt };
  const arc = 32_768 / s.cuts;
  const coming = s.balls.filter((b) => !b.wait && Math.abs(turnOf(p.spot, b.turn)) < arc && Math.abs(turnOf(b.turn, iatan2(b.y, b.x))) < 24_000).length;
  return { status: "", lives, head: MANY[Math.min(3, coming)]!, ...(coming ? { sub: "Middle of the shield!" } : {}), slide, ...felt };
};
