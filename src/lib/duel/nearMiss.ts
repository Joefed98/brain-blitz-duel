import { roundMaxFor } from "./roundMax";
import type { PuzzleType } from "./types";
import { WORDFALL_BANDS_FULL_POINTS, WORDFALL_REV_BANDS } from "@/lib/arcade/wordfall";

/**
 * A near miss's line and its gap: `left` of `total` to go (`total` null where the stored facts
 * don't say), `measure` when the gap is a distance, time or points rather than a count of things.
 */
export interface NearMissInfo {
  line: string;
  left: number;
  total: number | null;
  measure: boolean;
}

/** Display only: no replay, grading, defaults for missing facts, or stored writes. */
export function nearMiss(
  type: PuzzleType,
  extra: Record<string, unknown> | null | undefined,
): string | null {
  return nearMissInfo(type, extra)?.line ?? null;
}

/**
 * Whether a near miss is genuinely close (18 Oct 2026, the So Close award; podiumAwards.ts): one
 * thing left to do, or (with a known total) at most CLOSE_SHARE of it left; a distance, time or
 * points gap needs at most CLOSE_MEASURE_SHARE of the way left. Results lines are unchanged.
 */
export const CLOSE_SHARE = 0.2;
export const CLOSE_MEASURE_SHARE = 0.1;
export function isGenuinelyClose(info: NearMissInfo | null): boolean {
  if (!info || !(info.left > 0)) return false;
  if (info.measure) return info.total !== null && info.total > 0 && info.left / info.total <= CLOSE_MEASURE_SHARE;
  if (info.left <= 1) return true;
  return info.total !== null && info.total > 0 && info.left / info.total <= CLOSE_SHARE;
}

export function nearMissInfo(
  type: PuzzleType,
  extra: Record<string, unknown> | null | undefined,
): NearMissInfo | null {
  if (!extra) return null;
  const number = (key: string) =>
    typeof extra[key] === "number" && Number.isFinite(extra[key]) ? (extra[key] as number) : null;
  // "7 left to pot", "3 barriers left to pass" (3 Nov 2026: never "N from the end").
  const remaining = (key: string, total: number | null, noun: string, verb = "go") => {
    const count = number(key);
    if (count === null || total === null || total <= 0 || count < 0 || count >= total) return null;
    const left = Math.ceil(total - count);
    const things = noun ? ` ${noun}${left === 1 ? "" : "s"}` : "";
    return info(`${left}${things} left to ${verb}`, left, total);
  };
  const info = (line: string, left: number, total: number | null, measure = false): NearMissInfo => ({ line, left, total, measure });
  switch (type) {
    case "hover":
      return remaining("gates", number("totalGates"), "barrier", "pass");
    // Orbit: no near-miss line (4 Nov 2026: "40 planets left to reach" beside "0 of 40 planets and 15/16 of the next";
    // its Planets row says exactly how far the run got).
    case "swing": {
      // swingRev 15+ (the swinging course, ~790 m) scores by stretches, not metres.
      // swingRev 17: none (the Action overhaul, 15 Nov 2026): the course line already says "44 of 51 stretches", the
      // one count the HUD shows; a second "7 stretches left to clear" beside "85 % of the course" read as two counts.
      if ((number("swingRev") ?? 0) >= 17) return null; // (21, the race, too: its share of the course and its time say it.)
      if ((number("swingRev") ?? 0) >= 15) {
        const sections = number("sections"),
          total = number("sectionTotal");
        if (sections === null || total === null || total <= 0 || sections < 0 || sections >= total) return null;
        const left = total - sections;
        return info(`${left} stretch${left === 1 ? "" : "es"} left to clear`, left, total);
      }
      const metres = number("metres");
      return metres !== null && metres >= 0 && metres < 500
        ? info(`${Math.ceil(500 - metres)} m short of the finish`, 500 - metres, 500, true)
        : null;
    }
    case "inkbridge": {
      const levels = number("levels"),
        total = number("total");
      return levels !== null && total !== null && total > 0 && levels >= 0 && levels < total
        ? info(`Reached level ${levels + 1} of ${total}`, total - levels, total)
        : null;
    }
    case "snip": {
      const eaten = number("eaten"),
        level = number("levels");
      if (eaten === null || eaten < 0 || eaten >= 10 || level === null || level < 0) return null;
      return level < 10 ? info(`Level ${level + 1} of 10`, 10 - level, 10) : info(`${eaten} of 10 apples collected`, 10 - eaten, 10);
    }
    case "bintoss":
      return remaining("baskets", 10, "bucket", "land");
    case "minigolf":
      return remaining("holed", 5, "hole", "play");
    case "pool":
      return remaining("spots", 7, "", "pot");
    // Curl Champ: no near-miss line (4 Nov 2026: "4 stones left to land" after all eight were thrown; onButton counts
    // stones that ended on the button, not throws left).
    // Tilt: the run's own maze count (4 Dec 2026: a three-maze 200 read "1 maze left to finish"). A level run stores it;
    // a Normal run's count is its stamp's: three on tiltRev 8, 9 and 13, four on the rest.
    case "tilt": {
      const rev = number("tiltRev");
      return remaining("mazes", number("totalMazes") ?? (rev === 8 || rev === 9 || rev === 13 ? 3 : 4), "maze", "finish");
    }
    case "balltrack": {
      // btRev 11 (the Logic puzzle, comebacks build 2): the marbles its best Go left astray.
      if (number("btl") === 1) return remaining("bestHome", number("marbles"), "marble", "bring home");
      // btRev 7+ drops 36 marbles (earlier courses 30): the stored reveal's axis holds the run's own count.
      const axis = (extra["reveal"] as { axis?: { max?: unknown } } | undefined)?.axis?.max;
      return remaining("home", typeof axis === "number" && axis > 0 ? axis : 30, "marble", "bring home");
    }
    case "wordfall": {
      const points = number("points"),
        // wordfallRev 3 (score bands): par scores about 100; the maximum (150) takes WORDFALL_BANDS_FULL_POINTS.
        par = (number("wordfallRev") ?? 1) >= WORDFALL_REV_BANDS ? WORDFALL_BANDS_FULL_POINTS : number("par");
      if (points === null || par === null || par <= 0 || points < 0 || points >= par) return null;
      const left = par - points;
      return info(`${left} word point${left === 1 ? "" : "s"} short of ${roundMaxFor("wordfall")}`, left, par, true);
    }
    case "tendrop":
      return remaining("cleared", number("targets") ?? 10, "target", "clear");
    case "wavefront":
      // wavRev 19: all five waves cleared leaves the mothership, whose hits are its level's.
      if (extra["mothershipOf"] !== undefined && number("wavesCleared") === 5) return remaining("mothership", number("mothershipOf"), "mothership hit", "land");
      // wavRev 2: all five waves cleared leaves the boss.
      if (extra["wavRev"] !== undefined && number("wavesCleared") === 5) return extra["bossKilled"] ? null : remaining("bossHits", 36, "boss hit", "land");
      return remaining("wavesCleared", 5, "wave", "clear");
    case "flip": {
      // flipRev 19 (the lava sprint): how much of the cave was still to run.
      const way = number("way");
      if (way !== null) return extra["finished"] !== true && way > 0 && way < 100 ? info(`${100 - way}% of the cave left`, 100 - way, 100, true) : null;
      const seconds = number("survivedSeconds");
      return extra["survived"] !== true && seconds !== null && seconds >= 0 && seconds < 60
        ? info(`${(60 - seconds).toFixed(1)} s short of the finish`, 60 - seconds, 60, true)
        : null;
    }
    case "clayshoot":
      // clayRev 4's empty shots and their cost show only in their own reveal rows (storedCostRows).
      return remaining("hits", number("total"), "clay", "hit");
    case "bullseye":
      return extra["finished"] === true ? null : (number("bullRev") ?? 0) >= 10 ? remaining("arrows", 10, "arrow", "shoot") : remaining("arrows", 10, "dart", "throw");
    case "breaker": {
      // brkRev 11+ (the standard): every brick the wall dealt, gold included.
      const all = number("bricksAll"),
        broken = number("bricks");
      const left = all !== null && broken !== null ? all - broken : number("bricksLeft");
      return extra["cleared"] !== true && left !== null && left > 0
        ? info(`${left} brick${left === 1 ? "" : "s"} left to clear`, left, null)
        : null;
    }
    case "measure":
      return remaining("solved", 4, "puzzle", "solve");
    case "checkout": {
      const solved = number("solved");
      // checkoutRev 5: targets, as many as the round has.
      const targets = number("targets");
      if (targets !== null) return remaining("solved", targets, "target", "check out");
      return solved !== null && solved >= 0 && solved < 5
        ? info(`${5 - solved} board${5 - solved === 1 ? "" : "s"} short of all five`, 5 - solved, 5)
        : null;
    }
    case "numline":
      // ballparkRev 3 stores the names too: of its 15 marks, eight are placed and seven named.
      return number("named") !== null ? remaining("placed", 15, "mark", "make") : remaining("placed", 15, "number", "place");
    case "bubble": {
      // The standard's runs (bubbleRev 11+, which store chests) count the reef as the Bubbles cleared row does: the dealt
      // reef less the larger of its net shrink and a quarter of the bubbles burst or dropped (bubStdCleared,
      // BUB_V9_CREDIT_PER 4). 4 Dec 2026: "88 bubbles left to clear" beside "8 of 86 bubbles", the reef having grown.
      const start = number("startCount");
      // bubbleRev 16 (coral roots): the reef's own bubbles still up, as the sim counts them.
      const reefLeft = number("reefLeft");
      if (reefLeft !== null) return extra["cleared"] !== true && reefLeft > 0 ? info(`${reefLeft} bubble${reefLeft === 1 ? "" : "s"} left to clear`, reefLeft, start) : null;
      if (extra["chests"] !== undefined && start !== null && start > 0) {
        const net = Math.max(0, Math.min(start, start - (number("bubblesLeft") ?? start)));
        const burst = Math.max(0, Math.min(start, Math.floor(((number("popped") ?? 0) + (number("dropped") ?? 0)) / 4)));
        const left = start - Math.max(net, burst);
        return extra["cleared"] !== true && left > 0 ? info(`${left} bubble${left === 1 ? "" : "s"} left to clear`, left, start) : null;
      }
      const left = number("bubblesLeft");
      return extra["cleared"] !== true && left !== null && left > 0
        ? info(`${left} bubble${left === 1 ? "" : "s"} left to clear`, left, null)
        : null;
    }
    case "strikeout":
      return extra["done"] === true ? null : remaining("solvedRows", 5, "word", "solve");
    case "codeword":
      return extra["solved"] === true ? null : remaining("correct", number("hidden"), "letter", "crack");
    case "swapword": {
      const left = number("tilesLeft");
      return extra["solved"] !== true && left !== null && left > 0
        ? info(`${left} tile${left === 1 ? "" : "s"} from solved`, left, null)
        : null;
    }
    default:
      return null;
  }
}
