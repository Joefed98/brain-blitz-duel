import { GOLD, type GoldState } from "@/lib/live/games/party/goldGrab";
import { WATCH, type PadOf } from "../pad";

const HEAVY = ["Get to the gold", "Quick", "Quick", "Slower", "Slower", "Slow", "Slow", "Very slow", "Very slow", "Very slow", "You can’t carry more"] as const;
export const pad: PadOf<GoldState> = (s, seat) => {
  const p = s.seats[seat];
  if (!p) return WATCH;
  const status = `${p.banked} out so far`;
  const felt = { score: p.banked, knock: p.bars + p.banked, hit: p.stun > 0 ? 1 : 0 };
  const button = { label: "Barge", ready: 1 - p.wait / GOLD.againTicks };
  if (s.part === 0) return { status, head: s.raid ? `Raid ${s.raid + 1} of ${GOLD.raids}` : "Find yourself", sub: s.raid + 1 === GOLD.raids ? "Every bar counts double" : "Get in, get gold, get out", stick: "Move", button, rest: true, ...felt };
  if (s.part > 1) return { status, head: p.lost ? "Shut in!" : p.raid ? `${p.raid} ${p.raid === 1 ? "bar" : "bars"} out` : "Nothing this time", sub: "Look at the TV", rest: true, ...felt };
  if (s.at > GOLD.raidTicks - 260 && p.bars) return { status, head: "Get out!", sub: `${p.bars} ${p.bars === 1 ? "bar" : "bars"} on your head`, bar: p.bars / GOLD.most, stick: "Move", button, ...felt };
  return { status, head: p.bars ? `${p.bars} ${p.bars === 1 ? "bar" : "bars"}` : "Grab the gold", sub: HEAVY[p.bars]!, bar: p.bars / GOLD.most, stick: "Move", button, ...felt };
};
