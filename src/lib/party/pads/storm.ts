import { inStrike, STORM, type StormState } from "@/lib/live/games/party/storm";
import { WATCH, type PadOf } from "../pad";

export const pad: PadOf<StormState> = (s, seat) => {
  const p = s.seats[seat];
  if (!p) return WATCH;
  const felt = { score: p.hits + p.stones, knock: p.stones + p.hits * 100, hit: p.struck };
  if (s.part === 0) return { status: "On the roof", head: "Find yourself", sub: "Run about", stick: "Move", ...felt };
  if (s.part === 3) return { status: p.hits ? `${p.hits} struck` : `${p.stones} amber`, head: p.dry ? "You made it!" : "The storm got you", sub: "Look at the TV", rest: true, ...felt };
  if (p.up) return { status: "In the cloud", head: "You are the storm", sub: "Hit someone and you swap", stick: "Aim", button: { label: "Strike", ready: 1 - p.wait / STORM.reload }, ...felt };
  if (s.part === 2) return { status: "The last strike", head: "Get to the white circle", stick: "Move", ...felt };
  return { status: "On the roof", head: s.strikes.some((k) => inStrike(k, p.x, p.y)) ? "Get off the red" : s.stones.length ? "Grab the amber" : "Keep moving", stick: "Move", ...felt };
};
