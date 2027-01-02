import { GOLD, GOLD_EVENT, goldGrab, type GoldState } from "@/lib/live/games/party/goldGrab";
import { namesOf, finishCall, type PartyTv } from "../tvCall";

export const tv: PartyTv<GoldState> = {
  call(s, name) {
    if (s.part === 0 && s.tick < GOLD.readyTicks) return { big: s.tick < GOLD.readyTicks - 180 ? "Gold Grab" : String(Math.ceil((GOLD.readyTicks - s.tick) / 60)), small: "Grab the gold. Escape before the doors close." };
    if (s.part === 0) return s.raid === 0 ? { big: "Find yourself", small: "Get in, get gold, get out" } : s.raid + 1 === GOLD.raids ? { big: "Last raid", small: "Every bar counts double" } : { big: `Raid ${s.raid + 1}` };
    if (s.part === 1) return s.at < 45 ? { big: "Go!" } : s.at > GOLD.raidTicks - 300 && s.at < GOLD.raidTicks - 180 ? { big: "Get out!" } : null;
    if (s.part === 3) return finishCall(goldGrab.standing(s).places, name);
    const most = Math.max(...s.seats.map((p) => p?.raid ?? 0));
    const best = s.seats.flatMap((p, i) => (p && most && p.raid === most ? [i] : []));
    return best.length ? { big: `${namesOf(best, name)} got ${most} out`, ...(best.length === 1 ? { seat: best[0]! } : {}) } : { big: "Nobody got out!" };
  },
  sounds: {
    [GOLD_EVENT.take]: ["pinball.bumperHit", 0.16],
    [GOLD_EVENT.barge]: ["checkout.thud", 0.4],
    [GOLD_EVENT.spill]: ["sprint.knock", 1],
    [GOLD_EVENT.bank]: ["pinball.bumperHit", 0.7],
    [GOLD_EVENT.go]: ["sprint.go", 0.9],
    [GOLD_EVENT.shut]: ["bullseye.thud", 1],
    [GOLD_EVENT.end]: ["homerun.roar", 0.9],
  },
};
