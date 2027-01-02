import { DEFLECT, DEFLECT_EVENT, deflect, type DeflectState } from "@/lib/live/games/party/deflect";
import { winnersOf } from "@/lib/live/games/party/kit";
import { winCall, type PartyTv } from "../tvCall";

export const tv: PartyTv<DeflectState> = {
  call(s, name) {
    if (s.part === 0) return { big: "Find yourself", small: "Slide your shield, guard your stretch" };
    if (s.part === 2) return winCall(winnersOf(deflect, s), name);
    if (s.at < 45) return { big: "Go!" };
    return s.at >= DEFLECT.lastStretch && s.at < DEFLECT.lastStretch + 110 ? { big: "Last stretch", small: "Out? Only a burning ball brings you back" } : null;
  },
  sounds: {
    [DEFLECT_EVENT.save]: ["pinball.bumperHit", 0.5],
    [DEFLECT_EVENT.burn]: ["pinball.bumperHit", 0.9],
    [DEFLECT_EVENT.take]: ["homerun.roar", 0.35],
    [DEFLECT_EVENT.past]: ["sprint.knock", 0.9],
    [DEFLECT_EVENT.out]: ["bullseye.thud", 0.9],
    [DEFLECT_EVENT.back]: ["sprint.go", 0.5],
    [DEFLECT_EVENT.ball]: ["checkout.thud", 0.5],
    [DEFLECT_EVENT.go]: ["sprint.go", 0.9],
    [DEFLECT_EVENT.end]: ["homerun.roar", 0.9],
  },
};
