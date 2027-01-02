import { BLUFF } from "@/lib/live/games/party/bluff";
import { BLUFF_EVENT, bluff, holds, SAID_AT, tallied, type BluffState } from "@/lib/live/games/party/bluff";
import { bidWords, capital, countWord } from "../diceWords";
import { finishCall, type PartyTv } from "../tvCall";

export const tv: PartyTv<BluffState> = {
  call(s, name) {
    if (s.part === 0 && s.tick < BLUFF.readyTicks) return { big: s.tick < BLUFF.readyTicks - 180 ? "Bluff" : String(Math.ceil((BLUFF.readyTicks - s.tick) / 60)), small: "Check your dice. Raise the bid or call the bluff." };
    if (s.part === 0) return { big: "Your dice are on your phone", small: "Nobody else can see them" };
    if (s.part === 5) return finishCall(bluff.standing(s).places, name);
    if (s.part === 1) return s.last ? null : s.double ? { big: "Double chips" } : s.hand ? null : { big: "Look at your dice", small: "How many of each are there on the whole table?" };
    if (s.part === 2) return { big: s.last && s.bid ? `${name(s.spot)} must call it` : `${name(s.spot)}’s turn`, seat: s.spot };
    if (s.part === 3) return { big: `${name(s.caller)} called it`, small: `${capital(bidWords(s.bid!))} on this table?`, seat: s.caller };
    if (s.at < SAID_AT) return { big: String(tallied(s)), small: `They need ${countWord(s.bid![0])}` };
    const right = holds(s) ? s.bidder : s.caller;
    return { big: holds(s) ? "It’s true!" : "It’s a lie!", small: `${name(right)} takes ${s.double ? "six" : "three"} chips`, seat: right };
  },
  sounds: {
    [BLUFF_EVENT.go]: ["sprint.go", 0.5],
    [BLUFF_EVENT.deal]: ["checkout.thud", 0.8],
    [BLUFF_EVENT.bid]: ["bullseye.thud", 0.7],
    [BLUFF_EVENT.lie]: ["sprint.knock", 1],
    [BLUFF_EVENT.side]: ["checkout.thud", 0.18],
    [BLUFF_EVENT.lift]: ["checkout.thud", 0.5],
    [BLUFF_EVENT.pip]: ["pinball.bumperHit", 0.5],
    [BLUFF_EVENT.win]: ["homerun.roar", 0.45],
    [BLUFF_EVENT.double]: ["sprint.go", 0.9],
    [BLUFF_EVENT.end]: ["homerun.roar", 0.9],
  },
};
