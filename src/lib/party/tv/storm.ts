import { STORM } from "@/lib/live/games/party/storm";
import { storm, STORM_EVENT, type StormState } from "@/lib/live/games/party/storm";
import { finishCall, type PartyTv } from "../tvCall";

export const tv: PartyTv<StormState> = {
  call(s, name) {
    if (s.part === 0 && s.tick < STORM.readyTicks) return { big: s.tick < STORM.readyTicks - 180 ? "Join the Storm" : String(Math.ceil((STORM.readyTicks - s.tick) / 60)), small: "Dodge the red. Strike back from the clouds." };
    if (s.part === 0) return { big: "Find yourself", small: "Get off the red" };
    if (s.part === 1) return s.at < 50 ? { big: "Go!" } : null;
    if (s.part === 2) return { big: "Last strike", small: "Get to the white circle" };
    return s.at > 50 ? finishCall(storm.standing(s).places, name) : null;
  },
  sounds: {
    [STORM_EVENT.bolt]: ["bullseye.thud", 0.55],
    [STORM_EVENT.struck]: ["sprint.knock", 1],
    [STORM_EVENT.swap]: ["pinball.bumperHit", 0.9],
    [STORM_EVENT.stone]: ["pinball.bumperHit", 0.5],
    [STORM_EVENT.go]: ["sprint.go", 0.9],
    [STORM_EVENT.last]: ["sprint.go", 0.7],
    [STORM_EVENT.end]: ["homerun.roar", 0.9],
  },
};
