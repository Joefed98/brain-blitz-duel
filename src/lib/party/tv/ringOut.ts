import { RING, RING_EVENT, ringOut, type RingState } from "@/lib/live/games/party/ringOut";
import { finishCall, type PartyTv } from "../tvCall";

export const tv: PartyTv<RingState> = {
  call(s, name) {
    if (s.part === 0) return { big: s.at < RING.readyTicks - 180 ? "Ring Out" : String(Math.ceil((RING.readyTicks - s.at) / 60)), small: "Hold to charge. Release to shove." };
    if (s.part === 1) return s.at < 50 ? { big: "Go!" } : null;
    if (s.part === 2) return s.at < 100 ? { big: "Last stand", small: "Off is off" } : null;
    return finishCall(ringOut.standing(s).places, name);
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
