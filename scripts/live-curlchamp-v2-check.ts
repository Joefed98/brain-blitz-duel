/**
 * live-curlchamp-v2-check (docs/live/games/curl-champ.md, "Rev 2"): live Curl Champ on curlRev 9's stone, and rev 1 as it was.
 *
 *  1. Rev 1 is untouched: three stored matches replay through the registered curlchamp@1 to the same numbers all the way.
 *  2. Both revs are registered and the newest is rev 2, which is what a room deals.
 *  3. The stone is solo Curl Champ's: thrown and swept the same way on the same frost, it stops exactly where solo stops it.
 *  4. The frost is the same for both players: their nth stones of an end, the two extra stones and the two first stones each
 *     cross the same bands, a stone lost to the clock included; it comes from the seed, and the level sets how much.
 *  5. Level: up to two pairs of extra stones and then a draw, but four in a room's last round with the room level.
 *  6. Whole matches by scripted players: whole numbers, never past the longest, neither seat ahead; how long and how many drawn.
 *  7. Through the server and two phones on good and bad lines (live-field-prove.ts).
 *
 *   bun scripts/live-curlchamp-v2-check.ts
 */
import { CU, CURL_INPUT_TAP, CURL_INPUT_THROW, curlFrost, curlingGameFor, type CurlingState } from "../src/lib/arcade/curling";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { LEVELS } from "../src/lib/levels/levels";
import { fieldChecksum } from "../src/lib/live/field/game";
import { FIELD_SUPPORTED, fieldGameFor } from "../src/lib/live/field/games";
import { curlChampLiveGame2 as game, type CurlChampLiveState, type CurlTable } from "../src/lib/live/games/curlchamp/game";
import { CURL_ICE_V9 } from "../src/lib/live/games/curlchamp/sheet";
import { CURL_CHAMP_LIVE_TUNING_V2 as T } from "../src/lib/live/games/curlchamp/tuning";
import stored from "./fixtures/live-curlchamp-v1.json";
import { checker, proveFieldGame, same } from "./live-field-prove";
import { Curl2SimBot, CURL2_SKILLS, playCurl2, type Curl2Match } from "./live-curlchamp-v2-bots";

const check = checker("live-curlchamp-v2-check");

/* ------------------------------ 1. Rev 1 ------------------------------ */
const one = fieldGameFor("curlchamp", 1)!;
for (const run of stored.runs) {
  let s = one.init(run.seed, { level: run.level as "normal", decider: false });
  const logs = run.logs.map((log) => new Map(log.map(([t, k, a, b, c, d]) => [t!, { t: t!, k: k!, a: a!, b: b!, c: c!, d: d! }])));
  const sums: number[] = [];
  while (!one.isOver(s)) {
    s = one.step(s, logs.map((m) => m.get(s.tick + 1) ?? null));
    if (s.tick % 100 === 0) sums.push(fieldChecksum(one.sums(s)));
  }
  check(s.tick === run.endTick && same(sums, run.sums) && fieldChecksum(one.sums(s)) === run.end && same(one.standing(s), run.standing), `rev 1: the stored ${run.level} match ${run.seed} plays as it did, every hundredth tick of it (ends on ${s.tick}, stored ${run.endTick})`);
}

/* ------------------------------ 2. Registered ------------------------------ */
const revs = FIELD_SUPPORTED.filter((name) => name.startsWith("curlchamp@"));
check(revs.includes("curlchamp@1") && revs.includes("curlchamp@2") && revs.indexOf("curlchamp@1") < revs.indexOf("curlchamp@2"), `both revs are registered, the newer after the older (${revs.join()})`);

/* ------------------------------ 3. The stone ------------------------------ */
{
  const solo = curlingGameFor(9);
  for (const [name, bx, w, turn, hold] of [["left alone", 20, 360, 0, null], ["swept all the way", -35, 330, 1, [1, 400]], ["swept for a while", 60, 345, 0, [90, 200]]] as const) {
    const mine = CURL_ICE_V9.clear(77, null, 0);
    // Solo's own sheet with its reds taken off, and this match's frost on its first stone.
    const bare = { ...solo.init(77), x: [], y: [], vx: [], vy: [], team: [], live: [], curl: [], wait: [], theirs: 0, redPlan: [], frost: mine.frost! } as CurlingState;
    let [a, b] = [mine, bare];
    let gone = -1;
    for (let t = 1; t < 900; t++) {
      if (gone < 0 && a.x.length) gone = t;
      const e = (k: number, p: number[]): ArcadeInputEvent => ({ t, k, a: p[0]!, b: 0, c: p[2] ?? 0, d: 0 });
      const input = t === 1 ? e(CURL_INPUT_THROW, [bx, 0, w * 2 + turn]) : gone > 0 && hold && t === gone + hold[0] ? e(CURL_INPUT_TAP, [1]) : gone > 0 && hold && t === gone + hold[1] ? e(CURL_INPUT_TAP, [0]) : null;
      a = CURL_ICE_V9.step(a, input);
      b = solo.step(b, input);
    }
    check(a.x.length === 1 && a.x[0] === b.x[0] && a.y[0] === b.y[0] && a.live[0] === b.live[0], `stone: ${name}, it stops where solo's does (${a.x[0]! / CU}, ${a.y[0]! / CU} against ${b.x[0]! / CU}, ${b.y[0]! / CU})`);
  }
}

/* ------------------------------ 4. The frost ------------------------------ */
{
  const pairs = (m: Curl2Match): string[] => {
    const wrong: string[] = [];
    const by = new Map<string, string>();
    for (const s of m.stones) {
      const key = `${s.end}:${s.nth}`;
      const was = by.get(key);
      if (was !== undefined && was !== s.frost) wrong.push(key);
      by.set(key, s.frost);
    }
    return wrong;
  };
  let wrong = 0;
  let met = 0;
  let extras = 0;
  let same9 = 0;
  for (let seed = 1; seed <= 24; seed++) {
    const m = playCurl2(seed, [CURL2_SKILLS.casual, CURL2_SKILLS.club], LEVELS[seed % 4]!);
    wrong += pairs(m).length;
    met += m.stones.length;
    extras += m.stones.filter((s) => s.extras > 0).length;
    if (new Set(m.stones.map((s) => s.frost)).size < 6) same9++;
  }
  check(wrong === 0 && met > 250 && extras > 0, `frost: in 24 matches every pair of stones crossed the same bands (${met} stones, ${extras} of them extra, ${wrong} unpaired)`);
  check(same9 === 0, "frost: and each pair of them has its own");
  // One player never throws: the other's stones still lie as they would have, by how many turns they have had.
  const alone = playCurl2(5, [CURL2_SKILLS.club, null]);
  const both = playCurl2(5, [CURL2_SKILLS.club, CURL2_SKILLS.club]);
  const way = (m: Curl2Match): string[] => m.stones.filter((s) => s.seat === 0 && !s.extras).map((s) => `${s.end}:${s.nth}:${s.frost}`);
  check(way(alone).length === 6 && same(way(alone), way(both)), "frost: a rival's missed turns never move it");
  for (const seed of [1, 2, 3]) {
    const o = game.init(seed, { level: "normal", decider: false }).opener;
    check(same(o.sheets[0]!.frost, o.sheets[1]!.frost) && o.sheets[0]!.frost![0]!.length === 2, `frost: both first stones cross the same bands (seed ${seed})`);
  }
  const bands = LEVELS.map((level) => game.init(9, { level, decider: false }).play.table.sheet.frost![0]!.length);
  check(same(bands, LEVELS.map((level) => curlFrost(9, level === "normal" ? null : level)[0]!.length)) && same(bands, [1, 2, 3, 3]), `frost: one, two or three bands by the level (${bands.join()})`);
  const mine = (seed: number) => JSON.stringify(game.init(seed, { level: "normal", decider: false }).play.table.sheet.frost);
  check(mine(4) === mine(4) && mine(4) !== mine(5), "frost: it comes from the seed");
}

/* ------------------------------ 5. Level ------------------------------ */
{
  const idle = (decider: boolean): CurlChampLiveState => {
    let s = game.init(7, { level: "normal", decider });
    while (!game.isOver(s)) s = game.step(s, [null, null]);
    return s;
  };
  const friendly = idle(false);
  const last = idle(true);
  check(T.extras === 2 && friendly.play.table.extras === 2 && game.standing(friendly).winner === null, `level: two pairs of extra stones and then a draw (${friendly.play.table.extras})`);
  check(T.deciderExtras === 4 && last.play.table.extras === 4, `level: a last round with the room level plays up to four (${last.play.table.extras})`);
  check(last.tick < game.runTicks && friendly.tick < last.tick, "level: even the longest ends itself inside the match's longest time");
  // A last round level after two pairs is still on, and the next pair settles it.
  const table: CurlTable = { ...last.play.table, over: false, extras: 3, ends: 4, left: [1, 1], clearAt: 0, sheet: CURL_ICE_V9.clear(7, null, 4), owner: [], mark: null, banked: [1, 1], points: [1, 1], call: null };
  let s: CurlChampLiveState = { ...last, tick: last.openedAt + 5_000, play: { ...last.play, tick: 5_000, turn: 0, since: 5_000, moving: false, table } };
  let n = 0;
  while (!game.isOver(s) && n++ < 4_000) {
    const mine = s.play.turn === 0 && !s.play.moving && !s.play.table.clearAt;
    s = game.step(s, [mine ? { t: 0, k: CURL_INPUT_THROW, a: 0, b: 0, c: 340 * 2, d: 0 } : null, null]);
  }
  check(game.isOver(s) && s.play.table.extras === 3 && game.standing(s).winner === 0, "level: in it the third pair counts, and the stone in play beats the one that never came");
}

/* ------------------------------ 6. Whole matches ------------------------------ */
{
  const secs: number[] = [];
  const won = [0, 0];
  let drawn = 0;
  let extra = 0;
  let sound = true;
  for (let seed = 1; seed <= 80; seed++) {
    const skill = [CURL2_SKILLS.casual, CURL2_SKILLS.club, CURL2_SKILLS.expert][seed % 3]!;
    const m = playCurl2(seed, [skill, skill], LEVELS[seed % 4]!, seed % 5 === 0);
    const { points, winner } = game.standing(m.state);
    sound &&= m.state.tick <= game.runTicks && points[0]! + points[1]! <= T.stones * T.ends + 1 && game.sums(m.state).every((n) => Number.isInteger(n) && Math.abs(n) <= 0xffffffff);
    secs.push(m.state.tick / 60);
    if (winner === null) drawn++;
    else won[winner]!++;
    if (m.state.play.table.extras) extra++;
    if (seed > 3) continue;
    const logs = m.logs.map((log) => new Map(log.map((e) => [e.t, e])));
    let s = game.init(seed, { level: LEVELS[seed % 4]!, decider: false });
    while (!game.isOver(s)) s = game.step(s, logs.map((x) => x.get(s.tick + 1) ?? null));
    check(same(s, m.state), `match: seed ${seed} played again from its two logs is the same match`);
  }
  secs.sort((a, b) => a - b);
  check(sound, "match: every one ends in time, with whole numbers and no more points than stones");
  check(won[0]! > 0.3 * (80 - drawn) && won[1]! > 0.3 * (80 - drawn), `match: neither seat has an edge (${won.join(" and ")})`);
  check(drawn <= 4, `match: hardly any is drawn (${drawn} of 80)`);
  check.note(`80 matches: ${Math.round(secs[40]!)} s in the middle, ${Math.round(secs[72]!)} s at 9 in 10, ${Math.round(secs.at(-1)!)} s the longest played; ${extra} went to extra stones, ${drawn} drawn; the longest one can be ${Math.round(game.runTicks / 60)} s`);
}

/* ------------------------------ 7. The server and two phones ------------------------------ */
await proveFieldGame(check, { game, bot: (seat, seed) => new Curl2SimBot(seat, seed) });

check.report();
