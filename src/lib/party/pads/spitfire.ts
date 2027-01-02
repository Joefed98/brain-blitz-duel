import { SKY, type SkyState } from "@/lib/live/games/party/spitfire";
import { secondsLeft, WATCH, type PadOf } from "../pad";

export const pad: PadOf<SkyState> = (s, seat) => {
  const me = s.seats[seat];
  const p = me && s.planes[me.plane];
  if (!me || !p) return WATCH;
  const status = `${me.hits} ${me.hits === 1 ? "hit" : "hits"}`;
  const felt = { score: me.hits, knock: me.hits, hit: me.downs };
  const alone = p.pilot === p.gunner;
  const flying = p.pilot === seat;
  const thumb = alone ? { stick: "Lift your thumb to fire" } : flying ? { stick: "You fly" } : { stick: "Swing the guns", button: { label: "Fire", ready: 1 - p.wait / SKY.againTicks } };
  if (s.part === 2) return { status, head: "The sun’s gone under", sub: "Look at the TV", rest: true, ...felt };
  if (s.part === 0) return { status, head: "Find your plane", sub: alone ? "Slide to steer, lift to fire" : flying ? "You fly first. You swap halfway" : "You’re on the guns. You swap halfway", ...thumb, ...felt };
  if (p.down) return { status, head: "Shot down!", sub: `Back in ${secondsLeft(p.down)}`, rest: true, ...thumb, ...felt };
  const locked = p.sees >= 0 && p.lock >= SKY.lockTicks;
  const bar = p.lock / SKY.lockTicks;
  if (locked) return { status, head: flying && !alone ? "Hold it there" : "Fire!", sub: alone ? "Lift your thumb" : flying ? "They’re in your beam" : "Now", bar, ...thumb, ...felt };
  if (p.sees >= 0) return { status, head: "Nearly in your beam", bar, ...thumb, ...felt };
  return { status, head: flying ? "Get behind somebody" : "You’re on the guns", ...(alone ? {} : { sub: flying ? "Your partner fires" : "Your partner flies" }), bar, ...thumb, ...felt };
};
