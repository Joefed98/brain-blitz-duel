import { BRINK, BRINK_EVENT, brink, type BrinkState } from "@/lib/live/games/party/brink";
import { namesOf, finishCall, type PartyTv } from "../tvCall";

export const tv: PartyTv<BrinkState> = {
  call(s, name) {
    if (s.part === 0 && s.tick < BRINK.aimTicks[0]) return { big: s.tick < BRINK.aimTicks[0] - 180 ? "Brink" : String(Math.ceil((BRINK.aimTicks[0] - s.tick) / 60)), small: "Pull back. Stop as close to the edge as you dare." };
    if (s.part === 0) return s.slide === 0 ? { big: "Pull back and let go", small: "Stop as near the edge as you dare" } : s.slide + 1 === BRINK.slides ? { big: "Last slide", small: "It’s worth four" } : { big: `Slide ${s.slide + 1}` };
    if (s.part === 1) return s.at < 40 ? { big: "Slide!" } : null;
    if (s.part === 3) return finishCall(brink.standing(s).places, name);
    const first = s.seats.flatMap((p, i) => (p?.here && p.was === 1 ? [i] : []));
    return first.length ? { big: `${namesOf(first, name)} ${first.length === 1 ? "is" : "are"} closest`, ...(first.length === 1 ? { seat: first[0]! } : {}) } : { big: "All over the edge!" };
  },
  sounds: {
    [BRINK_EVENT.go]: ["sprint.go", 0.9],
    [BRINK_EVENT.knock]: ["pinball.bumperHit", 0.9],
    [BRINK_EVENT.over]: ["bullseye.thud", 0.7],
    [BRINK_EVENT.heels]: ["checkout.thud", 0.4],
    [BRINK_EVENT.end]: ["homerun.roar", 0.9],
  },
};
