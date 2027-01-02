import { BALANCE, type BalanceState } from "@/lib/live/games/party/offBalance";
import { nth, secondsLeft, WATCH, type PadOf } from "../pad";

export const pad: PadOf<BalanceState> = (s, seat) => {
  const p = s.seats[seat];
  if (!p) return WATCH;
  const felt = {
    score: p.tips,
    knock: p.beat > 0 ? p.beat : 0,
    hit: p.stun > 0 ? p.off + 1 : p.off,
  };
  if (s.part === 0)
    return {
      status: `Go ${s.go + 1} of ${BALANCE.goes}`,
      head: "Find yourself",
      sub: "Tap to hop",
      stick: "Move",
      button: { label: "Hop" },
      ...felt,
    };
  if (s.part === 2) {
    const until = s.seats.flatMap((q) => (q && (q.off || !q.out) ? [q.off || Infinity] : []));
    const mine = 1 + until.filter((u) => u > (p.off || Infinity)).length;
    return {
      status: `Go ${s.go + 1} of ${BALANCE.goes}`,
      head: mine === 1 ? "You stayed on!" : `${nth(mine)} off that one`,
      sub: s.go + 1 < BALANCE.goes ? "One more go" : "Look at the TV",
      rest: true,
      ...felt,
    };
  }
  const left = secondsLeft(BALANCE.goTicks - s.at);
  if (!p.out)
    return {
      status: left,
      head: "Run uphill",
      sub: "Stomp to tip them off",
      stick: "Run",
      button: { label: "Stomp", ready: 1 - p.wait / BALANCE.againTicks },
      ...felt,
    };
  const busy = p.fall > 0 || p.rest > 0;
  return {
    status: p.tips ? `${p.tips} tipped off` : left,
    head: busy ? "Hold tight" : "Drop your block",
    sub: "Tip someone off",
    stick: "Steer",
    button: { label: "Drop", ready: busy ? 0 : 1 - p.wait / BALANCE.reloadTicks },
    ...felt,
  };
};
