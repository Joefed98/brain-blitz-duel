/**
 * Scripted players for Practice without a clock (no-clock-grade-check, no-clock-server-check, the no-clock screens): a
 * solve of any of the 47 puzzles, the same solve taken as slowly as asked, and one that wanders for a thousand moves
 * first. Dev and check use only: the app never holds a solution or this file.
 */
import { encodeFlowPaths } from "../src/lib/duel/flow";
import { encodeMazeTrail } from "../src/lib/duel/depth/labyrinth";
import { gateNextOpen, joinGateTimes, mazeGatesOf } from "../src/lib/duel/mazeGates";
import { mazeKeyTour, mazeKeysOf } from "../src/lib/duel/mazeKeys";
import { mazeColsOf } from "../src/lib/duel/maze";
import { decodePushSolution, encodePushLog, pushShutters, pushStep, walkPushSolution } from "../src/lib/duel/push";
import { withLongRound } from "../src/lib/duel/longRound";
import { TIMELINE_MARK } from "../src/lib/duel/standard/timeline";
import { encodeTileGrid, tileGridSize } from "../src/lib/duel/tileGrid";
import type { PuzzleData } from "../src/lib/duel/types";
import { SLIDER_PLAY_BANK } from "../src/lib/duel/wordPlay/sliderBank.server";
import { perfectAnswer } from "./rated-play-answers";

/** A maze walked through its keys to the flag, setting off at `from` ms and entering each gate when it opens. */
function mazeSolve(p: Extract<PuzzleData, { type: "maze" }>, from: number, wander: number[] = []): string {
  const cols = mazeColsOf(p);
  const keys = mazeKeysOf(p);
  const route = [...wander, ...(keys.length ? mazeKeyTour(p.cells, cols, p.start, keys, p.exit) : p.solution!)];
  const gates = new Map(mazeGatesOf(p).map((g) => [g.cell, g]));
  const step = p.play?.stepMs ?? 125;
  const times: number[] = [];
  let t = from;
  for (const cell of route.slice(1)) {
    t += step;
    const gate = gates.get(cell);
    if (gate) times.push((t = gateNextOpen(gate, t)));
  }
  // The phone keeps a no-clock round's whole trail (longRound.ts); a shorter one is the same either way.
  return joinGateTimes(withLongRound(true, () => encodeMazeTrail(route, cols)), times);
}

/** A full solve of a dealt puzzle (its sealed half included), at a scripted player's own quick pace. */
export function noClockSolve(p: PuzzleData): string {
  if (p.type === "flow") return encodeFlowPaths(p.solution!);
  if (p.type === "tilegrid") return encodeTileGrid(p.solution!, tileGridSize(p));
  if (p.type === "maze") return mazeSolve(p, 2_000);
  // The dealt solution walked, not the fairness kit's search (it gives up on a few Expert floors).
  if (p.type === "push") return encodePushLog(walkPushSolution(p.walls, p.pusher, p.crates, decodePushSolution(p.solution!), pushShutters(p)));
  if (p.type === "wordslide") {
    const words = p.words!.join(" ");
    const entry = Object.values(SLIDER_PLAY_BANK).flat().find((e) => e[1] === words && e[0].replace(/[^A-Z]/gi, "").toUpperCase() === p.grid.join("").toUpperCase()) ?? Object.values(SLIDER_PLAY_BANK).flat().find((e) => e[1] === words);
    if (entry) return entry[3];
  }
  const answer = perfectAnswer(p);
  if (!answer) throw new Error(`no scripted solve for ${p.type}`);
  // blueprintRev 3 (26 Dec 2026) keeps a match the moment it stands, so the solve is the last cube, not a Check after it.
  if (p.type === "blueprint" && (p.blueprintRev ?? 0) >= 3) return answer.replace(/,c@\d+$/, "");
  return answer;
}

/** Every time an answer carries, pushed along so that its last move lands at `lastMs`. */
export function slowed(p: PuzzleData, answer: string, lastMs: number): string {
  if (p.type === "maze") return mazeSolve(p, lastMs);
  const at = answer.lastIndexOf(TIMELINE_MARK);
  if (at >= 0) {
    const entries = JSON.parse(answer.slice(at + TIMELINE_MARK.length)) as [number, ...unknown[]][];
    const k = lastMs / Math.max(1, entries.reduce((n, e) => n + e[0], 0));
    return answer.slice(0, at) + TIMELINE_MARK + JSON.stringify(entries.map(([t, ...rest]) => [Math.round(t * k), ...rest]));
  }
  if (p.type === "pipes") {
    const [sides, log] = answer.split("~") as [string, string];
    const events = log.split(",").map((e) => /^([0-9a-z]+?)([!*]|[+-][0-9a-z]+)$/.exec(e)!);
    const total = events.reduce((n, e) => n + parseInt(e[1]!, 36), 0);
    return `${sides}~${events.map((e) => `${Math.round((parseInt(e[1]!, 36) * lastMs) / total).toString(36)}${e[2]}`).join(",")}`;
  }
  const time = p.type === "balltrack" || p.type === "rings" ? /\.(\d+)/g : /@(\d+)/g;
  const times = [...answer.matchAll(time)].map((m) => Number(m[1]));
  if (!times.length || p.type === "blockparty") return answer;
  const k = lastMs / Math.max(1, times[times.length - 1]!);
  return answer.replace(time, (m, t: string) => `${m[0]}${Math.round(Number(t) * k)}`);
}

/** The same solve given up part way: never a finish, however long the clock. */
export function unfinished(p: PuzzleData, answer: string): string {
  const body = answer.split(TIMELINE_MARK)[0]!;
  const half = (parts: string[], sep: string, keep = Math.floor(parts.length / 2)) => parts.slice(0, keep).join(sep);
  switch (p.type) {
    case "wordsmith":
    case "wordhunt":
    case "trio":
      // Any one word or trio is short of the goal at every level.
      return half(body.split(","), ",", 1);
    case "maze":
      return body.slice(0, Math.floor(p.solution!.length / 2));
    case "codebreaker":
      return "cb1:";
    case "safe":
      return body.split("T")[0]!;
    case "pipes": {
      const log = body.split("~")[1]!;
      return `${"0".repeat(p.tiles.length)}~${half(log.split(","), ",")}`;
    }
    case "tilegrid":
      return body.slice(0, Math.floor(body.length / 2)).padEnd(body.length, ".");
    case "flow":
      return body.split("|").map((path, i) => (i ? path : "")).join("|");
    case "blockparty":
    case "target":
      return half(body.split(";"), ";");
    case "trail":
      return half(body.split("."), ".");
    case "sudoku":
    case "kakuro":
    case "fillomino":
    case "bridges":
    case "fences":
    case "queens":
      return body.slice(0, Math.floor(body.length / 2)).padEnd(body.length, "0");
    case "push":
    case "iceslide":
    case "gravity":
      return body.slice(0, Math.floor(body.length / 2));
    default:
      return half(body.split(","), ",");
  }
}

/** The puzzles whose answer is a list of moves, so a player who wanders long enough can reach its cap. */
export const WANDERS = ["tower", "tubes", "rings", "untangle", "balltrack", "trio", "pipes", "push", "wordslide", "blueprint", "roundtrip", "unblock", "iceslide", "gravity", "laser", "maze", "letterwheel"] as const;

/** `moves` moves there and back, then the solve: what an hour of trying things out sends. */
export function wandered(p: PuzzleData, answer: string, moves: number): string {
  const body = answer.split(TIMELINE_MARK)[0]!;
  const pairs = Math.ceil(moves / 2);
  const many = (one: string, sep = ",") => Array.from({ length: pairs }, () => one).join(sep);
  /** Timed logs: two moves a pair, 400 ms apart, then the solve's own moves after them. */
  const timed = (prefix: string, two: [string, string], mark: string, tail: string) => {
    const wander = Array.from({ length: pairs * 2 }, (_, i) => `${two[i % 2]}${mark}${(i + 1) * 400}`);
    const shift = pairs * 800 + 1_000;
    const re = mark === "@" ? /@(\d+)/g : /\.(\d+)/g;
    return `${prefix}${wander.join(",")},${tail.replace(re, (_, t: string) => `${mark}${Number(t) + shift}`)}`;
  };
  switch (p.type) {
    case "tower": {
      const [from, to] = body.split(",")[0]!.split(">");
      return `${many(`${from}>${to},${to}>${from}`)},${body}`;
    }
    case "tubes":
      return `${many(`${body.split(",")[0]},u`)},${body}`;
    case "unblock": {
      const id = body.split(",")[0]!.split(":")[0]!;
      return `${many(`${body.split(",")[0]},${id}:${homeOf(p, Number(id))}`)},${body}`;
    }
    case "wordslide":
      return `${many("r0+,r0-")},${body}`;
    case "push": {
      // pushRev 6 (26 Dec 2026): an Undo takes back the last push, so a walking step is walked back instead.
      const walks = (p.pushRev ?? 0) >= 6 && !p.crates.includes(pushStep(p.pusher, body[0] as "U" | "D" | "L" | "R") ?? -1);
      return many(`${body[0]}${walks ? { U: "D", D: "U", L: "R", R: "L" }[body[0]!] : "Z"}`, "") + body;
    }
    case "iceslide":
    case "gravity":
      return many(`${body[0]}X`, "") + body;
    case "rings":
      return timed("", [body.split(".")[0]!, "u"], ".", body);
    case "balltrack": {
      const first = /t\d+/.exec(body)![0];
      return timed("", [first, first], ".", body);
    }
    case "untangle":
      return timed("ut1:", [body.slice(4).split("@")[0]!, "u"], "@", body.slice(4));
    case "blueprint":
      return timed("bp1:", ["+0", "-0"], "@", body.slice(4));
    case "roundtrip":
      return timed("rt1:", [body.slice(4).split("@")[0]!, "u"], "@", body.slice(4));
    case "laser":
      // Its first glass put down and taken away again.
      return timed("alog1:", [body.slice(6).split("@")[0]!, `x${/^p(\d+)/.exec(body.slice(6))![1]}`], "@", body.slice(6));
    case "trio": {
      // A trio already claimed is a wrong claim every time after; each stands well clear of its short lock.
      const [first, ...rest] = body.slice(5).split(",");
      const slots = first!.split("@")[0]!;
      const wander = Array.from({ length: moves }, (_, i) => `${wrongTrio(slots)}@${(i + 1) * 5_000}`);
      return `log1:${wander.join(",")},${[first!, ...rest].map((c) => c.replace(/@(\d+)/, (_, t: string) => `@${Number(t) + moves * 5_000 + 10_000}`)).join(",")}`;
    }
    case "pipes": {
      const [sides, log] = body.split("~") as [string, string];
      return `${sides}~${many("b4+0,b4-0")},${log}`;
    }
    case "maze": {
      const [a, b] = p.solution!;
      return mazeSolve(p, moves * (p.play?.stepMs ?? 125) + 5_000, Array.from({ length: pairs }, () => [a!, b!]).flat());
    }
    case "letterwheel":
      return `${many("ZZZ,ZZZZ")},${body}`;
    default:
      return answer;
  }
}

function homeOf(p: Extract<PuzzleData, { type: "unblock" }>, id: number): number {
  const car = p.vehicles.find((v) => v.id === id)!;
  return car.axis === "h" ? car.col : car.row;
}
/** Three cards that are not the claimed trio (one swapped for its neighbour). */
function wrongTrio(slots: string): string {
  const [a, b, c] = slots.split(".").map(Number) as [number, number, number];
  let d = 0;
  while (d === a || d === b || d === c) d++;
  return [a, b, d].sort((x, y) => x - y).join(".");
}
