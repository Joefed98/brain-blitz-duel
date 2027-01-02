import { jumpStart, JUMP, JUMP_EVENT, type JumpState } from "@/lib/live/games/party/jumpStart";
import { finishCall, type PartyTv } from "../tvCall";

export const tv: PartyTv<JumpState> = {
  call(s, name) {
    if (s.part === 0 && s.tick < JUMP.readyTicks) return { big: s.tick < JUMP.readyTicks - 180 ? "Jump Start" : String(Math.ceil((JUMP.readyTicks - s.tick) / 60)), small: "Tap to jump red. Hold to duck amber." };
    if (s.part === 0) return { big: "Find yourself", small: "Tap to jump, hold to duck" };
    if (s.part === 2) return finishCall(jumpStart.standing(s).places, name);
    if (s.at < 50) return { big: "Go!" };
    if (s.at >= JUMP.amberAt && s.at < JUMP.amberAt + 120) return { big: "Amber: duck!", small: "Hold your thumb down" };
    if (s.turning) return { big: "Turning!" };
    return s.at >= JUMP.lastStretch && s.at < JUMP.lastStretch + 110 ? { big: "Last stretch", small: "Out is out" } : null;
  },
  sounds: {
    [JUMP_EVENT.hit]: ["pinball.bumperHit", 1],
    [JUMP_EVENT.out]: ["bullseye.thud", 0.8],
    [JUMP_EVENT.back]: ["sprint.go", 0.5],
    [JUMP_EVENT.arm]: ["checkout.thud", 0.9],
    [JUMP_EVENT.turn]: ["checkout.thud", 0.9],
    [JUMP_EVENT.go]: ["sprint.go", 0.9],
    [JUMP_EVENT.end]: ["homerun.roar", 0.9],
  },
};
