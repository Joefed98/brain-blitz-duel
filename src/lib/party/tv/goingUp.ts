import { goingUp, UP, UP_EVENT, type UpState } from "@/lib/live/games/party/goingUp";
import { namesOf, finishCall, type PartyTv } from "../tvCall";

export const tv: PartyTv<UpState> = {
  call(s, name) {
    if (s.part === 0 && s.tick < UP.readyTicks) return { big: s.tick < UP.readyTicks - 180 ? "Going Up" : String(Math.ceil((UP.readyTicks - s.tick) / 60)), small: "Pick a lift. The emptiest climbs highest." };
    if (s.part === 0) return { big: "Find yourself", small: "The emptiest lift climbs highest" };
    if (s.part === 1) return s.go === UP.expressFrom ? { big: "Express lifts", small: "Every climb is one floor more" } : { big: "Pick a lift" };
    if (s.part === 2) return { big: "Doors shutting" };
    if (s.part === 4) return finishCall(goingUp.standing(s).places, name);
    if (s.at < UP.arriveAt) return null;
    const top = Math.max(...s.climbs);
    if (!top) return { big: "Nobody’s going anywhere!" };
    const up = s.seats.flatMap((p, i) => (p?.here && s.climbs[p.lift] === top ? [i] : []));
    return { big: up.length > 3 ? `Up ${top}!` : `${namesOf(up, name)} up ${top}`, ...(up.length === 1 ? { seat: up[0]! } : {}) };
  },
  sounds: {
    [UP_EVENT.open]: ["pinball.bumperHit", 0.5],
    [UP_EVENT.shut]: ["checkout.thud", 0.8],
    [UP_EVENT.off]: ["sprint.go", 0.6],
    [UP_EVENT.arrive]: ["pinball.bumperHit", 0.9],
    [UP_EVENT.end]: ["homerun.roar", 0.9],
  },
};
