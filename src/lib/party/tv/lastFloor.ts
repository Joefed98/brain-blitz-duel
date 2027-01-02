import { FLOOR, FLOOR_EVENT, lastFloor, type FloorState } from "@/lib/live/games/party/lastFloor";
import { namesOf, finishCall, type PartyTv } from "../tvCall";

export const tv: PartyTv<FloorState> = {
  call(s, name) {
    if (s.part === 0 && s.tick < FLOOR.readyTicks) return { big: s.tick < FLOOR.readyTicks - 180 ? "Last Floor" : String(Math.ceil((FLOOR.readyTicks - s.tick) / 60)), small: "Keep moving. The stones sink behind you." };
    if (s.part === 0) return s.go ? { big: `Go ${s.go + 1}` } : { big: "Find yourself", small: "Every stone sinks behind you" };
    if (s.part === 1) {
      if (s.at < 50) return { big: "Run!" };
      return s.at >= FLOOR.tideAt - 30 && s.at < FLOOR.tideAt + 70 ? { big: "The sea is rising" } : null;
    }
    if (s.go + 1 >= FLOOR.goes) return finishCall(lastFloor.standing(s).places, name);
    const dry = s.seats.flatMap((p, i) => (p?.here && !p.out ? [i] : []));
    return dry.length ? { big: `${namesOf(dry, name)} ${dry.length === 1 ? "stays" : "stay"} dry`, ...(dry.length === 1 ? { seat: dry[0]! } : {}) } : { big: "Everybody’s in!" };
  },
  sounds: {
    [FLOOR_EVENT.fell]: ["bullseye.thud", 0.9],
    [FLOOR_EVENT.pull]: ["checkout.thud", 0.6],
    [FLOOR_EVENT.credit]: ["pinball.bumperHit", 0.8],
    [FLOOR_EVENT.tide]: ["checkout.thud", 1],
    [FLOOR_EVENT.go]: ["sprint.go", 0.9],
    [FLOOR_EVENT.over]: ["homerun.roar", 0.8],
  },
};
