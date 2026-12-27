/**
 * cast-db-check (27 Dec 2026; docs/cast/README.md): who may play as a character is the server's word alone. On a local
 * PostgreSQL 16 with every migration applied in order, through the app's own server functions:
 *
 *   1. The migrations: six characters in their own slot, each from one source; a second run changes nothing.
 *   2. Earning him: finishing placement (the Placed badge) gives Switch once, and nothing else does; no coin moves.
 *      The other five, each by its own way and no other: Luna, Surge and Bank for their price in coins (refused with too few,
 *      and never twice), Relay and Veil claimed on the pass's free track; a phone can do neither for itself. A claim made
 *      before those two levels took the characters keeps its reward and leaves the character's level to claim.
 *   3. Equipping: an account that owns him can, one that doesn't is refused, a guest is refused, and a phone can write
 *      neither its items, its loadout nor a seat.
 *   4. Seats: every seat's character is the database's own read of its owner's loadout, as the seat is taken and again as
 *      the game starts; a character sent with a seat is thrown away; a change mid-game waits for the next game; every
 *      phone in the room reads the same value.
 *   5. Results: the look keeps who played a hero game, in rooms and the Daily, beside the skins as they were; the score,
 *      answer and time are as inserted; other games and other players are untouched.
 *
 *   bun scripts/cast-db-check.ts      (~15 s, no browser; needs the PostgreSQL 16 binaries)
 */
import { readFileSync } from "node:fs";

import { ANON_KEY, accountToken, callServerFn, installServerFnPlugin, postgresBin, SERVICE_KEY, startLocalDb, startRestServer, userToken, type LocalDb, type RestServer } from "./server-fn-harness";

let checks = 0;
const failures: string[] = [];
const ok = (v: boolean, what: string): void => {
  checks++;
  if (!v) failures.push(what);
};
const say = console.log;
const ANA = "00000000-0000-4000-8000-0000000000a1"; // finishes placement
const BEN = "00000000-0000-4000-8000-0000000000b2"; // an account that hasn't
const CAT = "00000000-0000-4000-8000-0000000000c3"; // a guest
const FILE = "supabase/migrations/20261227130000_cast_characters.sql";
const FILE2 = "supabase/migrations/20261227140000_cast_shop_and_pass.sql";
const SWITCH = "character.switch";

if (!postgresBin()) {
  if (process.env["CI"]) ok(false, "the PostgreSQL 16 binaries are needed");
  else say("  NOTE no PostgreSQL binaries found: not run");
  say(failures.length ? "cast-db-check: FAIL" : "cast-db-check: SKIPPED");
  process.exit(failures.length ? 1 : 0);
}
let db: LocalDb | null = null;
let rest: RestServer | null = null;
try {
  db = startLocalDb("cast-db-check-");
  const q = (sql: string): string => {
    const out = db!.psql(sql);
    if (!out.ok) throw new Error(`${sql.slice(0, 80)}: ${out.err}`);
    return out.out;
  };
  /** The same words as a phone signed in as `user`. */
  const phone = (user: string, sql: string) => db!.psql(`SET ROLE authenticated; SELECT set_config('request.jwt.claims', '{"sub":"${user}","role":"authenticated"}', false); ${sql}`);

  // 1. the migration
  const row = `SELECT concat_ws('|', name, kind, slot, coalesce(rarity, '-'), source, coalesce(price_coins::text, '-'), coalesce(pass_level::text, '-'), note) FROM public.catalogue_items WHERE id = '${SWITCH}'`;
  ok(q(row) === "Switch|character|character|-|earned-placement|-|-|Ruby carbon", `the catalogue's Switch: ${q(row)}`);
  const count = q("SELECT count(*) FROM public.catalogue_items");
  ok(q(`SELECT string_agg(concat_ws(' ', name, coalesce(rarity, '-'), source, coalesce(price_coins, pass_level, 0), CASE WHEN animated THEN 'moves' ELSE 'still' END), ', ' ORDER BY sort_order) FROM public.catalogue_items WHERE kind = 'character' AND slot = 'character' AND withdrawn_at IS NULL`) ===
    "Switch - earned-placement 0 still, Relay elite pass-free 30 still, Luna elite shop 1600 still, Surge elite shop 1600 still, Bank legendary shop 2800 moves, Veil legendary pass-free 60 moves", "the six and their ways");
  const again = [FILE, FILE2].map((f) => db!.psql(readFileSync(f, "utf8"))).find((r) => !r.ok) ?? { ok: true, err: "" };
  ok(again.ok && q("SELECT count(*) FROM public.catalogue_items") === count, `a second run changes nothing ${again.err}`);
  for (const [col, good, bad] of [["kind", "character", "robot"], ["source", "earned-placement", "earned-nothing"]] as const) {
    ok(!db.psql(`BEGIN; UPDATE public.catalogue_items SET ${col} = '${bad}' WHERE id = '${SWITCH}'; ROLLBACK;`).ok, `${col} takes any word`);
    ok(db.psql(`BEGIN; UPDATE public.catalogue_items SET ${col} = '${good}' WHERE id = '${SWITCH}'; ROLLBACK;`).ok, `${col} refuses ${good}`);
  }

  q(`INSERT INTO auth.users (id, is_anonymous, email) VALUES ('${ANA}', false, 'ana@example.com'), ('${BEN}', false, 'ben@example.com'), ('${CAT}', true, NULL);
     INSERT INTO public.profiles (user_id, username, username_key, colour, date_of_birth) VALUES
       ('${ANA}', 'Ana_1', 'ana_1', 3, DATE '1990-01-01'), ('${BEN}', 'Ben_2', 'ben_2', 4, DATE '1990-01-01');`);
  rest = await startRestServer(db.socketDir);
  process.env["SUPABASE_URL"] = rest.url;
  process.env["SUPABASE_PUBLISHABLE_KEY"] = ANON_KEY;
  process.env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY;
  await installServerFnPlugin();
  const { supabaseAdmin } = await import("../src/integrations/supabase/client.server");
  const { grantPlacementCharacter } = await import("../src/lib/rated/rewards.server");
  const { equip, getMyLoadout } = await import("../src/lib/economy/economy.functions");
  const owns = (u: string) => q(`SELECT count(*) || ' ' || coalesce(max(how), '-') FROM public.inventory_items WHERE user_id = '${u}' AND item_id = '${SWITCH}'`);
  const wears = (u: string) => q(`SELECT coalesce(max(item_id), 'the Captain') FROM public.loadout_slots WHERE user_id = '${u}' AND slot = 'character'`);

  // 2. earning him
  ok((await grantPlacementCharacter(supabaseAdmin as never, ANA)) === "no_badge" && owns(ANA) === "0 -", "no badge, no Switch");
  q(`INSERT INTO public.player_badges (user_id, badge) VALUES ('${ANA}', 'placed')`);
  ok((await grantPlacementCharacter(supabaseAdmin as never, ANA)) === "granted" && owns(ANA) === "1 earned", `placed: Switch is hers (${owns(ANA)})`);
  const second = await grantPlacementCharacter(supabaseAdmin as never, ANA);
  ok(second === "owned" && owns(ANA) === "1 earned", `placed again: still one (${second})`);
  ok((await grantPlacementCharacter(supabaseAdmin as never, BEN)) === "no_badge" && owns(BEN) === "0 -", "her badge gives Ben nothing");
  ok(q(`SELECT count(*) FROM public.coin_ledger WHERE user_id = '${ANA}'`) === "0", "no coin moves");
  ok(!/"ok"/.test(db.psql(`SELECT public.economy_purchase_item('${BEN}', '${SWITCH}', 'cast-db-check')::text`).out) && owns(BEN) === "0 -", "he can't be bought");

  // on sale every day on the shelf, and never among the day's four (an eighth Legendary would stretch the shop's own rule)
  const { dailyItems, ensureShopDay, shelfItems } = await import("../src/lib/shop/shop.server");
  const shelf = await shelfItems(supabaseAdmin as never);
  const cast = (ids: string[]) => ids.filter((id) => id.startsWith("character.")).sort().join();
  ok(cast(shelf.map((i) => i.id)) === "character.bank,character.luna,character.surge", `the shelf has the Shop's three (${cast(shelf.map((i) => i.id))})`);
  ok(cast(dailyItems(shelf).map((i) => i.id)) === "" && dailyItems(shelf).length === shelf.length - 3, "and the daily four are picked from everything else");
  const today = await ensureShopDay(supabaseAdmin as never, "2026-12-28");
  ok(today.items.length === 4 && cast([...today.items, ...Object.values(today.backups).flat()]) === "", `a real day has none, nor waiting behind it (${today.items.join(", ")})`);

  // the Shop's three and the pass's two, on an account of their own
  const DOT = "00000000-0000-4000-8000-0000000000d4";
  q(`INSERT INTO auth.users (id, is_anonymous, email) VALUES ('${DOT}', false, 'dot@example.com');
     INSERT INTO public.profiles (user_id, username, username_key, colour, date_of_birth) VALUES ('${DOT}', 'Dot_4', 'dot_4', 5, DATE '1990-01-01');`);
  const has = (u: string) => q(`SELECT coalesce(string_agg(replace(item_id, 'character.', '') || ' ' || how, ', ' ORDER BY item_id), '-') FROM public.inventory_items WHERE user_id = '${u}' AND item_id LIKE 'character.%'`);
  const buy = (item: string, key: string) => q(`SELECT public.economy_purchase_item('${DOT}', '${item}', '${key}') ->> 'status'`);
  const coins = () => q(`SELECT coalesce((SELECT balance FROM public.coin_wallets WHERE user_id = '${DOT}'), 0)`);
  ok(buy("character.luna", "poor") !== "ok" && has(DOT) === "-", "no coins, no Luna");
  q(`SELECT public.economy_credit('${DOT}', 6000, 'admin_adjustment', 'admin', 'check', 'cast-db-check-credit')`);
  for (const [item, left] of [["luna", 4400], ["surge", 2800], ["bank", 0]] as const) {
    const said = buy(`character.${item}`, `buy-${item}`);
    ok(coins() === String(left) && has(DOT).includes(`${item} shop`), `${item} for his price: ${said}, ${coins()} left`);
  }
  buy("character.luna", "buy-luna");
  ok(coins() === "0" && q(`SELECT count(*) FROM public.coin_ledger WHERE user_id = '${DOT}' AND amount < 0`) === "3", "bought once each");
  q(`SELECT public.economy_credit('${DOT}', 9000, 'admin_adjustment', 'admin', 'check', 'cast-db-check-credit-2')`);
  for (const item of ["character.relay", "character.veil", SWITCH]) buy(item, `no-${item}`);
  ok(coins() === "9000" && has(DOT) === "bank shop, luna shop, surge shop", `the pass's and the earned one can't be bought (${has(DOT)})`);
  const { rewardAt } = await import("../src/lib/pass/rewards");
  const season = q("SELECT id FROM public.pass_seasons ORDER BY id LIMIT 1");
  const claim = (u: string, level: number, reward: unknown = rewardAt("free", level)) => q(`SELECT public.pass_claim_reward('${u}', '${season}', 1, 'free', ${level}, '${JSON.stringify(reward)}', 'pass_reward', 'cast:${u}:${level}') ->> 'status'`);
  ok(claim(DOT, 30) === "claimed" && claim(DOT, 60) === "claimed" && has(DOT) === "bank shop, luna shop, relay pass, surge shop, veil pass", `levels 30 and 60: ${has(DOT)}`);
  ok(claim(DOT, 30) === "duplicate" && claim(DOT, 29) === "claimed" && claim(DOT, 59) === "claimed" && coins() === "9100", `the two rewards that moved down are still there (${coins()})`);
  // claimed on the old table, before the two levels took the characters
  claim(BEN, 30, { kind: "coins", coins: 100 });
  claim(BEN, 60, { kind: "item", item: "card-art.neon-skyline" });
  ok(db.psql(readFileSync(FILE2, "utf8")).ok && q(`SELECT string_agg(level::text, ' ' ORDER BY level) FROM public.pass_claims WHERE user_id = '${BEN}'`) === "29 59", "an old claim stands where its reward now is");
  ok(q(`SELECT string_agg(level::text, ' ' ORDER BY level) FROM public.pass_claims WHERE user_id = '${DOT}'`) === "29 30 59 60", "a character's own claim stays put");
  ok(claim(BEN, 30) === "claimed" && has(BEN) === "relay pass", "and Relay is still his to claim");
  for (const [what, sql] of [["buy for itself", `SELECT public.economy_purchase_item('${BEN}', 'character.luna', 'x')`], ["claim for itself", `SELECT public.pass_claim_reward('${BEN}', '${season}', 1, 'free', 60, '{"kind":"item","item":"character.veil"}', 'pass_reward', 'x')`]] as const) ok(!phone(BEN, sql).ok, `a phone can ${what}`);

  // 3. equipping
  const put = async (token: string, itemId: string | null) => {
    try {
      return JSON.stringify(await callServerFn(equip, { slot: "character", itemId }, token));
    } catch (e) {
      return `refused: ${(e as Error).message}`;
    }
  };
  const bens = await put(accountToken(BEN), SWITCH);
  ok(wears(BEN) === "the Captain", `Ben, who doesn't own him, is refused (${bens})`);
  const cats = await put(userToken(CAT), SWITCH);
  ok(wears(CAT) === "the Captain", `a guest is refused (${cats})`);
  const anas = await put(accountToken(ANA), SWITCH);
  ok(wears(ANA) === SWITCH, `Ana plays as Switch (${anas})`);
  const mine = JSON.stringify(await callServerFn(getMyLoadout, undefined, accountToken(ANA)));
  ok(mine.includes(SWITCH), `her loadout says so (${mine})`);
  await put(accountToken(ANA), null);
  ok(wears(ANA) === "the Captain", "and as the Captain again");
  for (const id of ["relay", "luna", "surge", "bank", "veil"]) {
    await put(accountToken(ANA), `character.${id}`);
    ok(wears(ANA) === "the Captain", `Ana, who doesn't own ${id}, is refused`);
    await put(accountToken(DOT), `character.${id}`);
    ok(wears(DOT) === `character.${id}`, `Dot plays as ${id}`);
  }
  await put(accountToken(ANA), "game-skin.apex.molten-gold");
  ok(wears(ANA) === "the Captain", "no other item goes in the slot");
  await put(accountToken(ANA), SWITCH);
  for (const [what, sql] of [
    ["give itself an item", `INSERT INTO public.inventory_items (user_id, item_id, how) VALUES ('${BEN}', '${SWITCH}', 'earned')`],
    ["fill its own slot", `INSERT INTO public.loadout_slots (user_id, slot, item_id) VALUES ('${BEN}', 'character', '${SWITCH}')`],
    ["call the equip function", `SELECT public.economy_equip('${BEN}', 'character', '${SWITCH}')`],
    ["ask who an account plays as", `SELECT public.character_of('${ANA}')`],
    ["build a look", `SELECT public.look_with_character(NULL, '${SWITCH}', 'swing')`],
  ] as const) ok(!phone(BEN, sql).ok, `a phone can ${what}`);
  ok(!db.psql(`INSERT INTO public.loadout_slots (user_id, slot, item_id) VALUES ('${BEN}', 'character', '${SWITCH}')`).ok, "even the server can't put an unowned character in a slot");

  // 4. seats
  const ROOM = "00000000-0000-4000-9000-000000000001";
  const games = ["swing", "gridlock", "pool", "flip"];
  q(`INSERT INTO public.duels (id, room_code, round_order, puzzles_public, status, host_user_id) VALUES ('${ROOM}', 'CST1', '${JSON.stringify(games)}', '${JSON.stringify(games.map((type) => ({ type })))}', 'waiting', '${ANA}');
     INSERT INTO public.duel_players (duel_id, player_slot, display_name, user_id, character_id) VALUES
       ('${ROOM}', 1, 'Ana', '${ANA}', NULL), ('${ROOM}', 2, 'Ben', '${BEN}', '${SWITCH}'), ('${ROOM}', 3, 'Cat', '${CAT}', 'character.nobody');`);
  const SEATS = `SELECT string_agg(player_slot || ' ' || coalesce(character_id, '-'), ', ' ORDER BY player_slot) FROM public.duel_players WHERE duel_id = '${ROOM}'`;
  const [WORN, BARE] = [`1 ${SWITCH}, 2 -, 3 -`, "1 -, 2 -, 3 -"];
  ok(q(SEATS) === WORN, `seats as taken, whatever was sent (${q(SEATS)})`);
  for (const u of [ANA, BEN, CAT]) ok(phone(u, SEATS).out.trim().endsWith(WORN), "every phone in the room reads the same seats");
  phone(BEN, `UPDATE public.duel_players SET character_id = '${SWITCH}' WHERE duel_id = '${ROOM}' AND player_slot = 2`);
  ok(q(SEATS) === WORN, "a phone can't write its seat");
  await put(accountToken(ANA), null);
  ok(q(SEATS) === WORN, "a change in the lobby shows as the game starts");
  q(`UPDATE public.duels SET status = 'countdown' WHERE id = '${ROOM}'`);
  ok(q(SEATS) === BARE, `the game starts with what is equipped now (${q(SEATS)})`);
  await put(accountToken(ANA), SWITCH);
  q(`UPDATE public.duels SET status = 'in_progress' WHERE id = '${ROOM}'`);
  ok(q(SEATS) === BARE, "a change mid-game waits");

  // 5. results, first as the Captain and then, the next game, as Switch
  const result = (round: number) => `('${ROOM}', 1, ${round}, ${100 + round}, 'ans', ${40 + round}, '{"skin":"forged","character":"character.nobody"}'), ('${ROOM}', 2, ${round}, ${200 + round}, 'ans', ${40 + round}, '{"character":"${SWITCH}"}')`;
  const store = () => q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, score, answer, ms_remaining, look) VALUES ${[1, 2, 3, 4].map(result).join(", ")}`);
  const looks = (slot: number) => q(`SELECT string_agg(coalesce(look::text, '-'), ' ' ORDER BY round_number) FROM public.round_results WHERE duel_id = '${ROOM}' AND player_slot = ${slot}`);
  q(`INSERT INTO public.inventory_items (user_id, item_id, how) VALUES ('${ANA}', 'game-skin.cue-ball.galaxy-set', 'grant');
     INSERT INTO public.loadout_slots (user_id, slot, item_id) VALUES ('${ANA}', 'game-skin:pool', 'game-skin.cue-ball.galaxy-set');`);
  const POOL = `{"skin": "game-skin.cue-ball.galaxy-set"}`;
  store();
  ok(looks(1) === `- - ${POOL} -` && looks(2) === "- - - -", `played as the Captain: ${looks(1)}`);
  q(`UPDATE public.duels SET status = 'finished' WHERE id = '${ROOM}'`);
  ok(q(`SELECT public.restart_duel_room('${ROOM}', '${ANA}')`) === "t", "Play again runs");
  q(`UPDATE public.duels SET puzzles_public = '${JSON.stringify(games.map((type) => ({ type })))}' WHERE id = '${ROOM}'`);
  if (q(`SELECT status FROM public.duels WHERE id = '${ROOM}'`) !== "waiting") q(`UPDATE public.duels SET status = 'waiting' WHERE id = '${ROOM}'`);
  q(`UPDATE public.duels SET status = 'countdown' WHERE id = '${ROOM}'`);
  ok(q(SEATS) === WORN, `the next game takes the change (${q(SEATS)})`);
  store();
  const HIM = `{"character": "${SWITCH}"}`;
  ok(looks(1) === `${HIM} - ${POOL} ${HIM}` && looks(2) === "- - - -", `played as Switch: ${looks(1)} and ${looks(2)}`);
  ok(q(`SELECT count(*) FROM public.round_results WHERE duel_id = '${ROOM}' AND score = player_slot * 100 + round_number AND answer = 'ans' AND ms_remaining = 40 + round_number`) === "8", "scores, answers and times are as inserted");
  const DAILY = "00000000-0000-4000-9000-000000000002";
  q(`INSERT INTO public.async_rooms (id, kind, room_key, seed, round_count, opens_at, closes_at, puzzles_public)
       VALUES ('${DAILY}', 'daily_arcade', 'daily_arcade:2026-12-27', 7, 2, now(), now() + interval '1 day', '[{"type":"downhill"},{"type":"gridlock"}]');
     INSERT INTO public.async_attempts (room_id, user_id, display_name) VALUES ('${DAILY}', '${ANA}', 'Ana'), ('${DAILY}', '${BEN}', 'Ben');
     INSERT INTO public.async_results (room_id, attempt_id, user_id, round_number, started_at, score)
       SELECT '${DAILY}', a.id, a.user_id, r, now(), 50 + r FROM public.async_attempts a, generate_series(1, 2) r WHERE a.room_id = '${DAILY}';`);
  const daily = (u: string) => q(`SELECT string_agg(coalesce(look::text, '-'), ' ' ORDER BY round_number) FROM public.async_results WHERE room_id = '${DAILY}' AND user_id = '${u}'`);
  ok(daily(ANA) === `${HIM} -` && daily(BEN) === "- -", `the Daily: ${daily(ANA)} and ${daily(BEN)}`);
} catch (err) {
  ok(false, `harness: ${err instanceof Error ? err.message : String(err)}`);
} finally {
  await rest?.stop();
  db?.stop();
}
say(failures.length ? `cast-db-check: FAIL (${failures.length} of ${checks})\n${failures.map((f) => `  FAIL ${f}`).join("\n")}` : `cast-db-check: PASS (${checks} checks)`);
process.exit(failures.length ? 1 : 0);
