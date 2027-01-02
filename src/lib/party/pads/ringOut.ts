import { plateAt, RING, type RingState } from "@/lib/live/games/party/ringOut";
import { nth, secondsLeft, WATCH, type PadOf } from "../pad";

export const pad: PadOf<RingState> = (s, seat) => {
  const p = s.seats[seat];
  if (!p) return WATCH;
  const felt = { knock: p.byAt > 0 ? p.byAt : 0, hit: p.last + p.pushes * 7 };
  const out = s.seats.filter((q) => q?.here && q.last).length;
  const status = s.part >= 2 && out ? `${out} out` : p.pushes ? `${p.pushes} pushed off` : "Ring Out";
  const charge = p.charge / RING.chargeTicks;
  const button = { label: "Hold, let go", ready: 1 - p.wait / RING.againTicks, charge: Math.round((RING.chargeTicks * 1000) / 60) };
  if (s.part === 0) return { status: "Ring Out", head: "Find yourself", sub: "Try a hold", stick: "Aim", bar: charge, button, ...felt };
  if (s.part === 3) {
    const until = s.seats.flatMap((q) => (q ? [q.last || Infinity] : []));
    const mine = 1 + until.filter((u) => u > (p.last || Infinity)).length;
    return { status, head: mine === 1 ? "Last one standing!" : `${nth(mine)} in the last stand`, sub: "Look at the TV", rest: true, ...felt };
  }
  if (p.out) return s.part === 2 ? { status, head: "You’re off", sub: "Watch the last stand", rest: true, ...felt } : { status, head: "Off you go!", sub: `Back in ${secondsLeft(p.out)}`, rest: true, ...felt };
  const plate = plateAt(s, p.x, p.y);
  if (plate >= 0 && s.plates[plate] === 1) return { status, head: "Get off the red", stick: "Aim", bar: charge, button, ...felt };
  return { status, head: p.charge ? (charge >= 1 ? "Let go!" : "Shove") : s.part === 2 ? "Last stand" : "Shove", stick: "Aim", bar: charge, button, ...felt };
};
