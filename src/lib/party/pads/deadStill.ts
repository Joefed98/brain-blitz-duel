import { STILL, worthNow, type StillState } from "@/lib/live/games/party/deadStill";
import { WATCH, type PadOf } from "../pad";

const WHERE = ["At the start", "On your way", "Halfway", "Nearly there"] as const;
export const pad: PadOf<StillState> = (s, seat) => {
  const p = s.seats[seat];
  if (!p) return WATCH;
  const felt = { knock: p.catches + p.close + p.diamonds * 50, hit: p.caught };
  if (s.part === 2) return { status: `${p.diamonds} ${p.diamonds === 1 ? "diamond" : "diamonds"}`, head: "The train has gone", sub: "Look at the TV", rest: true, ...felt };
  if (s.keeper === seat) return { status: `${p.catches} caught`, head: "You have the light", sub: "Catch anybody who moves", stick: "Turn the light", ...felt };
  if (s.part === 0) return { status: "At the start", head: "Find yourself", sub: "Hold to run, let go to freeze", button: { label: "Hold to run", sign: "go" }, rest: true, ...felt };
  const status = WHERE[Math.min(3, Math.floor((4 * p.x) / STILL.long))]!;
  if (p.back) return { status, head: "Back you go", ...(p.start > 65_536 ? { sub: "You’re behind, so you start ahead" } : {}), button: { label: "Hold to run", sign: "go", ready: 0.4 }, ...felt };
  return { status, head: worthNow(s) > 1 ? "Last run: it’s double" : "Hold to run", sub: "Let go to freeze", button: { label: "Hold to run", sign: "go" }, ...felt };
};
