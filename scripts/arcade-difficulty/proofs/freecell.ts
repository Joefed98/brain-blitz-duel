import { readFileSync } from "node:fs";
import { FC_INPUT_MOVE, FC_REV_COSTS, FC_REV_REACH, FC_V9_SPEED_S, FC_CHECKPOINT_INTERVAL, fcCheckpoint, fcV8Bank, freecellV8Game, type FcState } from "../../../src/lib/arcade/cards/freecell";
import { encodeFreecellRun } from "../../../src/lib/duel/cards";
import { driveEvents } from "../../arcade-skill-bands/bot";
import { dealtWith, type Proof } from "../proof";

const read = (file: string) => JSON.parse(readFileSync(new URL(`../../fixtures/${file}`, import.meta.url), "utf8"));
const own = read("freecell-solutions-v9.json") as Record<"easy" | "normal" | "expert", string[]>;
const hard = read("freecell-solutions-v4.json") as string[];

/** Every deal's stored line: the fewest moves the solver found, its last move inside the time that pays speed in full. */
export const proof: Proof = {
  type: "freecell",
  field: "freecellRev",
  rev: FC_REV_REACH,
  before: FC_REV_COSTS,
  count: (level) => fcV8Bank(level, FC_REV_REACH).length,
  win: (level, n) => {
    const line = (level === "hard" ? hard : own[level])[n]!.split(",").map((m) => m.split(":").map(Number));
    const game = freecellV8Game(level, FC_REV_REACH);
    const gap = Math.floor((FC_V9_SPEED_S[level][0] * 60) / (line.length + 1));
    let k = 0;
    const { events } = driveEvents<FcState>(game, (_s, t) => {
      const m = t >= gap * (k + 1) ? line[k] : undefined;
      if (!m) return null;
      k++;
      return { k: FC_INPUT_MOVE, a: m[0]!, b: m[1]!, c: m[2]!, d: 0 };
    }, game.init(n));
    let s = game.init(n) as FcState;
    const at = new Map(events.map((e) => [e.t, e]));
    const checkpoints = [];
    while (!game.isOver(s)) {
      s = game.step(s, at.get(s.tick + 1) ?? null);
      if (s.tick % FC_CHECKPOINT_INTERVAL === 0) checkpoints.push(fcCheckpoint(s));
    }
    return { puzzle: dealtWith("freecell", level, { seed: n }), raw: encodeFreecellRun({ seed: n, claimedScore: game.score(s), events, endTick: s.tick, checkpoints }) };
  },
  holds: (level, p) => p.seed >= 0 && p.seed < fcV8Bank(level, FC_REV_REACH).length,
};
