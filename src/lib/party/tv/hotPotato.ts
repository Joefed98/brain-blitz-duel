import { hotPotato, POTATO, POTATO_EVENT, type PotatoState } from "@/lib/live/games/party/hotPotato";
import { winnersOf } from "@/lib/live/games/party/kit";
import { winCall, type PartyTv } from "../tvCall";

export const tv: PartyTv<PotatoState> = {
  call(s, name) {
    if (s.part === 0) return { big: "Find yourself", small: "Don’t be left holding it" };
    if (s.part === 2) return winCall(winnersOf(hotPotato, s), name);
    if (s.at < 50) return { big: "Go!" };
    return s.at >= POTATO.lastStretch && s.at < POTATO.lastStretch + 110 ? { big: "Last stretch", small: "Out is out" } : null;
  },
  sounds: {
    [POTATO_EVENT.throw]: ["checkout.thud", 0.5],
    [POTATO_EVENT.catch]: ["pinball.bumperHit", 0.45],
    [POTATO_EVENT.boom]: ["sprint.knock", 1],
    [POTATO_EVENT.out]: ["bullseye.thud", 0.8],
    [POTATO_EVENT.take]: ["homerun.roar", 0.35],
    [POTATO_EVENT.back]: ["sprint.go", 0.5],
    [POTATO_EVENT.core]: ["checkout.thud", 0.8],
    [POTATO_EVENT.go]: ["sprint.go", 0.9],
    [POTATO_EVENT.end]: ["homerun.roar", 0.9],
  },
};
