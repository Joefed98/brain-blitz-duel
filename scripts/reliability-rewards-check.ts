/**
 * reliability-rewards-check (ranked and economy fixes, 26 Dec 2026; docs/audit-dec26/ranked-economy-fixes.md E7, E8, E9
 * and E13): what is taken back, given back and claimed late. The server's own functions and Joe's, on a local PostgreSQL
 * with every migration applied.
 *
 * What it proves:
 * - E8: cleaning up test rewards takes what is left of them and no coin, ticket or freeze earned since, however often it
 *   is run; a refund gives back a spend and nothing else;
 * - E7: a second tap on a claimed reward never brings back what Joe has taken away, nor does one on a track taken away;
 * - E13: when the next season begins, the last one's rewards can still be claimed until their deadline, in that season
 *   and no other, with the play that arrives late counted;
 * - E9: a Plus member has the new season's premium track the day it begins, once, and one taken away stays away.
 *
 *   bun scripts/reliability-rewards-check.ts
 */
import { runReliability, uid } from "./fixtures/reliabilityHarness";
import { accountToken, callServerFn } from "./server-fn-harness";

await runReliability("reliability-rewards-check", "what is taken back, given back and claimed late is exactly what it should be.", async ({ check, section, q, throws }) => {
  const { flushAnalytics, recordEvents } = await import("../src/lib/data/events.server");
  const passServer = await import("../src/lib/pass/pass.server");
  const passFns = await import("../src/lib/pass/pass.functions");
  const plusServer = await import("../src/lib/plus/plus.server");
  /** With its events written: `q` holds this process up, so nothing may still be on its way to the database. */
  const quiet = <A extends unknown[], R>(fn: (...args: A) => Promise<R>) => (...args: A): Promise<R> => fn(...args).finally(flushAnalytics);
  const pass = { claimReward: quiet(passServer.claimReward), passViewFor: quiet(passServer.passViewFor) };
  const plus = { plusStatus: quiet(plusServer.plusStatus) };
  const economy = await import("../src/lib/economy/economy.server");
  const days = (await import("../src/lib/pass/ukDays")) as typeof import("../src/lib/pass/ukDays");
  const client = await (await import("../src/lib/data/db.server")).adminDb();

  const USERS = Array.from({ length: 30 }, (_, i) => uid(i + 1));
  const nameOf = (u: string) => `Rew_${String(USERS.indexOf(u)).padStart(2, "0")}`;
  q(`UPDATE public.catalogue_items SET withdrawn_at = NULL, withdrawn_note = NULL`);
  q(`INSERT INTO auth.users (id, is_anonymous, email) VALUES ${USERS.map((u, i) => `('${u}', false, 'r${i}@example.test')`).join(", ")}`);
  USERS.forEach((u, i) => q(`SELECT public.create_profile('${u}', '${nameOf(u)}', ${i % 8}::smallint, DATE '1990-01-01', NULL)`));
  q(`INSERT INTO shop.testers (user_id, note) SELECT u, 'reliability-rewards-check' FROM unnest(ARRAY[${USERS.map((u) => `'${u}'`).join(",")}]::uuid[]) AS u ON CONFLICT DO NOTHING`);
  let next = 0;
  const fresh = () => USERS[next++]!;
  const DAY = 86_400_000;
  const iso = (ms: number) => new Date(ms).toISOString();

  const balance = (u: string) => Number(q(`SELECT coalesce((SELECT balance FROM public.coin_wallets WHERE user_id = '${u}'), 0)`));
  const freezes = (u: string) => Number(q(`SELECT coalesce((SELECT count FROM public.consumable_balances WHERE user_id = '${u}' AND kind = 'streak_freeze'), 0)`));
  // One event on its own first: a level jump writes 60 at once, more than the harness has connections to learn a function on.
  recordEvents({ event: "coins_credited", playerId: USERS[29]!, props: { reason: "check", amount: 1 } });
  await flushAnalytics();
  let key = 0;
  const credit = (u: string, n: number, reason: string) => q(`SELECT public.economy_credit('${u}', ${n}, '${reason}', NULL, NULL, 'k${key++}') ->> 'line_id'`);
  const spend = (u: string, n: number, reason = "shop_purchase") => q(`SELECT public.economy_spend('${u}', ${n}, '${reason}', NULL, NULL, 'k${key++}') ->> 'line_id'`);
  const freeze = (u: string, n: number, reason: string) =>
    n > 0
      ? q(`SELECT public.economy_grant_consumable('${u}', 'streak_freeze', ${n}, '${reason}', NULL, NULL, 'k${key++}')`)
      : q(`SELECT economy.post_consumable('${u}', 'streak_freeze', ${n}, 'streak_freeze_used', NULL, NULL, 'k${key++}')`);

  /* ------------------------------------------------------------------ E8 */

  const cleanups = {
    "pass rewards": { reason: "test_pass_reward", run: (u: string) => q(`SELECT pass.remove_test_season_rewards('check', '${nameOf(u)}')`) },
    "Plus rewards": { reason: "plus_test_monthly", run: (u: string) => q(`SELECT plus.remove_test_rewards('check', '${nameOf(u)}')`) },
  };
  for (const [name, { reason, run }] of Object.entries(cleanups))
    await section(`${name} taken back`, async () => {
      for (const [how, spent, held] of [["all spent", 500, 1000], ["part spent", 200, 1000], ["none spent", 0, 1000]] as const) {
        const u = fresh();
        credit(u, 500, reason);
        freeze(u, 2, reason);
        if (spent) spend(u, spent);
        if (spent) freeze(u, spent === 500 ? -2 : -1, "");
        const left = 500 - spent;
        run(u);
        check(balance(u) === 0 && freezes(u) === 0, `${how}: what was left goes (${balance(u)} coins, ${freezes(u)} freezes)`);
        credit(u, held, "badge_reward");
        freeze(u, 3, "pass_reward");
        run(u);
        run(u);
        check(balance(u) === held && freezes(u) === 3, `${how} (${left} left): run twice more after real earnings, none of those go (${balance(u)} coins, ${freezes(u)} freezes)`);
      }
      const u = fresh();
      credit(u, 500, reason);
      spend(u, 500);
      credit(u, 700, "badge_reward");
      run(u);
      check(balance(u) === 700, `first run after the test coins were spent and real ones earned: the real ones stay (${balance(u)})`);
      const v = fresh();
      credit(v, 300, "badge_reward");
      credit(v, 500, reason);
      const bought = spend(v, 600);
      q(`SELECT public.economy_refund('${v}', ${bought})`);
      run(v);
      check(balance(v) === 300, `a purchase given back restores the coins it used, so both kinds are told apart (${balance(v)})`);
    });

  await section("a test pack taken back", async () => {
    const u = fresh();
    const line = credit(u, 500, "test_purchase");
    spend(u, 500);
    const none = JSON.parse(q(`SELECT shop.remove_test_purchase(${line}, 'check', true)`)) as { status: string };
    credit(u, 400, "badge_reward");
    const again = JSON.parse(q(`SELECT shop.remove_test_purchase(${line}, 'check', true)`)) as { status: string };
    check(none.status === "nothing_left" && again.status === "already_removed" && balance(u) === 400, `a spent pack is closed, and real coins earned later stay (${none.status}, ${again.status}, ${balance(u)})`);
  });

  await section("refunds", async () => {
    const u = fresh();
    credit(u, 1000, "badge_reward");
    const taken = q(`SELECT economy.post_coins('${u}', -300, 'test_pass_reward_removed', NULL, NULL, 'clawback') ->> 'line_id'`);
    const joe = q(`SELECT economy.post_coins('${u}', -200, 'admin_adjustment', NULL, NULL, 'adjust') ->> 'line_id'`);
    const statuses = [taken, joe].map((id) => (JSON.parse(q(`SELECT public.economy_refund('${u}', ${id})`)) as { status: string }).status);
    check(statuses.every((s) => s === "not_a_spend") && balance(u) === 500, `a clawback or an adjustment can't be refunded (${statuses.join()}, ${balance(u)})`);
    q(`SELECT public.tournament_ensure_event('score_attack:2027-01-04', 'score_attack', 'Check', 'pinball', now() + interval '1 day', now() + interval '2 days')`);
    const entry = spend(u, 100, "tournament_entry");
    q(`INSERT INTO public.tournament_entries (event_id, user_id, entry, ledger_id) VALUES ('score_attack:2027-01-04', '${u}', 'coins', ${entry})`);
    const early = (await economy.refundCoins(client, u, Number(entry))).status;
    check(early === "event_on" && balance(u) === 400, `an entry to an event still on isn't refunded behind its back (${early})`);
    const off = JSON.parse(q(`SELECT public.tournament_cancel('score_attack:2027-01-04', 'check')`)) as { refunded: number };
    check(off.refunded === 1 && balance(u) === 500, "calling the event off gives it back, with the seat");
    const bought = spend(u, 50);
    check((await economy.refundCoins(client, u, Number(bought))).status === "refunded" && balance(u) === 500, "a shop purchase is refunded as before");
  });

  /* ------------------------------------------------------------------ E7 */

  q(`SELECT pass.start_test_season('reliability-rewards-check')`);
  q(`UPDATE public.pass_seasons SET starts_at = now() - interval '1 day' WHERE id = 'test'`);
  const epochOf = (id: string) => Number(q(`SELECT floor(extract(epoch FROM starts_at) * 1000)::bigint FROM public.pass_seasons WHERE id = '${id}'`));
  /** Every level of a season reached. */
  const top = (u: string, id: string) =>
    q(`INSERT INTO public.pass_joules (season_id, epoch, user_id, source_key, kind, uk_day, at, base, amount) VALUES ('${id}', ${epochOf(id)}, '${u}', 'check:top', 'star', current_date, now(), 1000000, 1000000)`);
  const owns = (u: string, item: string) => q(`SELECT count(*) FROM public.inventory_items WHERE user_id = '${u}' AND item_id = '${item}'`) === "1";
  const claimRpc = (u: string, id: string, track: string, level: number, reward: object) =>
    JSON.parse(q(`SELECT public.pass_claim_reward('${u}', '${id}', ${epochOf(id)}, '${track}', ${level}, '${JSON.stringify(reward)}'::jsonb, 'test_pass_reward', 'late:${u}:${track}:${level}')`)) as { status: string; paid: string | null };
  const { rewardAt } = await import("../src/lib/pass/rewards");

  await section("a second tap after a clean-up", async () => {
    const u = fresh();
    top(u, "test");
    const [item, title] = [rewardAt("free", 6)!, rewardAt("free", 40)!];
    if (item.kind !== "item" || title.kind !== "title") throw new Error("the free track's level 6 item and level 40 title have moved");
    await pass.claimReward(client, u, { track: "free", level: 6 }, Date.now());
    await pass.claimReward(client, u, { track: "free", level: 40 }, Date.now());
    const had = owns(u, item.item);
    q(`SELECT pass.remove_test_season_rewards('check', '${nameOf(u)}')`);
    const late = [claimRpc(u, "test", "free", 6, item), claimRpc(u, "test", "free", 40, title)];
    const titles = q(`SELECT count(*) FROM public.pass_title_unlocks WHERE user_id = '${u}'`);
    check(had && !owns(u, item.item) && titles === "0" && late.every((l) => l.status === "duplicate"), `neither the item nor the title comes back (${late.map((l) => l.status).join()}, ${titles})`);
  });

  await section("a premium claim as the track is taken away", async () => {
    const u = fresh();
    top(u, "test");
    q(`SELECT public.pass_grant_premium('${u}', 'test', 'test', 'check:${u}')`);
    const coins = Array.from({ length: 60 }, (_, i) => i + 1).find((l) => rewardAt("premium", l)?.kind === "coins")!;
    q(`UPDATE public.pass_premium SET removed_at = now(), removed_note = 'check' WHERE user_id = '${u}'`);
    const before = balance(u);
    const late = claimRpc(u, "test", "premium", coins, rewardAt("premium", coins)!);
    check(late.status === "needs_premium" && balance(u) === before, `asked for again under the track's own lock: nothing is paid (${late.status})`);
  });
  q(`SELECT pass.end_test_season('check')`);
  q(`UPDATE public.pass_seasons SET ends_at = now() - interval '40 days', starts_at = now() - interval '60 days' WHERE id = 'test'`);

  /* ------------------------------------------------------------------ E13 */

  const NOW = Date.now();
  // Season 1 ended yesterday; season 2 began that moment.
  q(`SELECT pass.set_season_dates('s1', '${iso(NOW - 30 * DAY)}', '${iso(NOW - DAY)}', 'check')`);
  q(`SELECT pass.create_season('s2', 'Next Season', 'check')`);
  q(`SELECT pass.set_season_dates('s2', '${iso(NOW - DAY)}', '${iso(NOW + 60 * DAY)}', 'check')`);
  const s1 = { id: "s1", epoch: epochOf("s1") };
  const s2 = { id: "s2", epoch: epochOf("s2") };
  const claimsOf = (u: string) => q(`SELECT coalesce(string_agg(season_id || ':' || track || ':' || level, ',' ORDER BY season_id, level), '') FROM public.pass_claims WHERE user_id = '${u}'`);

  await section("the last season's rewards after the next begins", async () => {
    const u = fresh();
    top(u, "s1");
    const now = await pass.passViewFor(client, u, NOW, true);
    check(now.open && now.season.id === "s2" && now.others?.[0]?.id === "s1" && now.others[0].claimable > 0, `the new season's pass says what waits in the last one (${now.open ? now.others?.[0]?.claimable : "closed"})`);
    const old = await pass.passViewFor(client, u, NOW, true, s1);
    check(old.open && old.season.id === "s1" && old.season.ended && old.levels[1]!.free!.state === "claimable", "and its own page opens, with its rewards to claim");
    const got = await pass.claimReward(client, u, { track: "free", level: 2, season: s1 }, NOW, true);
    check(got.ok && got.view.season.id === "s1" && claimsOf(u) === "s1:free:2", `a claim there is that season's (${claimsOf(u)})`);
    const phone = (await callServerFn(passFns.claimPassRewardFn, { track: "free", level: 4, season: s1 }, accountToken(u))) as { ok: boolean };
    await flushAnalytics();
    check(phone.ok && claimsOf(u) === "s1:free:2,s1:free:4", `the phone's own call names its season too (${claimsOf(u)})`);
  });

  await section("a stale tap", async () => {
    const u = fresh();
    top(u, "s1");
    top(u, "s2");
    const after = NOW + 20 * DAY;
    const out = await pass.claimReward(client, u, { track: "free", level: 2, season: s1 }, after, true);
    check(!out.ok && out.reason === "season_closed" && claimsOf(u) === "", `past the deadline it is refused, and never claims the new season's level (${out.ok ? "claimed" : out.reason}; ${claimsOf(u)})`);
    const wrong = await pass.claimReward(client, u, { track: "free", level: 2, season: { id: "s2", epoch: s2.epoch + 1 } }, NOW, true);
    check(!wrong.ok && claimsOf(u) === "", "nor does one from another start of the season");
    const older = await pass.claimReward(client, u, { track: "free", level: 2 }, NOW, true);
    check(older.ok && claimsOf(u) === "s2:free:2", "a phone that names none claims in the season it is shown, as before");
  });

  await section("play that arrives late", async () => {
    const u = fresh();
    await pass.passViewFor(client, u, NOW, true);
    // Stars earned in season 1's last hour, stored after season 2 began.
    q(`INSERT INTO public.practice_progress (user_id, game_id, level, best_score, star_score, star_at) SELECT '${u}', g, 'classic', 200, 200, '${iso(NOW - DAY - 3_600_000)}' FROM unnest(ARRAY['sudoku','flood','laser','tents','unblock','chain','bridges','fences','pipes','maze','lightup','hanoi','target','kakuro','wordsearch']) g`);
    const view = await pass.passViewFor(client, u, NOW, true);
    const [one, two] = ["s1", "s2"].map((id) => Number(q(`SELECT coalesce(sum(amount), 0) FROM public.pass_joules WHERE user_id = '${u}' AND season_id = '${id}' AND kind = 'star'`)));
    check(one! >= 1000 && two === 0 && view.open && (view.others?.length ?? 0) <= 1, `it fills the season it was played in and not the new one (${one}, ${two})`);
  });

  await section("the deadline and the UK clocks", async () => {
    const at = (s: string) => Date.parse(s);
    const later = (s: string) => iso(days.ukDaysLater(at(s), 14));
    check(later("2027-01-10T00:00:00Z") === "2027-01-24T00:00:00.000Z", "in winter, 14 days on");
    check(later("2027-10-24T23:00:00Z") === "2027-11-08T00:00:00.000Z", `clocks back in between: midnight to midnight in the UK, an hour more (${later("2027-10-24T23:00:00Z")})`);
    check(later("2027-03-21T00:00:00Z") === "2027-04-04T00:00:00.000Z", `clocks forward in between: never less than 14 whole days (${later("2027-03-21T00:00:00Z")})`);
    const end = at("2027-10-24T23:00:00Z");
    q(`UPDATE public.pass_seasons SET starts_at = '${iso(end - 30 * DAY)}', ends_at = '${iso(end)}' WHERE id = 's1'`);
    q(`UPDATE public.pass_seasons SET starts_at = '${iso(end)}', ends_at = NULL WHERE id = 's2'`);
    const u = fresh();
    const ref = { id: "s1", epoch: end - 30 * DAY };
    const [just, past] = [await pass.passViewFor(client, u, end + 14 * DAY + 3_599_000, true, ref), await pass.passViewFor(client, u, end + 14 * DAY + 3_600_000, true, ref)];
    check(just.open && !past.open && just.season.claimBy === "2027-11-08T00:00:00.000Z", "the pass keeps to it, to the second, and says it");
  });

  /* ------------------------------------------------------------------ E9 */

  await section("a season that begins mid-month", async () => {
    q(`UPDATE public.pass_seasons SET starts_at = '${iso(NOW - 30 * DAY)}', ends_at = NULL WHERE id = 's1'`);
    q(`UPDATE public.pass_seasons SET starts_at = NULL, ends_at = NULL WHERE id = 's2'`);
    const u = fresh();
    q(`SELECT plus.start_test('${nameOf(u)}', 'monthly', 'check')`);
    const premium = () => q(`SELECT coalesce(string_agg(season_id || CASE WHEN removed_at IS NULL THEN '' ELSE '-' END, ',' ORDER BY season_id), '') FROM public.pass_premium WHERE user_id = '${u}'`);
    const first = await plus.plusStatus(client, u, Date.now());
    check(premium() === "s1" && first.premiumPass && first.monthsPaid === 1, `the first month gives the season's premium track (${premium()})`);
    const coins = balance(u);
    q(`UPDATE public.pass_seasons SET ends_at = '${iso(NOW - 3_600_000)}' WHERE id = 's1'`);
    q(`UPDATE public.pass_seasons SET starts_at = '${iso(NOW - 3_600_000)}' WHERE id = 's2'`);
    const second = await plus.plusStatus(client, u, Date.now());
    check(premium() === "s1,s2" && second.premiumPass, `a new season the same month: its track too, that day (${premium()})`);
    await plus.plusStatus(client, u, Date.now());
    check(premium() === "s1,s2" && balance(u) === coins && freezes(u) === 2, "once, and the month's coins and freezes aren't paid again");
    q(`UPDATE public.pass_premium SET removed_at = now(), removed_note = 'check' WHERE user_id = '${u}' AND season_id = 's2'`);
    await plus.plusStatus(client, u, Date.now());
    q(`UPDATE public.plus_memberships SET started_at = now() - interval '32 days' WHERE user_id = '${u}'`);
    const third = await plus.plusStatus(client, u, Date.now());
    check(premium() === "s1,s2-" && !third.premiumPass, `one taken away stays away, the next month too (${premium()})`);
  });

  await section("months paid", async () => {
    const u = fresh();
    q(`SELECT plus.start_test('${nameOf(u)}', 'monthly', 'check')`);
    const { clearFaults, fault } = await import("./fixtures/dbFaults");
    fault({ on: "rpc/economy_credit" });
    const status = await plus.plusStatus(client, u, Date.now()).catch(() => null);
    clearFaults();
    check(balance(u) === 0 && (status === null || status.monthsPaid === 0), `a month whose coins couldn't be paid isn't said to be paid (${status?.monthsPaid ?? "an error"})`);
    check((await plus.plusStatus(client, u, Date.now())).monthsPaid === 1 && balance(u) === 200, "and is paid at the next look");
  });
  check(!(await throws(async () => undefined)), "the check ran to the end");
});
