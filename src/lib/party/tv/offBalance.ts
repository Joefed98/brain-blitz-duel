import {
  BALANCE,
  BALANCE_EVENT,
  offBalance,
  type BalanceState,
} from "@/lib/live/games/party/offBalance";
import { namesOf, finishCall, type PartyTv } from "../tvCall";

export const tv: PartyTv<BalanceState> = {
  call(s, name) {
    if (s.part === 0) {
      const left = Math.ceil((BALANCE.readyTicks - s.at) / 60);
      return {
        big: left <= 3 ? String(left) : s.go ? "Last go" : "Off Balance",
        small: "Run uphill. Stomp to tip them off.",
      };
    }
    if (s.part === 1) return s.at < 50 ? { big: "Go!" } : null;
    // The last go is settled: who won it all.
    if (s.go + 1 >= BALANCE.goes && s.at > 110)
      return finishCall(offBalance.standing(s).places, name);
    const on = s.seats.flatMap((p, i) => (p?.here && !p.out ? [i] : []));
    if (!on.length) return { big: "Everybody’s wet!" };
    return {
      big: `${namesOf(on, name)} ${on.length === 1 ? "stays" : "stay"} dry!`,
      ...(on.length === 1 ? { seat: on[0]! } : {}),
    };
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
