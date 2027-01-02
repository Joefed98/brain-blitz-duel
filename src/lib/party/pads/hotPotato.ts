import { coreOf, glows, POTATO, type PotatoState } from "@/lib/live/games/party/hotPotato";
import { WATCH, type PadOf } from "../pad";

export const pad: PadOf<PotatoState> = (s, seat) => {
  const p = s.seats[seat];
  if (!p) return WATCH;
  const lives = [p.lamps, POTATO.lamps] as const;
  const core = coreOf(s, seat);
  const felt = { knock: p.throws * 2 + (core ? 1 : 0) + p.taken * 2, hit: p.burnt };
  if (s.part === 0) return { status: "", lives, head: "Find yourself", sub: "Run about", stick: "Run", ...felt };
  if (s.part === 2) return { status: "", lives, head: p.place === 50 ? "Last one lit!" : "Good game", sub: "Look at the TV", rest: true, ...felt };
  if (p.out) return s.at < POTATO.lastStretch ? { status: "", lives, head: "Burnt", sub: "Back in a moment, with one lamp", rest: true, ...felt } : { status: "", lives, head: "You’re out", sub: "Watch the last stretch", rest: true, ...felt };
  if (core) return { status: "", lives, ...(glows(core) ? { head: "Throw it now", sub: "It may go any moment" } : { head: "You have it", sub: "Dare you hold on till it’s white?" }), alarm: true, stick: "Aim", button: { label: "Throw", danger: true, ready: Math.min(1, core.held / POTATO.hotTicks) }, ...felt };
  return { status: "", lives, head: "Keep away from it", stick: "Run", ...felt };
};
