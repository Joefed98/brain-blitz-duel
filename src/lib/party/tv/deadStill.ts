import { deadStill, STILL, STILL_EVENT, type StillState } from "@/lib/live/games/party/deadStill";
import { winnersOf } from "@/lib/live/games/party/kit";
import { winCall, type PartyTv } from "../tvCall";

export const tv: PartyTv<StillState> = {
  call(s, name) {
    if (s.part === 0) return { big: "Get to the diamond", small: `Don’t let ${name(s.keeper)} see you move` };
    if (s.part === 2) return winCall(winnersOf(deadStill, s), name);
    if (s.at < 45) return { big: "Go!" };
    if (s.at >= STILL.lastAt && s.at < STILL.lastAt + 150) return { big: "Last run, for double", small: `${name(s.keeper)} is winning, and has the light` };
    if (s.swap) return { big: `${name(s.keeper)} has the light`, seat: s.keeper };
    return s.at > STILL.runTicks - 600 && s.at < STILL.runTicks - 480 ? { big: "The train’s leaving" } : null;
  },
  sounds: {
    [STILL_EVENT.caught]: ["sprint.knock", 0.9],
    [STILL_EVENT.close]: ["pinball.bumperHit", 0.3],
    [STILL_EVENT.last]: ["sprint.go", 0.9],
    [STILL_EVENT.diamond]: ["pinball.bumperHit", 1],
    [STILL_EVENT.hands]: ["checkout.thud", 0.8],
    [STILL_EVENT.go]: ["sprint.go", 0.9],
    [STILL_EVENT.end]: ["homerun.roar", 0.9],
  },
};
