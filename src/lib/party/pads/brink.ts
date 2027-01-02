import { BRINK, type BrinkState } from "@/lib/live/games/party/brink";
import { nth, WATCH, type PadOf } from "../pad";

/** "0.9 m": a game's metre is two thirds of a figure's height. */
const metresLeft = (y: number): string => `${((BRINK.long - y) / 65_536 / 1.5).toFixed(1)} m`;
export const pad: PadOf<BrinkState> = (s, seat) => {
  const p = s.seats[seat];
  if (!p) return WATCH;
  const status = p.best >= 0 ? `Best ${metresLeft(p.best)}` : `Slide ${s.slide + 1} of ${BRINK.slides}`;
  const felt = { score: p.knocks, knock: p.knocks * 10 + s.slide, hit: p.over };
  if (s.part === 0) return { status, head: p.py > 0 && !p.held ? "Ready. Pull again to change" : "Pull back", pull: "Let go to slide", ...felt };
  if (s.part === 1 && !p.over && !p.still && !p.dug) return { status, head: "Tap to stop", button: { label: "Dig your heels in", sign: "stop" }, ...felt };
  if (p.over) return { status, head: "Over the edge!", sub: "That one counts for nothing", rest: true, ...felt };
  if (s.part === 2 && p.was) return { status, head: `${nth(p.was)} this time`, sub: metresLeft(p.y) + " from the edge", rest: true, ...felt };
  return { status, head: "Hold still", sub: "Look at the TV", rest: true, ...felt };
};
