/**
 * tv-show-check (docs/live/tv-show.md): the TV game show's rules, with no browser and no database.
 *
 *  1. Off in the repo, and nothing asks the database a question for it. One build flag turns it on, and nothing else with it;
 *     then the database's door decides, room by room: only the rooms of a host on its list.
 *  2. The pace is the room's: every screen starts and ends by the room's own clock, and none is longer than its phase.
 *  3. Before a round has ended the TV is told none of its stored scores, and never any in a last round or a match of two.
 *  4. Live points: a finished player's are kept, a new round has none of the last one's.
 *  5. A room that counts places: the round's points alone in play, the points for places only at the standings.
 *  6. What the Captain says is true for 1, 2 and 16, level or not, and when nobody scores.
 *  7. Anything the show has no screen for is the TV as it was.
 *  8. Who is ready in the lobby: counted only once somebody has said, and asked of nobody in a room without the show.
 *  9. Points at risk: an outline over the block and never a number, and none for somebody who has finished.
 * 10. Somebody brilliant: a climb of two places or a new leader that lasts, five seconds, twice a round at most, apart, and
 *     never in a small room, the last ten or for a TV that has only just come.
 * 11. The Captain's own lines: written ones only, without a name or a number, none twice until its pool is empty, never two
 *     within 20 seconds nor six in a round, and none for a moment that has gone by.
 * 12. Live pictures: only of the games where a moment can be past for everybody, and no piece of a run before it is. Whoever
 *     says nothing holds them all back; a finished or reloaded player has none; a TV that comes late has what has gone.
 * 13. What stands in the frames: nobody's until it is ready, each for its time, and played at its own pace.
 *
 *   bun scripts/tv-show-check.ts
 */
import { readFileSync } from "node:fs";
import { TV_SHOW_ENABLED } from "../src/config/tvShowConfig";
import { answerRevealMs, leadChange, PACE_ANSWER_MS, PACE_OVERALL_MS, PACE_ROOM_VIEW_MS, PACE_ROUND_MS, PACE_TITLE_MS } from "../src/lib/duel/momentTimings";
import { placingPoints } from "../src/lib/duel/scoringMode";
import { LANE_COUNT_MS } from "../src/lib/duel/raceLanes";
import { roomHasShow } from "../src/lib/tv/show/door.server";
import { boardLanding, boardOf, contextOf, factOf, LANES_FROM_MS, lockScores, nowOf, showDraws, STAND, winsLine, type Locked, type ShowView } from "../src/lib/tv/show/model";
import { CaptainLines, LINE, lineAsk, linesFor, type Pool } from "../src/lib/tv/show/captain";
import { chartRows, CLIMB, cutFact, RoundWatch, type Cut } from "../src/lib/tv/show/watch";
import { lobbyReady } from "../src/lib/duel/roomFlow";
import { checker, same } from "./live-field-prove";
import { HOSTS_SWITCHES } from "./live-hosts/plugin";
import { TEST_SWITCHES } from "./test-address/config";
import { HeldRuns } from "../src/lib/live/show/heldRuns";
import { readShowClient } from "../src/lib/live/show/host";
import { nextPieces } from "../src/lib/live/show/pieces";
import { PICTURED_GAMES, pictureKind, placeIn } from "../src/lib/live/show/pictured";
import { SHOW_PIECE_CHARS } from "../src/lib/live/show/protocol";
import { LATE_TICKS, PICTURE_MS, PictureDesk, pictureBox, pictureCount, playOn, STUCK_MS, wanted } from "../src/lib/tv/show/pictures";
import { puzzleFor } from "./arcade-viewport-lib";
import { castOf, liveOf, shotView, type Shot } from "./tv-show/cast";
import { logAt, storedRun } from "./tv-show/runs";
import { TV_SHOW_FILE, tvShowPlugin, tvShowSource } from "./tv-show/plugin";

const check = checker("tv-show-check");
const read = (file: string) => readFileSync(file, "utf8");
const NONE: Locked = new Map();
const show = (shot: Shot): ShowView => shotView(shot) as ShowView;
const at = (v: ShowView, ms: number) => nowOf(v, v.phaseStartedAtMs! + ms);
const board = (v: ShowView, ms: number, locked: Locked = NONE, left: number | null = null) => boardOf(v, at(v, ms), locked, {}, false, left);
const says = (v: ShowView, ms: number, locked: Locked = NONE, left: number | null = null) => factOf(v, at(v, ms), v.status === "in_progress" ? board(v, ms, locked, left) : null, left);

/* 1. The switch and the door */
check(TV_SHOW_ENABLED === false && read(TV_SHOW_FILE).includes("export const TV_SHOW_ENABLED: boolean = false;"), "off in the repo");
let asked = 0;
const database = new Proxy({}, { get: () => { asked++; throw new Error("asked"); } });
check((await roomHasShow(database as never, "r", 1, "host")) === false && asked === 0, "off: the database is asked nothing for it");
const built = tvShowSource(read(TV_SHOW_FILE));
check(built === read(TV_SHOW_FILE).replace("boolean = false;", "boolean = true;"), "the build flag changes that one word");
let refused = false;
try { tvShowSource("export const OTHER = 1;"); } catch { refused = true; }
check(refused && tvShowPlugin(false) === false && /tvShowPlugin\(process\.env\["JOULZ_TV_SHOW"\] === "1"\)/.test(read("vite.config.ts")), "no build gets it unasked, and none is half made");
const plugin = tvShowPlugin(true);
check(plugin !== false && plugin.transform("x", `${process.cwd()}/src/config/liveRallyConfig.ts`) === null && !(TV_SHOW_FILE in HOSTS_SWITCHES), "it turns on nothing else, and the live rounds' flag doesn't turn it on");
check(same(TEST_SWITCHES[TV_SHOW_FILE], ["TV_SHOW_ENABLED"]), "the test address has it on");
{
  // The door module as a build with the show has it, asked about rooms with a stand-in for the database.
  const text = read("src/lib/tv/show/door.server.ts").replace(/import \{ TV_SHOW_ENABLED \}.*\n/, "const TV_SHOW_ENABLED: boolean = true;\n").replaceAll('"@/', `"${process.cwd()}/src/`);
  Bun.plugin({ name: "tv-show-on", setup: (b) => void b.module("tv-show-on", () => ({ contents: text, loader: "ts" })) });
  const probe = (await import("tv-show-on" as string).catch(() => null)) as typeof import("../src/lib/tv/show/door.server") | null;
  const db = (open: boolean, hosts: string[] | null) => ({ from: () => ({ select: () => ({ maybeSingle: async () => (hosts ? { data: { open, hosts }, error: null } : { data: null, error: { message: "gone" } }) }) }) }) as never;
  check(!!probe, "the door can be asked as a build with the show asks it");
  if (probe) {
    check((await probe.roomHasShow(db(true, ["joe"]), "a", 1, "joe")) === true, "a room of a host on the list has the show");
    check((await probe.roomHasShow(db(true, ["joe"]), "b", 1, "ann")) === false, "another host's room hasn't");
    check((await probe.roomHasShow(db(true, ["joe"]), "c", 1, null)) === false, "nor one without a host");
    check((await probe.roomHasShow(db(false, ["joe"]), "d", 1, "joe")) === false, "nor anybody's while the door is shut");
    check((await probe.roomHasShow(db(true, null), "e", 1, "joe")) === false, "nor when it can't be read");
  }
}

/* 2. The pace */
const beatsOf = (v: ShowView, until: number): [string, number][] => {
  const out: [string, number][] = [];
  for (let t = 0; t < until; t += 50) {
    const { beat } = at(v, t);
    if (out.at(-1)?.[0] !== beat) out.push([beat, t]);
  }
  return out;
};
for (const n of [2, 8, 16]) {
  const reveal = show({ players: n, phase: "reveal" });
  const duel = { selected_categories: ["pace:1", "moments:1"], current_round: 5, round_count: 6 };
  const total = reveal.phaseDueAtMs! - reveal.phaseStartedAtMs!;
  const beats = beatsOf(reveal, total);
  check(same(beats.map(([b]) => b), ["over", "lanes"]) && total - reveal.show.holdMs === PACE_ROOM_VIEW_MS && PACE_ROOM_VIEW_MS === 6_000, `${n}: the reveal, then 6 s of race lanes to the end of it (${JSON.stringify(beats)}, ${total})`);
  check(reveal.show.holdMs >= PACE_ANSWER_MS && PACE_ANSWER_MS === 8_000 && answerRevealMs(duel as never, undefined) === PACE_ANSWER_MS + PACE_ROOM_VIEW_MS, `${n}: the answer has its 8 s first`);
  check(LANES_FROM_MS + LANE_COUNT_MS < PACE_ROOM_VIEW_MS, `${n}: the lanes land in time to be read`);
  const result = show({ players: n, phase: "result" });
  check(result.phaseDueAtMs! - result.phaseStartedAtMs! === PACE_ROUND_MS && PACE_ROUND_MS === 5_000 && beatsOf(result, 5_000).length === 1, `${n}: the round board, 5 s`);
  check(boardLanding(n).done < PACE_ROUND_MS, `${n}: a board that lands by itself lands in time`);
  const standings = show({ players: n, phase: "standings" });
  const lead = standings.show.lead?.ms ?? 0;
  check(standings.phaseDueAtMs! - standings.phaseStartedAtMs! === lead + PACE_OVERALL_MS && PACE_OVERALL_MS === 8_000 && at(standings, lead).beat === "standings" && at(standings, lead).since === 0, `${n}: the overall board, 8 s after any change of lead (${lead})`);
  check(STAND.line < PACE_OVERALL_MS / 2, `${n}: and it has all been said in the first half`);
  const title = show({ players: n, phase: "round_title" });
  check(title.phaseDueAtMs! - title.phaseStartedAtMs! === PACE_TITLE_MS && PACE_TITLE_MS === 5_000, `${n}: the title, 5 s`);
  for (const phase of ["starting", "round_title", "intro", "puzzle", "reveal", "result", "standings", "winner_reveal"]) {
    const v = show({ players: n, phase });
    let steps = 0;
    for (let t = 0; t < 60_000 && steps < 200; steps++) {
      const { next } = at(v, t);
      if (next === null) break;
      if (next <= 0) steps = 999;
      t += next;
    }
    check(steps < 200, `${n}, ${phase}: the next change is always ahead, and they end`);
  }
  check(nowOf(reveal, reveal.phaseStartedAtMs! - 3_000).since === 0, `${n}: a clock that is behind shows the beginning, not less`);
}
check(typeof leadChange === "function" && show({ players: 2, phase: "result", round: 6 }).show.lanesMs === 0, "a last round has no lanes");

/* 3. What the TV is told */
for (const n of [2, 8, 16])
  for (const phase of ["round_title", "intro", "puzzle"]) {
    // Two thirds have finished with scores that can be told from any other number.
    const secret = (id: string, r: number) => (r === 5 ? 7_700 + castOf(n).indexOf(id) : 50);
    const v = show({ players: n, phase, done: castOf(n).slice(0, Math.ceil(n * 0.66)), scores: secret });
    const text = JSON.stringify(v);
    check(!/77\d\d/.test(text.replace(/\d{9,}/g, "")) && v.show.lanes === null && v.roundScores === null, `${n}, ${phase}: no stored score of the round in hand`);
    check(!/"(solution|answer|answers|secret|secrets)":/.test(text), `${n}, ${phase}: and no answer`);
  }
check(show({ players: 8, phase: "reveal" }).show.lanes?.length === 8, "once it has ended, the lanes have everybody's");
for (const phase of ["reveal", "puzzle"]) check(show({ players: 2, phase, round: 6, match: true }).show.lanes === null, `a match of two, last round, ${phase}: not told`);
check(show({ players: 2, phase: "puzzle", match: true, round: 6 }).show.dark === true, "its last round is played in the dark");

/* 4. Live points */
{
  const v = show({ players: 4, leaves: 40_000 });
  let kept = lockScores({ key: "", scores: NONE }, v, Object.fromEntries(liveOf(4)));
  const one = liveOf(4)[0]![1];
  kept = lockScores(kept, show({ players: 4, leaves: 30_000, done: [castOf(4)[0]!] }), {});
  check(kept.scores.get(1) === one, "a player who has finished keeps what the TV last heard");
  check(lockScores(kept, v, {}) === kept, "and no news changes nothing");
  check(lockScores(kept, show({ players: 4, round: 2, leaves: 40_000 }), {}).scores.size === 0, "the next round starts with none");
  const done = show({ players: 4, leaves: 30_000, done: [castOf(4)[0]!] });
  const col = boardOf(done, nowOf(done, Date.now()), kept.scores, {}, false, 30_000).columns.find((c) => c.slot === 1)!;
  check(col.home && col.gain === one, "their stack stands at it, and is marked finished");
  const late = boardOf(done, nowOf(done, Date.now()), new Map([[2, 50]]), {}, false, 30_000).columns.find((c) => c.slot === 1)!;
  check(late.home && late.gain === null, "a TV that came later marks them finished and makes up no score");
}

/* 5. Places */
for (const n of [2, 3, 4, 8, 16]) {
  const live = new Map(liveOf(n));
  const v = show({ players: n, mode: "placings", leaves: 40_000 });
  const b = boardOf(v, nowOf(v, Date.now()), live, {}, false, 40_000);
  check(b.columns.every((c) => c.total === live.get(c.slot) && c.gain === null), `places, ${n}: in play the stack is the round's live points`);
  const r = show({ players: n, mode: "placings", phase: "result" });
  check(board(r, 4_900).columns.every((c) => c.total === r.roundScores!.find((s) => s.slot === c.slot)!.score), `places, ${n}: the round board is the round's stored scores`);
  const s = show({ players: n, mode: "placings", phase: "standings" });
  const first = placingPoints(n, 1);
  check(board(s, 9_500).columns.every((c) => c.total === s.standings.find((x) => x.slot === c.slot)!.total && c.total! <= first * 5), `places, ${n}: the standings count points for places`);
  check(says(show({ players: n, mode: "placings", phase: "round_title", round: 1 }), 100) === `${first} ${first === 1 ? "point" : "points"} for first`, `places, ${n}: the prize`);
}

/* 6. The words */
const flat = (top: string[], a: number, b: number) => (id: string, r: number) => (r === 5 ? (top.includes(id) ? a : b) : 100);
const four = castOf(4);
const line = (want: string, got: string | null) => check(got === want, `it says “${want}” (${got})`);
line("84, the round’s best by 1", says(show({ players: 4, phase: "result", scores: flat([four[0]!], 84, 83) }), 4_000));
line("Two on 84, the round’s best", says(show({ players: 4, phase: "result", scores: flat(four.slice(0, 2), 84, 20) }), 4_000));
line("Four on 84, the round’s best", says(show({ players: 4, phase: "result", scores: () => 84 }), 4_000));
line("Nobody got that one", says(show({ players: 4, phase: "result", scores: () => 0 }), 4_000));
line("1 point between first and second", says(show({ players: 4, phase: "standings", scores: flat([four[0]!], 84, 83) }), 9_900));
line("Level at the top", says(show({ players: 2, phase: "standings", scores: () => 84 }), 9_900));
line("200 to play for", says(show({ players: 2, phase: "round_title", round: 1 }), 10));
line("2 in", says(show({ players: 2, status: "waiting", phase: "starting" }), 0));
line("Two players, one round, 200 points in each", says(show({ players: 2, phase: "starting", rounds: 1, round: 1 }), 3_000));
line("1 finished, 1 still running", says(show({ players: 2, done: [castOf(2)[0]!], leaves: 40_000 }), 0, new Map(liveOf(2)), 40_000));
line("Everybody’s finished", says(show({ players: 2, done: castOf(2), leaves: 40_000 }), 0, new Map(liveOf(2)), 40_000));
check(contextOf(show({ players: 4, phase: "round_title", round: 6 }), { beat: "title", since: 0, next: null }) === "The final", "the last round is called the final");
const end = (scores: Shot["scores"], n = 4) => show({ players: n, status: "finished", phase: "finished", round: 6, scores });
const won = end((id) => (id === four[0] ? 101 : 100));
check(winsLine(won) === `${won.players[0]!.name} wins` && says(won, 0) === "Won by 6", `one winner (${winsLine(won)}, ${says(won, 0)})`);
const shared = end((id) => (four.slice(0, 2).includes(id) ? 101 : 100));
check(shared.standings[0]!.position !== 1 || / draw$| wins$/.test(winsLine(shared)), `two level on everything share it or the room's tie-break settles it, as the standings have it (${winsLine(shared)}, ${says(shared, 0)})`);
check(shared.standings.filter((s) => s.position === 1).length === 2 ? says(shared, 0) === "Level on 606" : says(shared, 0) === "Level on 606, settled by the tie-break", "and the line goes with it");
for (const n of [2, 8, 16]) {
  const v = end((id) => 50 + castOf(n).indexOf(id), n);
  check(winsLine(v) === `${v.standings[0]!.name} wins` && v.standings.length === n, `${n}: the winner is the first in the stored standings`);
}

/* 7. Everything else */
const { show: _none, ...plain } = show({ players: 4 });
check(!showDraws(plain as never), "a room without the show is drawn as it was");
for (const phase of ["tiebreak", "draft", "jokers", "something_new"]) check(!showDraws({ ...show({ players: 4 }), phase } as never), `${phase}: no screen of the show, so the TV as it was`);
check(/if \(!showDraws\(view\)\) return usual;/.test(read("src/routes/tv.tsx")) && /lazy\(/.test(read("src/routes/tv.tsx")), "the TV page asks that, and fetches the show's code only for it");

/* 8. Who is ready */
{
  const eight = castOf(8);
  const lobby = (ready: string[]) => show({ players: 8, status: "waiting", phase: "starting", ready });
  line("8 in", says(lobby([]), 0));
  line("7 in, 1 to come", says(lobby(eight.filter((id) => id !== "jo")), 0));
  line("8 in, everybody’s ready", says(lobby(eight.slice(1)), 0));
  check(same(lobby(["kit"]).show.ready, [1, eight.indexOf("kit") + 1]), "the seats that have said so, and the host’s");
  check(show({ players: 8 }).show.ready === undefined, "and nothing of it once the game is on");
  check(!lobbyReady({ ready_round: 0 }) && lobbyReady({ ready_round: 1 }), "the mark is one the game itself never makes");
  const fn = read("src/lib/duel/duel.functions.ts").split("export const lobbyReadyFn")[1]!.split("\nexport const")[0]!;
  check(/TV_SHOW_ENABLED && room\.status === "waiting"/.test(fn) && /roomHasShow\(/.test(fn), "only a room with the show, in its lobby, takes it");
  check(/\.eq\("status", "active"\)\.eq\("ready_round", 0\)/.test(read("src/lib/data/players.server.ts").split("markLobbyReady")[1]!.split("\n}")[0]!), "and it is never written over a mark a game has made");
}

/* 9. Points at risk */
{
  const v = show({ players: 4, leaves: 40_000, done: [castOf(4)[0]!] });
  const live = new Map(liveOf(4));
  const b = boardOf(v, nowOf(v, Date.now()), live, {}, false, 40_000, { 1: 30, 2: 30, 3: 9_999 });
  const col = (slot: number) => b.columns.find((c) => c.slot === slot)!;
  check(col(2).risk === 30 && col(4).risk === 0, "what a player could still lose stands over their points");
  check(col(1).risk === 0, "a finished player has nothing at risk");
  check(col(3).risk === 200 - live.get(3)!, "and nobody stands higher than a round can take them");
  check(col(2).gain === live.get(2) && col(2).total === col(2).base + live.get(2)!, "their figures count none of it");
  const r = show({ players: 4, phase: "result" });
  check(boardOf(r, at(r, 4_000), live, {}, false, null, { 2: 30 }).columns.every((c) => c.risk === 0), "nor does a board of stored scores show any");
}

/* 10. Somebody brilliant */
{
  const totals = (kit: number, n = 8) => new Map(Array.from({ length: n }, (_, i): [number, number] => (i === n - 1 ? [n, kit] : [i + 1, 500 - i * 10])));
  /** A round told from its start: `kit` at each second. Returns what was cut to, and when. */
  const run = (kit: (s: number) => number, opts: { n?: number; length?: number; from?: number } = {}) => {
    const w = new RoundWatch();
    const cuts: [number, Cut][] = [];
    const length = opts.length ?? 90;
    for (let t = (opts.from ?? 0) * 1_000; t < length * 1_000; t += 250) {
      const cut = w.see({ key: "r", now: 1_000_000 + t, since: t, left: length * 1_000 - t, totals: totals(kit(t / 1_000), opts.n), best: 50 });
      if (cut && !cuts.some(([, c]) => c === cut)) cuts.push([t, cut]);
    }
    return { cuts, w };
  };
  const climb = run((s) => (s < 30 ? 400 : s < 36 ? 445 : 455));
  check(climb.cuts.length === 1 && climb.cuts[0]![1].from === 8 && climb.cuts[0]![1].to === 6 && !climb.cuts[0]![1].lead && climb.cuts[0]![0] - 36_000 <= 1_500, `two places up, and the cut within 1.5 s (${JSON.stringify(climb.cuts.map(([t, c]) => [t, c.from, c.to, c.secs]))})`);
  line("8th to 6th in 6 seconds", climb.cuts[0] ? cutFact(climb.cuts[0][1], "Kit") : null);
  const slow = run((s) => (s < 20 ? 400 : s < 40 ? 445 : 455));
  check(slow.cuts.length === 0, "two places in twenty seconds are nothing to stop for");
  const brief = run((s) => (s >= 30 && s < 30.5 ? 455 : 400));
  check(brief.cuts.length === 0, "nor is a place won and lost again at once");
  const first = run((s) => (s < 30 ? 495 : 505), { n: 8 });
  check(first.cuts.length === 1 && first.cuts[0]![1].lead && cutFact(first.cuts[0]![1], "Kit") === "Kit takes the lead", "a new leader is");
  const often = run((s) => (Math.floor(s / 12) % 2 ? 505 : 400), { length: 200 });
  check(often.cuts.length === CLIMB.most && often.cuts[1]![0] - often.cuts[0]![0] >= CLIMB.apart, `twice a round at most, 15 s apart (${often.cuts.map(([t]) => t).join(", ")})`);
  check(run((s) => (s < 76 ? 400 : 505)).cuts.length === 0, "never so late that the last ten would cut it short");
  check(run((s) => (s < 30 ? 400 : 505), { n: 4 }).cuts.length === 0, "never in a room of four or fewer");
  check(run((s) => (s < 41 ? 400 : 505), { from: 40 }).cuts.length === 0, "a TV that has just come hears everybody’s score at once, and nobody climbed");
  check(same([chartRows(8, 6), chartRows(16, 1), chartRows(16, 12), chartRows(16, 16)], [{ rows: 8, first: 1 }, { rows: 9, first: 1 }, { rows: 9, first: 8 }, { rows: 9, first: 8 }]), "the chart has everybody, or the nine places round the climber");
}

/* 11. The Captain's own lines */
{
  const pools: Pool[] = ["again", "title_vertigo", "title_final", "sixty", "lead", "climb", "reveal_vertigo", "standingsPerfect", "standingsTight", "standingsPull", "standingsFinal", "standingsClimb", "podiumComeback", "podiumLastRound", "podiumDominant", "duelLastRound", "duelClose", "duelDominant"];
  const all = pools.flatMap((p) => linesFor(p));
  check(all.length === 33 && !all.some((l) => /\d|\byou\b|\byour\b|'/i.test(l)), `${all.length} written lines: no number, and none said to one player`);
  check(linesFor("standingsSlip").length === 0, "nothing is said of somebody who has slipped");
  let kept: string[] = [];
  const store = { read: () => kept, write: (said: readonly string[]) => void (kept = [...said]) };
  let him = new CaptainLines("ZK4P", store);
  const first = him.line({ key: "standings:2", pool: "standingsTight" }, "standings", 2, 0);
  check(linesFor("standingsTight").includes(first ?? ""), "a moment has a line of its own");
  check(him.line(null, "standings", 2, LINE.shown - 1) === first && him.line(null, "standings", 2, LINE.shown) === null, "for three seconds, and then the fact again");
  check(him.line({ key: "standings:2", pool: "standingsTight" }, "standings", 2, 60_000) === null, "once for each moment");
  check(him.line({ key: "sixty:3", pool: "sixty" }, "live", 3, LINE.apart - 1) === null, "never two within 20 seconds");
  const heard = [first];
  for (let r = 3; r <= 4; r++) {
    him = new CaptainLines("ZK4P", store);
    heard.push(him.line({ key: `standings:${r}`, pool: "standingsTight" }, "standings", r, r * 100_000));
  }
  check(new Set(heard).size === 3 && !heard.includes(null), "a room hears every line of a pool before one comes back, even on a TV opened again");
  check(him.line({ key: "standings:5", pool: "standingsTight" }, "standings", 5, 600_000) !== null, "and then they may");
  const talker = new CaptainLines("AAAA", { read: () => [], write: () => undefined });
  const many = pools.filter((_, i) => talker.line({ key: `k${i}`, pool: pools[i]! }, "live", 1, i * 30_000) !== null);
  check(many.length === LINE.most, "no more than five in a round");
  const quiet = { moved: true, leads: 1, climbed: true, cut: false };
  const live = show({ players: 8, leaves: 9_000 });
  check(lineAsk(live, nowOf(live, Date.now()), 9_000, quiet) === null, "the clock has the last ten seconds to itself");
  check(lineAsk(live, nowOf(live, Date.now()), 30_000, { ...quiet, cut: true }) === null, "and a close look has its own fact");
  const dark = show({ players: 8, round: 6, leaves: 30_000 });
  check(lineAsk(dark, nowOf(dark, Date.now()), 30_000, quiet) === null, "in a dark final he says nothing of the game");
  const standings = show({ players: 8, phase: "standings" });
  const from = (standings.show.lead?.ms ?? 0) + STAND.line;
  check(lineAsk(standings, at(standings, from), null, quiet) !== null && lineAsk(standings, at(standings, from + LINE.late), null, quiet) === null, "a moment that has gone by isn’t spoken of");
  check(lineAsk(show({ players: 8, phase: "starting", round: 1, games: 1 }), { beat: "lineup", since: 2_700, next: null }, null, quiet) === null && lineAsk(show({ players: 8, phase: "starting", round: 1, games: 2 }), { beat: "lineup", since: 2_700, next: null }, null, quiet)?.pool === "again", "“We’ve been here before” is for the third show");
}

/* 12. What of a run may be seen, and when */
{
  check(PICTURED_GAMES.length === 13 && PICTURED_GAMES.every((t) => pictureKind(puzzleFor(t)) !== null), `${PICTURED_GAMES.length} games have live pictures, on the rules they are dealt today`);
  check(["queens", "wordsearch", "swerve", "freekick", "pool", "puckrush"].every((t) => pictureKind(puzzleFor(t)) === null) && pictureKind({ type: "vertigo" }) === null, "a puzzle, a board and a game whose next wave comes early have none, nor older rules");
  check(show({ players: 8, leaves: 40_000 }).show.pics?.by === "place" && ["intro", "reveal", "result"].every((phase) => show({ players: 8, phase }).show.pics === undefined), "the TV is told of pictures only while the round is played");
  check(show({ players: 8, round: 6, leaves: 40_000 }).show.pics === undefined && show({ players: 2, leaves: 40_000, match: true }).show.pics === undefined && show({ players: 8, round: 4, leaves: 40_000 }).show.pics === undefined, "and never in a dark final, a match of two or a puzzle");

  const p = (slot: number, away = false) => ({ slot, away });
  const piece = (n: number, tk: number, at?: number) => ({ n, tk, e: `${tk}:1`, ...(at === undefined ? {} : { at }) });
  const gone = (out: readonly [number, { tk: number }][]) => out.map(([slot, { tk }]) => `${slot}@${tk}`).join(" ");
  let held = new HeldRuns();
  held.take(1, piece(0, 100));
  held.take(1, piece(1, 200));
  check(gone(held.released("clock", [p(1), p(2)])) === "", "nothing goes while somebody playing has said nothing");
  held.take(2, piece(0, 150));
  check(gone(held.released("clock", [p(1), p(2)])) === "1@100 2@150", "a tick goes when everybody has passed it");
  check(gone(held.released("clock", [p(1), p(2), p(3)])) === "" && gone(held.released("clock", [p(1), p(2), p(3, true)])) === "", "once only; somebody away who says nothing holds nobody back");
  check(gone(held.released("clock", [p(1)])) === "1@200", "nor does somebody who has finished");
  check(held.gone([p(1), p(2)]).map(gone).join("|") === "1@100 1@200|2@150" && held.gone([p(2)]).map(gone).join("|") === "2@150", "a TV that comes late has what has gone, and none of a finished player's");

  held = new HeldRuns();
  held.take(1, piece(0, 100, 900));
  held.take(2, piece(0, 300, 500));
  check(gone(held.released("place", [p(1), p(2)])) === "", "on a course the same tick isn't enough: nobody sees a place before the last has been there");
  held.take(2, piece(1, 400, 900));
  check(gone(held.released("place", [p(1), p(2)])) === "1@100", "and then it goes");
  held = new HeldRuns();
  held.take(1, piece(0, 100));
  held.take(2, piece(0, 100, 5));
  check(gone(held.released("place", [p(1), p(2)])) === "" && gone(held.released("place", [p(1)])) === "", "a course's piece that doesn't say where it is never goes");

  held = new HeldRuns();
  held.take(1, piece(0, 100));
  held.take(1, piece(0, 50));
  held.take(1, piece(1, 160));
  check(gone(held.released("clock", [p(1)])) === "1@100 1@160", "a piece heard twice counts once");
  held.take(1, piece(0, 300));
  held.take(1, piece(1, 400));
  check(gone(held.released("clock", [p(1)])) === "" && held.gone([p(1)]).length === 0, "a phone that began its run again has no more pictures this round");
  held = new HeldRuns();
  held.take(1, piece(0, 100));
  held.take(1, piece(4, 200));
  held.take(1, piece(5, 260));
  check(gone(held.released("clock", [p(1)])) === "1@100", "nor does anything go past a gap");
  held.clear();
  check(held.gone([p(1)]).length === 0, "and a new round has none of the last one's");

  // A whole run, sent as a phone sends it, a second at a time: every input arrives, in order, and no piece is too long.
  const run = storedRun("vertigo");
  const whole = logAt(run, 1e9);
  const sent: { n: number; tk: number; e?: string }[] = [];
  let next = 0;
  for (let tick = 60; tick <= 4_200; tick += 60) {
    const step = nextPieces(logAt(run, tick), next, null);
    sent.push(...step.pieces);
    next = step.next;
  }
  check(sent.every((s) => (s.e?.length ?? 0) <= SHOW_PIECE_CHARS && !/[^\d:,-]/.test(s.e ?? "")) && sent.filter((s) => s.e).map((s) => s.e).join(",").split(",").length === whole.events.length, `a run of ${whole.events.length} inputs in ${sent.length} pieces, none lost or too long`);
  check(sent.every((s) => readShowClient(JSON.stringify({ v: 1, m: "pic", r: 1, ...s })) !== null), "the server reads each of them");
  const bad = [{ n: -1 }, { n: 1.5 }, { tk: 1e9 }, { at: -1 }, { at: 1e15 }, { e: "1:2;" }, { e: "x".repeat(10) }, { e: "1,".repeat(1_900) }, { p: "1" }, { e: undefined }, { r: undefined }];
  check(bad.every((b) => readShowClient(JSON.stringify({ v: 1, m: "pic", r: 1, n: 0, tk: 5, e: "1:2", ...b })) === null), "and nothing that isn't one");
  check(placeIn({ ...run.puzzle }, { best: 12.7 }) === 12 && placeIn(run.puzzle, { best: NaN }) === null && placeIn(run.puzzle, undefined) === null, "how far along is a whole number, or not said");
}

/* 13. What stands in the frames */
{
  const runs = (ticks: Record<number, number>, heardAt: number) => new Map(Object.entries(ticks).map(([slot, tk]) => [Number(slot), { pieces: [], tk, heardAt }]));
  const totals = new Map([[1, 500], [2, 450], [3, 445], [4, 300], [5, 100]]);
  const ask = (now: number, over: Partial<Parameters<PictureDesk["see"]>[0]> = {}) => ({ playing: [1, 2, 3, 4, 5], players: 5, runs: runs({ 1: 900, 2: 900, 3: 900, 4: 900, 5: 900 }, now), now, totals, climber: null, ...over });
  const all = new Set([1, 2, 3, 4, 5]);
  check(wanted(ask(0)).slice(0, 2).join() === "3,2" && wanted(ask(0, { climber: 4 }))[0] === 4 && wanted(ask(0, { players: 2, playing: [1, 2] })).join() === "1,2", "whoever climbs, then the closest two; of two, both");
  check(wanted(ask(0, { players: 16 }))[0] === 1, "among many, the leader");
  check(pictureCount(8, false) === 2 && pictureCount(9, false) === 1 && pictureCount(4, true) === 1, "two beside up to eight, one beside more or on a slow screen");
  let desk = new PictureDesk();
  let d = desk.see(ask(0), 2, new Set());
  check(d.shown.length === 0 && d.places === 0 && d.coming.join() === "3,2", "nothing stands there until it is ready, and the stacks keep the room");
  d = desk.see(ask(100), 2, all);
  check(d.shown.join() === "3,2" && d.places === 2 && d.coming.length === 0, "then both");
  d = desk.see(ask(2_000, { climber: 5 }), 2, all);
  check(d.shown.join() === "3,2" && d.coming.join() === "5", "somebody climbs: theirs is made ready, and the others have their time");
  d = desk.see(ask(100 + PICTURE_MS, { climber: 5 }), 2, all);
  check(d.shown.includes(5) && d.shown.length === 2, `after ${PICTURE_MS / 1_000} seconds it takes a place`);
  d = desk.see(ask(6_000, { climber: 5, playing: [1, 2, 3, 4] }), 2, all);
  check(!d.shown.includes(5) && d.shown.length === 2, "whoever finishes is cut from at once");
  desk = new PictureDesk();
  desk.see(ask(0), 2, all);
  const late = desk.see(ask(1_000, { runs: runs({ 2: 900, 3: 900 - LATE_TICKS - 1 }, 1_000) }), 2, all);
  const stuck = desk.see(ask(1_100 + STUCK_MS, { runs: runs({ 2: 900 }, 1_000) }), 2, all);
  check(late.shown.join() === "2" && late.places === 2 && stuck.shown.length === 0, "so is a run far behind the others, or one that has stopped coming");
  check(desk.see(ask(20_000, { runs: new Map() }), 2, all).places === 0, "and with none the stacks have the whole width again");
  for (const n of [4, 8, 16]) for (const last of [false, true]) {
    const boxes = Array.from({ length: pictureCount(n, false) }, (_, i) => pictureBox(n, i, last));
    check(boxes.every((b) => b.x + b.w <= 1_868 && b.y + b.h === 886) && (boxes.length < 2 || boxes[1]!.x + boxes[1]!.w < boxes[0]!.x), `${n} players${last ? ", last ten" : ""}: the frames are inside the picture, side by side`);
  }
  // A piece a second: the picture never stops and never runs ahead.
  let pos = 0;
  let tk = 0;
  let stops = 0;
  for (let ms = 0; ms < 60_000; ms += 33) {
    if (ms % 1_000 < 33) tk = Math.floor((ms * 60) / 1_000);
    const to = playOn(pos, tk, 33);
    if (ms > 4_000 && to - pos < 0.5) stops++;
    if (to > tk) stops += 1_000;
    pos = to;
  }
  check(stops === 0 && tk - pos < 200, `it runs smoothly a little behind (${stops} stops, ${Math.round(tk - pos)} ticks)`);
  check(playOn(0, 3_000, 33) > 2_800, "and a TV that comes late goes straight to where the player is");

  // A look waits a little for its game.
  const look = (making: (t: number) => boolean, left = 90_000) => {
    const w = new RoundWatch();
    for (let t = 0; t < 60_000; t += 100) {
      const cut = w.see({ key: "r", now: t, since: t, left: left - t, totals: new Map([1, 2, 3, 4, 5, 6].map((s) => [s, s === 6 ? (t < 30_000 ? 0 : 350) : s * 100])), best: 50, making: () => making(t) });
      if (cut) return t;
    }
    return null;
  };
  const [ready, soon, never] = [look(() => false), look((t) => t < 32_500), look(() => true)];
  check(ready !== null && ready < 31_500 && soon === 32_500 && never !== null && never <= 30_000 + CLIMB.picture + 200, `a look waits for its game, and no longer than ${CLIMB.picture / 1_000} seconds (${ready}, ${soon}, ${never})`);
}

check.report();
process.exit(0);
