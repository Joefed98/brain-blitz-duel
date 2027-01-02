import { BALANCE_EVENT, type BalanceState } from "@/lib/live/games/party/offBalance";
import { namesOf, type PartyTv } from "../tvCall";

export const tv: PartyTv<BalanceState> = {
  call(s, name) {
    if (s.part === 0) return { big: s.go ? "Last go" : "Find yourself", small: s.go ? "Run uphill" : "Run uphill. Stay on." };
    if (s.part === 1) return s.at < 50 ? { big: "Go!" } : null;
    const on = s.seats.flatMap((p, i) => (p?.here && !p.out ? [i] : []));
    if (!on.length) return { big: "Everybody’s wet!" };
    return { big: `${namesOf(on, name)} ${on.length === 1 ? "stays" : "stay"} dry!`, ...(on.length === 1 ? { seat: on[0]! } : {}) };
  },
  sounds: {
    [BALANCE_EVENT.stomp]: ["bullseye.thud", 0.7],
    [BALANCE_EVENT.fell]: ["swing.splash", 1],
    [BALANCE_EVENT.ball]: ["checkout.thud", 0.8],
    [BALANCE_EVENT.block]: ["sprint.knock", 1],
    [BALANCE_EVENT.hit]: ["pinball.bumperHit", 0.9],
    [BALANCE_EVENT.go]: ["sprint.go", 0.9],
    [BALANCE_EVENT.over]: ["homerun.roar", 0.8],
  },
};
