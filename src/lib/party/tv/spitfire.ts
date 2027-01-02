import { SKY, SKY_EVENT, spitfire, type SkyState } from "@/lib/live/games/party/spitfire";
import { winnersOf } from "@/lib/live/games/party/kit";
import { winCall, type PartyTv } from "../tvCall";

export const tv: PartyTv<SkyState> = {
  call(s, name) {
    const pairs = s.planes.some((p) => p.pilot !== p.gunner);
    if (s.part === 0) return { big: "Find your plane", small: pairs ? "The nose flies, the tail fires" : "Get behind somebody, lift your thumb to fire" };
    if (s.part === 2) return winCall(winnersOf(spitfire, s), name);
    if (s.at < 45) return { big: "Go!" };
    const half = SKY.runTicks / 2;
    if (pairs && s.at >= half && s.at < half + 120) return { big: "Swap!", small: "Whoever flew now fires" };
    return s.at > SKY.runTicks - 600 && s.at < SKY.runTicks - 480 ? { big: "The sun’s going under" } : null;
  },
  sounds: {
    [SKY_EVENT.fire]: ["pinball.bumperHit", 0.7],
    [SKY_EVENT.miss]: ["checkout.thud", 0.2],
    [SKY_EVENT.down]: ["bullseye.thud", 1],
    [SKY_EVENT.back]: ["checkout.thud", 0.3],
    [SKY_EVENT.swap]: ["sprint.go", 0.9],
    [SKY_EVENT.go]: ["sprint.go", 0.9],
    [SKY_EVENT.end]: ["homerun.roar", 0.9],
  },
};
