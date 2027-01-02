/** Every signed screen of the TV game show, as the room that would put it on a television: for the compare sheets and the check. */
import { castOf, type Shot } from "./cast";

export interface Scene {
  id: string;
  /** The signed sheet it is put beside; null: nothing was drawn for it. */
  sheet: string | null;
  title: string;
  shot: Shot;
  /** What the line says of the round's live points, or of a puzzle. */
  live?: "early" | "late" | "far" | "climb";
  /** The round winner's run is there. */
  run?: boolean;
  /** What the TV is shown first, so that its pictures are made, and what says they are. */
  after?: { shot: Partial<Shot>; until: string; /** Then the screen's own first moment, which it is there for. */ from?: number };
  /** What must be on the screen for the picture to be of the right moment. */
  beat: string;
}

const out = (n: number) => ["priya", "nkechi", "hana", "lu"].slice(0, n <= 4 ? 1 : n <= 8 ? 2 : 4);
const home = (n: number) => ["sam", "jo", "nkechi", "hana", "dev", "lu"].slice(0, n <= 4 ? 1 : n <= 8 ? 3 : 6);
const solved = (n: number) => ["priya", "freya", "hana"].slice(0, n <= 4 ? 1 : n <= 8 ? 2 : 3);
const late = (n: number) => (n <= 4 ? ["kit"] : n <= 8 ? ["jo"] : ["bart", "lu", "oskar"]);
const LATE = 30_000;

export const SCENES: Scene[] = [
  ...([4, 8, 16] as const).flatMap((n): Scene[] => [
    { id: `lobby${n}`, sheet: `key/lobby${n}`, title: `The lobby, ${n} players`, beat: "lobby", shot: { players: n, status: "waiting", phase: "starting", ready: castOf(n).filter((id) => !late(n).includes(id)) } },
    { id: `line${n}`, sheet: `key/line${n}`, title: `The line-up, ${n} players`, beat: "lineup", shot: { players: n, phase: "starting", round: 1, at: LATE } },
    { id: `live${n}`, sheet: `key/live${n}`, title: `Live round, ${n} players`, beat: "live", live: "early", shot: { players: n, leaves: 19_900 } },
    { id: `puz${n}`, sheet: `key/puz${n}`, title: `A puzzle, ${n} players`, beat: "live", live: "far", shot: { players: n, round: 4, leaves: 52_900, done: solved(n) } },
    { id: `last${n}`, sheet: `key/last${n}`, title: `Last ten seconds, ${n} players`, beat: "live", live: "late", shot: { players: n, leaves: 7_900, done: out(n) } },
    { id: `reveal${n}`, sheet: `key/reveal${n}`, title: `The round board, ${n} players`, beat: "board", run: true, shot: { players: n, phase: "result", at: 1_500 } },
    { id: `stand${n}`, sheet: `key/stand${n}`, title: `Standings, ${n} players`, beat: "standings", shot: { players: n, phase: "standings", at: 5_000 } },
    { id: `final${n}`, sheet: `key/final${n}`, title: `The dark final, ${n} players`, beat: "live", shot: { players: n, round: 6, leaves: 41_900, done: home(n) } },
    { id: `win${n}`, sheet: `key/win${n}`, title: `The winner, ${n} players`, beat: "winner", shot: { players: n, phase: "winner_reveal", round: 6, at: LATE } },
  ]),
  ...([8, 16] as const).map((n): Scene => ({ id: `climb${n}`, sheet: n === 8 ? "frames/05-moment" : null, title: `Somebody brilliant, ${n} players`, beat: "live", live: "climb", shot: { players: n, leaves: 30_000 } })),
  { id: "best8", sheet: "frames/08-best-moment", title: "The best moment", beat: "board", run: true, after: { shot: { phase: "reveal", at: 16_000 }, until: "[data-tv-best-made]", from: 100 }, shot: { players: 8, rounds: 8, phase: "result", at: 2_900 } },
  ...([1, 2, 3] as const).map((n): Scene => ({ id: `int${n}`, sheet: `extras/int${n}`, title: `The interval, award ${n}`, beat: "interval", run: true, after: { shot: { at: n === 1 ? 5_000 : 8_100 + (n - 2) * 3_200 }, until: `[data-tv-award-made="${n}"]` }, shot: { players: 8, rounds: 10, phase: "standings", at: 8_000 + (n - 1) * 3_200 + 300, categories: ["pace:1", "moments:1", "interval:1"] } })),
  { id: "title", sheet: "frames/03-title", title: "The round title", beat: "intro", shot: { players: 8, phase: "intro", at: LATE } },
  { id: "category", sheet: null, title: "The round’s category", beat: "title", shot: { players: 8, phase: "round_title", at: 2_500 } },
  { id: "over8", sheet: null, title: "The answers, on the phones", beat: "over", live: "late", shot: { players: 8, phase: "reveal", at: 3_000 } },
  { id: "lanes8", sheet: null, title: "The race lanes", beat: "lanes", live: "late", shot: { players: 8, phase: "reveal", at: 16_000 } },
  { id: "lead8", sheet: null, title: "The lead changes", beat: "lead", shot: { players: 8, phase: "standings", at: 100, scores: (id, r) => (id === "ali" && r === 5 ? 200 : id === "priya" ? (r === 5 ? 20 : 130) : 120) } },
  { id: "held8", sheet: null, title: "Scores are in", beat: "held", shot: { players: 8, phase: "result", round: 6, at: 2_000 } },
  { id: "drum8", sheet: null, title: "The winner, before the name", beat: "winner", shot: { players: 8, phase: "winner_reveal", round: 6, at: 5_600 } },
  ...([2, 6] as const).flatMap((n): Scene[] => [
    { id: `lobby${n}`, sheet: null, title: `The lobby, ${n} players`, beat: "lobby", shot: { players: n, status: "waiting", phase: "starting" } },
    { id: `line${n}`, sheet: null, title: `The line-up, ${n} players`, beat: "lineup", shot: { players: n, phase: "starting", round: 1, at: LATE } },
    { id: `live${n}`, sheet: null, title: `Live round, ${n} players`, beat: "live", live: "early", shot: { players: n, leaves: 19_900 } },
    { id: `stand${n}`, sheet: null, title: `Standings, ${n} players`, beat: "standings", shot: { players: n, phase: "standings", at: 5_000 } },
    { id: `win${n}`, sheet: null, title: `The winner, ${n} players`, beat: "winner", shot: { players: n, phase: "winner_reveal", round: 6, at: LATE } },
  ]),
];
