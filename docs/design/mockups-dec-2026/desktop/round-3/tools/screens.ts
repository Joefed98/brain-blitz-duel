/**
 * Round 3's game screens (a mockup tool; it draws pictures, not app code).
 *   ASSETS=<dir> bun docs/design/mockups-dec-2026/desktop/round-3/tools/screens.ts <out dir> <WxH,…> <game,…|shown> [crowd]
 *   ASSETS=<dir> SHAPES=<survey folder> bun …/screens.ts <out dir> <WxH,…> every     tests all the live games, no pictures
 * ASSETS holds boards/ (survey.ts with BOARD=1), worlds/ (places.py, then grade.py) and kit/ (families.py).
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { ASSETS, type Game } from "../../tools/frames";
import { shoot } from "../../round-2/tools/mix";
import { keysOf, PAIRS, R3, shaped } from "./games";

const [out, sizes, which, crowd] = process.argv.slice(2) as [string, string, string, string?];
const G = shaped(ASSETS);
if (which === "every") {
  const all: Record<string, Game> = {};
  for (const d of ["wide", "puz"])
    for (const f of readdirSync(`${process.env.SHAPES}/${d}`).filter((n) => n.endsWith(".json"))) {
      const t = f.slice(0, -5);
      const w = JSON.parse(readFileSync(`${process.env.SHAPES}/${d}/${f}`, "utf8")).world as
        number[] | null;
      all[t] ??= {
        ...(R3[t] ?? R3.fillomino!),
        ratio: d === "wide" && w?.[0] && w[0] < w[1]! ? w[0] / w[1]! : 760 / 1040,
        keys: keysOf(t),
      };
    }
  for (const t of ["fivehands", "rally"])
    all[t] = { ...R3.divide!, ratio: 390 / 792, keys: keysOf(t) };
  await shoot(all, out, sizes, process.env.ONLY ?? Object.keys(all).join(), {
    pictures: !!process.env.ONLY,
  });
} else
  await shoot(
    G,
    out,
    sizes,
    which === "shown" ? PAIRS.flatMap((p) => [p[1], p[2]]).join() : which,
    crowd ? { crowd: true, name: "-crowd" } : {},
  );
