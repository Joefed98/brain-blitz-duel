import { DECOY_EVENT, decoys, DECOY, type DecoyState } from "@/lib/live/games/party/decoys";
import { finishCall, type PartyTv } from "../tvCall";

/** Never says who is ahead, or anything a player would sooner nobody knew. */
export const tv: PartyTv<DecoyState> = {
  call(s, name) {
    if (s.part === 0 && s.tick < DECOY.findTicks[0]) return { big: s.tick < DECOY.findTicks[0] - 180 ? "Decoys" : String(Math.ceil((DECOY.findTicks[0] - s.tick) / 60)), small: "Find yourself. Touch five lamps without being spotted." };
    if (s.part === 2) return finishCall(decoys.standing(s).places, name);
    if (s.part === 3) return s.first >= 0 ? { big: `${name(s.first)} lit all five`, small: "And this is who you all were", seat: s.first } : { big: "This is who you all were" };
    if (s.part === 0) return s.race ? { big: "Now you’re all somebody else", small: "This race is worth double" } : { big: "One of these is you", small: "Move your stick and see who turns" };
    if (s.at < 130) return { big: "Touch all five lamps", small: "Don’t walk like a person" };
    if (s.events.some(([kind]) => kind === DECOY_EVENT.four)) return { big: "Somebody has four lamps" };
    return s.at > DECOY.runTicks - 15 * 60 && s.at < DECOY.runTicks - 12 * 60 ? { big: "Fifteen seconds left" } : null;
  },
  sounds: {
    [DECOY_EVENT.go]: ["sprint.go", 0.7],
    [DECOY_EVENT.touch]: ["pinball.bumperHit", 0.5],
    [DECOY_EVENT.found]: ["sprint.knock", 1],
    [DECOY_EVENT.wrong]: ["checkout.thud", 0.9],
    [DECOY_EVENT.four]: ["sprint.go", 0.9],
    [DECOY_EVENT.last]: ["sprint.go", 0.8],
    [DECOY_EVENT.end]: ["homerun.roar", 0.9],
  },
};
