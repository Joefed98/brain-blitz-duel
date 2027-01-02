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
import { checker, same } from "./live-field-prove";
import { HOSTS_SWITCHES } from "./live-hosts/plugin";
import { TEST_SWITCHES } from "./test-address/config";
import { castOf, liveOf, shotView, type Shot } from "./tv-show/cast";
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
const room = (phase: string, field: object) => showDraws({ ...show({ players: 4 }), phase, ...field } as never);
check(!room("puzzle", { party: { game: "offbalance", rev: 1 } }) && room("reveal", { party: { game: "offbalance", rev: 1 } }), "a party game's field has the screen while it is played, and the show has it again from the reveal");
check(!room("puzzle", { table: { game: "trioparty", rev: 1 } }) && !room("result", { race: { game: "hoverlive", rev: 1 } }), "so have a room at one table and a race");
check(/if \(!showDraws\(view\)\) return usual;/.test(read("src/routes/tv.tsx")) && /lazy\(/.test(read("src/routes/tv.tsx")), "the TV page asks that, and fetches the show's code only for it");

check.report();
process.exit(0);
