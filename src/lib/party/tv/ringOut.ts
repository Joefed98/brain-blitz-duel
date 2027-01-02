import { RING_EVENT, type RingState } from "@/lib/live/games/party/ringOut";
import { namesOf, type PartyTv } from "../tvCall";

export const tv: PartyTv<RingState> = {
  call(s, name) {
    if (s.part === 0) return { big: "Find yourself", small: "Hold, let go, shove" };
    if (s.part === 1) return s.at < 50 ? { big: "Go!" } : null;
    if (s.part === 2) return s.at < 100 ? { big: "Last stand", small: "Off is off" } : null;
    const on = s.seats.flatMap((p, i) => (p?.here && !p.last ? [i] : []));
    return on.length ? { big: `${namesOf(on, name)} ${on.length === 1 ? "holds" : "hold"} the ring!`, ...(on.length === 1 ? { seat: on[0]! } : {}) } : { big: "All off at once!" };
  },
  sounds: {
    [RING_EVENT.shove]: ["bullseye.thud", 0.35],
    [RING_EVENT.hit]: ["sprint.knock", 0.9],
    [RING_EVENT.clash]: ["pinball.bumperHit", 1],
    [RING_EVENT.over]: ["homerun.roar", 0.45],
    [RING_EVENT.plate]: ["checkout.thud", 0.7],
    [RING_EVENT.go]: ["sprint.go", 0.9],
    [RING_EVENT.stand]: ["sprint.go", 0.7],
    [RING_EVENT.end]: ["homerun.roar", 0.9],
  },
};
