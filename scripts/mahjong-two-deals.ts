/**
 * Builds Mahjong Solitaire's mahjongRev 7 deals (src/lib/duel/mahjongTwoDeals.server.ts), 200 a level:
 *
 *   bun scripts/mahjong-two-deals.ts --level=<easy|normal|hard|expert> --out=<json>   (some minutes on Hard and Expert)
 *   bun scripts/mahjong-two-deals.ts --merge=<json>,<json>,<json>,<json>
 *
 * Seeds are tried in turn from the level's first one. A deal is kept when its build order clears the board through the sim
 * and person-like lines (scripts/cards/mahjongTwoLines.ts) say that
 *  - its forgiveness lies in the level's window;
 *  - lifting either bridge first can clear it inside the clock, and one of them is clearly quicker;
 *  - the quicker one shows: more of the tiles seen under it have a match in the open than of those under the other.
 * No stack has more than AIM's share of a level, so every level deals all three. mahjong-two-check replays every one.
 */
import { MAHJONG_TWO_RULES, mahjongTwoBuild, mahjongBuildClears, mahjongLayoutFor, mahjongMoves, MAHJONG_REV_TWO, type MahjongBridgeLevel } from "../src/lib/arcade/mahjong";
import { mahjongTwoRead } from "./cards/mahjongTwoLines";

export const DEALS = 200;
export const MOST_A_STACK = 90;
export interface MahjongTwoAim {
  /** The forgiveness window, and the pairs on view at the start. */
  from: number;
  to: number;
  open: readonly [number, number];
  /** The quicker first bridge is at least this much quicker (seconds), and this share of lines that lift the other first still clear. */
  gap: number;
  slow: number;
  first: number;
}
/** Trial. */
export const TWO_AIM: Readonly<Record<MahjongBridgeLevel, MahjongTwoAim>> = {
  easy: { from: 1, to: 1, open: [3, 9], gap: 0.8, slow: 0.9, first: 100_000 },
  normal: { from: 0.75, to: 1, open: [2, 7], gap: 3, slow: 0.5, first: 200_000 },
  hard: { from: 0.45, to: 0.85, open: [2, 7], gap: 4, slow: 0.2, first: 400_000 },
  expert: { from: 0.15, to: 0.6, open: [2, 6], gap: 5, slow: 0.12, first: 700_000 },
};

/** Why a deal is not one of a level's, or null for one that is. */
export function mahjongTwoFault(seed: number, level: MahjongBridgeLevel): { fault: string | null; stack: number; forgiving: number; gap: number } {
  const aim = TWO_AIM[level];
  const deal = mahjongTwoBuild(seed, level);
  const out = (fault: string | null, forgiving = 0, gap = 0) => ({ fault, stack: deal.stack!, forgiving, gap });
  const open = mahjongMoves(deal.face, mahjongLayoutFor({ rev: MAHJONG_REV_TWO, ...deal })).length;
  if (open < aim.open[0] || open > aim.open[1]) return out("open pairs");
  const r = mahjongTwoRead(deal, seed);
  if (r.twins[r.quick]! <= r.twins[1 - r.quick]!) return out("the quicker bridge does not show");
  if (r.forgiving < aim.from || r.forgiving > aim.to) return out("forgiveness", r.forgiving);
  if (r.gap < aim.gap) return out("no clear order", r.forgiving, r.gap);
  if (r.first[r.quick]!.clears < 0.75 || r.first[1 - r.quick]!.clears < aim.slow) return out("an order does not clear", r.forgiving, r.gap);
  return out(mahjongBuildClears(seed, level === "normal" ? null : level, MAHJONG_REV_TWO) ? null : "the build order", r.forgiving, r.gap);
}

const FILE = "src/lib/duel/mahjongTwoDeals.server.ts";
const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);

if (import.meta.main) {
  const level = arg("level") as MahjongBridgeLevel | undefined;
  const merge = arg("merge");
  if (level && TWO_AIM[level]) {
    const want = Number(arg("deals") ?? DEALS);
    const kept: number[] = [];
    const stacks = [0, 0, 0];
    const faults: Record<string, number> = {};
    let sum = 0;
    let gaps = 0;
    let seed = TWO_AIM[level].first;
    for (; kept.length < want && seed < TWO_AIM[level].first + 200_000; seed++) {
      const r = mahjongTwoFault(seed, level);
      if (r.fault) {
        faults[r.fault] = (faults[r.fault] ?? 0) + 1;
        continue;
      }
      if (stacks[r.stack]! >= MOST_A_STACK) continue;
      stacks[r.stack]!++;
      kept.push(seed);
      sum += r.forgiving;
      gaps += r.gap;
    }
    console.log(`${level}: ${kept.length} of ${seed - TWO_AIM[level].first} deals kept, stacks ${stacks.join("/")}, mean forgiveness ${(sum / kept.length).toFixed(2)}, the quicker order ${(gaps / kept.length).toFixed(1)} s quicker`, faults);
    await Bun.write(arg("out")!, JSON.stringify({ level, kept }));
  } else if (merge) {
    const lists = new Map<string, number[]>();
    for (const f of merge.split(",")) {
      const part = (await Bun.file(f).json()) as { level: string; kept: number[] };
      lists.set(part.level, part.kept);
    }
    const lines = (Object.keys(MAHJONG_TWO_RULES) as MahjongBridgeLevel[]).map((l) => `  ${l}: [${lists.get(l)!.join(",")}],`);
    await Bun.write(
      FILE,
      `/**\n * Mahjong Solitaire's mahjongRev 7 deals (24 pairs round two bridges), 200 seeds a level; built by\n * \`bun scripts/mahjong-two-deals.ts\`, do not edit. Each clears by its build order. Server-only.\n */\nimport type { MahjongBridgeLevel } from "@/lib/arcade/mahjong";\n\nexport const MAHJONG_TWO_DEALS: Readonly<Record<MahjongBridgeLevel, readonly number[]>> = {\n${lines.join("\n")}\n};\n`,
    );
    console.log(`wrote ${FILE}`);
  } else console.log("usage: --level=<level> --out=<json> | --merge=<json,...>");
}
