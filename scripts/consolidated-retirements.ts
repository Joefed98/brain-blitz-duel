/** Catalogue, tournament limits and database upgrade probe for the nine retirements.
 * Uses only the local test cluster. Run with bun scripts/consolidated-retirements.ts. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ACTIVE_PUZZLE_TYPES as live, isPlayable, PUZZLE_REGISTRY, RETIRED_TYPES, PUZZLE_TYPES } from "../src/lib/duel/catalogue";
import { PRACTICE_CHALLENGES, challengeLive } from "../src/lib/duel/practiceChallenges";
import { retirementMirror } from "../src/lib/data/retirement.server";
import { ROOM_PICKS, pickTypes } from "../src/lib/duel/roomSettings";
import { dealRoomRounds } from "../src/lib/duel/roomDeal";
import { dailyRoundOrder } from "../src/lib/duel/daily.server";
import { DAILY_PUZZLE_CATEGORIES } from "../src/lib/duel/daily";
import { packTypes } from "../src/lib/offline/packs";
import { startLocalDb } from "./server-fn-harness";

const retired = ["symscan", "countup", "equation", "measure", "codeword", "homerun", "freekick", "balltrack", "pyramid"] as const;
assert.equal(PUZZLE_TYPES.length, 104);
assert.equal(RETIRED_TYPES.size, 30);
assert.equal(live.length, 74);
assert(retired.every(t => !isPlayable(t)));
assert(["rally", "orbit", "bastion"].every(isPlayable));
const challenges = PRACTICE_CHALLENGES.filter(challengeLive);
console.log("Live challenges", challenges.length, "packs", packTypes().length);
console.log("Hidden Classic challenges", retired.map(t => [t, PRACTICE_CHALLENGES.filter(c => c.type === t && c.level === "classic").length]));
assert.equal(challenges.length, 174);
assert(challenges.every(c => isPlayable(c.type) && c.level === "classic"));
const classic = PRACTICE_CHALLENGES.filter(c => c.level === "classic");
assert.equal(classic.length, 217);
assert(packTypes().every(isPlayable));
for (const pick of ROOM_PICKS) {
  const games = pickTypes(pick);
  assert(games.every(isPlayable));
  for (let seed = 0; seed < 100; seed++) {
    const { types } = dealRoomRounds({ picks: [pick], rounds: 5 }, { seed });
    assert.equal(new Set(types).size, Math.min(5, games.length));
    assert.equal(types.length, new Set(types).size);
    assert(types.every(t => games.includes(t)));
  }
  console.log(pick, games.length, "eligible,", Math.min(5, games.length), "dealt");
}
assert.equal(packTypes().length, 65);
for (const kind of ["puzzle", "arcade"] as const) {
  const seen = new Set<string>();
  let prior: string[] = [];
  for (let seed = 0; seed < 1000; seed++) {
    const games = dailyRoundOrder(kind, seed, [prior]);
    assert.equal(games.length, kind === "puzzle" ? 6 : 3);
    assert.equal(new Set(games).size, games.length);
    assert(games.every(isPlayable));
    const categories = new Set(games.map(t => PUZZLE_REGISTRY[t].category));
    assert.deepEqual(categories, new Set(kind === "puzzle" ? DAILY_PUZZLE_CATEGORIES : ["arcade"]));
    games.forEach(t => seen.add(t));
    prior = games;
  }
  console.log("Daily", kind, seen.size, "games across 1000 seeds");
  assert.equal(seen.size, kind === "puzzle" ? 46 : 28);
}
for (let mask = 1; mask < 1 << ROOM_PICKS.length; mask++) {
  const picks = ROOM_PICKS.filter((_, i) => mask & (1 << i));
  const eligible = new Set(picks.flatMap(p => pickTypes(p, picks)));
  const { types } = dealRoomRounds({ picks, rounds: 12 }, { seed: mask });
  assert.equal(types.length, Math.min(12, eligible.size));
  assert.equal(new Set(types).size, types.length);
  assert(types.every(t => isPlayable(t) && eligible.has(t)));
}
console.log("All nonempty room pick combinations passed");
const file = "20261216090000_consolidated_retirements.sql";
const sql = readFileSync("supabase/migrations/" + file, "utf8");
const db = startLocalDb("nine-retirements-");
try {
  assert.equal(db.failed, null);
  assert(db.applied.includes(file));
  const q = (s: string) => {
    const r = db.psql(s);
    assert(r.ok, r.err);
    return r.out.trim();
  };
  const expected = retirementMirror();
  assert.equal(expected.starTotal, 222);
  const mirror = () => {
    assert.deepEqual(JSON.parse(q("select to_json(retired) from game_retirement")), expected.retired);
    assert.equal(q("select star_total from game_retirement"), "222");
  };
  mirror();
  const base = expected.retired.filter(t => !(retired as readonly string[]).includes(t));
  const array = (ids: string[]) => "ARRAY[" + ids.map(t => "'" + t + "'").join(",") + "]::text[]";
  for (const additions of [[], ["symscan","countup"], ["measure","equation"], ["codeword"], retired.slice(0,5), retired.slice(5)]) {
    q(`update game_retirement set retired = ${array([...base, ...additions])}, star_total = ${249 - 3 * additions.length}`);
    q(sql);
    mirror();
    const stamp = q("select updated_at from game_retirement");
    q(sql);
    assert.equal(q("select updated_at from game_retirement"), stamp);
  }
  q("delete from game_retirement");
  q(sql);
  mirror();
  q("update game_retirement set retired = array_append(retired, 'unrecognised')");
  assert(!db.psql(sql).ok);
  assert.equal(q("select 'unrecognised' = any(retired) from game_retirement"), "t");
  const user = "00000000-0000-4000-8000-0000000000a1";
  q(`insert into auth.users (id, is_anonymous, email) values ('${user}', false, 'retirement@example.com');
     insert into profiles (user_id, username, username_key, colour, date_of_birth) values ('${user}', 'Retiree', 'retiree', 3, date '1990-01-01');
     update game_retirement set retired = ${array(base)}, star_total = 249;
     insert into practice_progress (user_id, game_id, level, best_score, star_at, star_score)
       select '${user}', game, lv, 190, now(), 190 from unnest(${array([...live,...retired])}) game
       cross join unnest(array['easy','classic','hard']) lv where not (game = 'rally' and lv = 'hard');
     insert into practice_challenge_progress (user_id, challenge_id, game_id, completed_at)
       values ${classic.map(c => `('${user}', '${c.id}', '${c.type}', now())`).join(",")};
     insert into player_badges (user_id, badge) select '${user}', slug from badges order by slug limit 1;`);
  const stars = () => Number(q(`select practice_star_total('${user}')`));
  assert.equal(stars(), 248);
  const earned = q("select badge from player_badges");
  assert(earned);
  assert.equal(q(`select badge_facts('${user}', '{}'::jsonb)->>'challenges'`), "195");
  q(sql);
  assert.equal(stars(), 221);
  assert(!q(`select practice_sync_gems('${user}')`).includes("diamond"));
  q(`insert into practice_progress (user_id, game_id, level, best_score, star_at, star_score)
      values ('${user}', 'rally', 'hard', 190, now(), 190)`);
  assert.equal(stars(), 222);
  assert(q(`select practice_sync_gems('${user}')`).includes("diamond"));
  const facts = JSON.parse(q(`select badge_facts('${user}', '{}'::jsonb)`));
  assert.equal(facts.challenges, 174);
  assert.equal(q("select badge from player_badges"), earned);
  assert.equal(facts.stars, 222);
  assert.deepEqual(facts.starGames.sort(), [...live].sort());
  q(sql);
  assert.equal(q("select count(*) from practice_progress"), "249");
  assert.equal(q("select count(*) from practice_challenge_progress"), "217");
  assert.equal(q("select count(*) from gem_unlocks where gem = 'diamond'"), "1");
  console.log("PASS", db.applied.length, "migrations, upgrade and stored progress");
} finally {
  db.stop();
}
