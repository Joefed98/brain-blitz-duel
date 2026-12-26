/**
 * Builds Mahjong Solitaire's mahjongRev 6 deals (src/lib/duel/mahjongBridgeDeals.server.ts), 200 a level:
 *
 *   bun scripts/mahjong-bridge-deals.ts --level=<easy|normal|hard|expert> --out=<json>   (about half a minute a level)
 *   bun scripts/mahjong-bridge-deals.ts --merge=<json>,<json>,<json>,<json>
 *
 * Seeds are tried in turn from the level's first one. A deal is kept when its build order clears the board through the
 * sim, it opens with enough pairs on view and its forgiveness (the share of 24 person-like lines that clear it without
 * an Undo, scripts/cards/mahjongBridgeLines.ts) lies in the level's window. mahjong-bridges-check replays every one.
 */
import { MAHJONG_BRIDGE_RULES, mahjongBridgeBuild, mahjongBuildClears, mahjongLayoutFor, mahjongMoves, MAHJONG_REV_BRIDGES, type MahjongBridgeLevel } from "../src/lib/arcade/mahjong";
import { mahjongBridgeForgiveness } from "./cards/mahjongBridgeLines";

export const DEALS = 200;
/** Trial: the forgiveness a level's deals have, and the matching pairs open at the start. */
export const AIM: Readonly<Record<MahjongBridgeLevel, { from: number; to: number; open: number; first: number }>> = {
  easy: { from: 1, to: 1, open: 3, first: 10_000 },
  normal: { from: 0.75, to: 1, open: 3, first: 20_000 },
  hard: { from: 0.45, to: 0.9, open: 2, first: 30_000 },
  expert: { from: 0.25, to: 0.75, open: 2, first: 40_000 },
};
const FILE = "src/lib/duel/mahjongBridgeDeals.server.ts";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);

if (import.meta.main) {
  const level = arg("level") as MahjongBridgeLevel | undefined;
  const merge = arg("merge");
  if (level && AIM[level]) {
    const aim = AIM[level];
    const kept: number[] = [];
    let sum = 0;
    let seed = aim.first;
    for (; kept.length < DEALS && seed < aim.first + 10_000; seed++) {
      const deal = mahjongBridgeBuild(seed, level);
      const lay = mahjongLayoutFor({ rev: MAHJONG_REV_BRIDGES, ...deal });
      if (mahjongMoves(deal.face, lay).length < aim.open) continue;
      const share = mahjongBridgeForgiveness(deal, seed);
      if (share < aim.from || share > aim.to || !mahjongBuildClears(seed, level === "normal" ? null : level, MAHJONG_REV_BRIDGES)) continue;
      kept.push(seed);
      sum += share;
    }
    console.log(`${level}: ${kept.length} of ${seed - aim.first} deals kept, mean forgiveness ${(sum / kept.length).toFixed(2)}`);
    await Bun.write(arg("out")!, JSON.stringify({ level, kept }));
  } else if (merge) {
    const lists = new Map<string, number[]>();
    for (const f of merge.split(",")) {
      const part = (await Bun.file(f).json()) as { level: string; kept: number[] };
      lists.set(part.level, part.kept);
    }
    const lines = (Object.keys(MAHJONG_BRIDGE_RULES) as MahjongBridgeLevel[]).map((l) => `  ${l}: [${lists.get(l)!.join(",")}],`);
    await Bun.write(
      FILE,
      `/**\n * Mahjong Solitaire's mahjongRev 6 deals (bridges and keystones), 200 seeds a level; built by\n * \`bun scripts/mahjong-bridge-deals.ts\`, do not edit. Each clears by its build order. Server-only.\n */\nimport type { MahjongBridgeLevel } from "@/lib/arcade/mahjong";\n\nexport const MAHJONG_BRIDGE_DEALS: Readonly<Record<MahjongBridgeLevel, readonly number[]>> = {\n${lines.join("\n")}\n};\n`,
    );
    console.log(`wrote ${FILE}`);
  } else console.log("usage: --level=<level> --out=<json> | --merge=<json,...>");
}
