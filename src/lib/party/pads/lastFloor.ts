import { FLOOR, type FloorState } from "@/lib/live/games/party/lastFloor";
import { WATCH, type PadOf } from "../pad";

const WHERE = ["In the sea", "Bottom stones", "Middle stones", "Top stones"] as const;
export const pad: PadOf<FloorState> = (s, seat) => {
  const p = s.seats[seat];
  if (!p) return WATCH;
  const height = p.out ? 0 : p.on >= 0 ? s.stones[p.on]! : 1;
  const felt = { score: p.pulls, knock: p.pulls, hit: p.out };
  const go = `Go ${s.go + 1} of ${FLOOR.goes}`;
  if (s.part === 0) return { status: go, head: "Find yourself", sub: "Every stone sinks behind you", stick: "Run", button: { label: "Jump" }, rest: true, ...felt };
  if (s.part === 2) return { status: go, head: p.out ? "In you went" : "Last one dry!", sub: "Look at the TV", rest: true, ...felt };
  if (p.out) return { status: WHERE[0], head: "You are the tide", sub: "Pull a stone from under them", stick: "Aim", button: { label: "Pull", ready: 1 - Math.min(1, p.wait / FLOOR.pullTicks) }, ...felt };
  return { status: WHERE[height]!, head: "Do not stop", sub: "Every stone sinks behind you", stick: "Run", button: { label: "Jump", ready: p.air || p.wait ? 0.5 : 1 }, ...felt };
};
