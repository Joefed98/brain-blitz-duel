/**
 * reliability-economy-check (server reliability, 24 Dec 2026; docs/audit-dec24/server-and-data.md findings 8, 9 and
 * 10): Practice progress, shop purchases and pass claims when the database fails. The real server code on a local
 * PostgreSQL 16 with every migration applied; chosen requests answer supabase-js's usual `{ data: null, error }` and
 * nothing throws (scripts/fixtures/dbFaults.ts). No browser.
 *
 * What it proves:
 * - a stored practice run whose count failed is said to be still saving, and is counted (once, star and best) by the
 *   next read of the player's progress; an example, a flagged run, another player's or one graded a moment ago never is;
 * - a purchase, a bundle or an equip that went through is answered as done whatever fails after it; one whose answer
 *   was lost is found under its own request id, by the server or by the phone's repeat, and never charged twice;
 * - a pass reward and its claim are stored together or not at all, and a claim an earlier build left half made is
 *   finished without paying again.
 *
 *   bun scripts/reliability-economy-check.ts
 */
import { clearFaults, fault } from "./fixtures/dbFaults";
import { runReliability, uid } from "./fixtures/reliabilityHarness";
import { accountToken, callServerFn } from "./server-fn-harness";

await runReliability("reliability-economy-check", "a practice run, a purchase and a pass reward are each stored whole, once, and answered as what was stored.", async ({ check, section, q, throws }) => {
  const practice = await import("../src/lib/duel/practice.functions");
  const { progressFor } = await import("../src/lib/practice/progress.server");
  const economy = await import("../src/lib/economy/economy.server");
  const shop = await import("../src/lib/shop/shop.server");
  const pass = await import("../src/lib/pass/pass.server");
  const { rewardAt } = await import("../src/lib/pass/rewards");
  const { adminDb } = await import("../src/lib/data/db.server");
  const client = await adminDb();

  const USERS = Array.from({ length: 30 }, (_, i) => uid(i + 1));
  q(`UPDATE public.catalogue_items SET withdrawn_at = NULL, withdrawn_note = NULL`);
  q(`INSERT INTO auth.users (id, is_anonymous, email) VALUES ${USERS.map((u, i) => `('${u}', false, 'e${i}@example.test')`).join(", ")}`);
  USERS.forEach((u, i) => q(`SELECT public.create_profile('${u}', 'Econ_${String(i).padStart(2, "0")}', ${i % 32}::smallint, DATE '1990-01-01', NULL)`));
  q(`INSERT INTO shop.testers (user_id, note) SELECT u, 'reliability-economy-check' FROM unnest(ARRAY[${USERS.map((u) => `'${u}'`).join(",")}]::uuid[]) AS u ON CONFLICT DO NOTHING`);
  USERS.forEach((u) => q(`SELECT public.economy_credit('${u}', 100000, 'admin_adjustment', NULL, NULL, 'seed:${u}')`));
  let next = 0;
  const fresh = () => USERS[next++]!;
  const NOW = Date.now();

  /* ---------------------------------------------------------------- finding 8 */

  const counted = (u: string) => q(`SELECT coalesce(string_agg(game_id || ':' || best_score || ':' || (star_at IS NOT NULL)::text, ','), '-') FROM public.practice_progress WHERE user_id = '${u}'`);
  const uncounted = (u: string) => q(`SELECT count(*) FROM public.practice_plays WHERE user_id = '${u}' AND progress_counted_at IS NULL`);
  /** One practice round of Box Six, dealt and graded with no answer, through the phone's own calls. */
  const playOne = async (u: string) => {
    const token = accountToken(u);
    const deal = await callServerFn(practice.practiceGenerateFn, { type: "sudoku" }, token);
    return callServerFn(practice.practiceGradeFn, { puzzle: deal.puzzle, sealed: deal.sealed, answer: "", msRemaining: 30_000 }, token);
  };
  const later = () => Date.now() + 60_000;

  await section("a clean run", async () => {
    const u = fresh();
    const r = await playOne(u);
    check(r.progress?.counted === true && !r.progress.pending && counted(u) === "sudoku:0:false", `a clean run is counted as it is graded (${counted(u)})`);
  });

  await section("a count that failed once", async () => {
    const u = fresh();
    const f = fault({ on: "rpc/practice_record_play", times: 1 });
    const r = await playOne(u);
    check(f.hits === 1 && r.progress?.counted === true && counted(u) === "sudoku:0:false", "one failed count is asked again before the grade is answered");
  });

  for (const mode of ["refused", "lost"] as const)
    await section(`a count ${mode}`, async () => {
      const u = fresh();
      const f = fault({ on: "rpc/practice_record_play", mode });
      const r = await playOne(u);
      clearFaults();
      check(f.hits === 2 && r.score === 0 && r.progress?.pending === true && r.progress.counted === false, `count ${mode}: the grade stands and says the run is still being saved (${JSON.stringify(r.progress)})`);
      check(r.playId !== null, `count ${mode}: the stored run is still known by its id`);
      const view = await progressFor(client, u, later());
      check(view.games["sudoku"]?.classic?.best === 0 && uncounted(u) === "0" && !view.pending, `count ${mode}: the next read of the progress has it (${counted(u)})`);
    });

  await section("a star left uncounted", async () => {
    const [u, other] = [fresh(), fresh()];
    const row = (user: string, game: string, score: number, more = "false, false", ago = "5 minutes") =>
      q(`INSERT INTO public.practice_plays (user_id, game_id, revision, score, is_correct, timed_out, duration_ms, time_limit_ms, ms_remaining, example, flagged, level, created_at)
         VALUES ('${user}', '${game}', '{}', ${score}, true, false, 1000, 60000, 59000, ${more}, 'classic', now() - interval '${ago}')`);
    // The fresh start is the migration's own moment in this database: moved back so five minutes ago is after it.
    q(`UPDATE public.practice_progress_start SET fresh_start_at = now() - interval '1 day'`);
    row(u, "sudoku", 180);
    row(u, "flow", 190, "true, false");
    row(u, "tubes", 190, "false, true");
    row(u, "target", 190, "false, false", "1 second");
    row(other, "sudoku", 199);
    const f = fault({ on: "rpc/practice_record_play" });
    const behind = await progressFor(client, u, Date.now());
    clearFaults();
    check(f.hits === 1 && behind.pending === 1 && behind.stars === 0, `still failing: the progress says one run is still to come (${behind.pending})`);
    fault({ on: "practice_plays", method: "GET" });
    check(await throws(() => progressFor(client, u, Date.now())), "unreadable runs: an error, never progress with a star missing");
    clearFaults();
    for (const on of ["practice_progress_start", "gem_unlocks", "practice_progress"]) {
      fault({ on, method: "GET" });
      check(await throws(() => progressFor(client, u, Date.now())), `${on} unreadable: an error, never progress with something missing`);
      clearFaults();
    }
    const view = await progressFor(client, u, Date.now());
    check(view.stars === 1 && counted(u) === "sudoku:180:true", `the qualifying run earns its star and best; the example, the flagged run and one still being graded don't (${counted(u)})`);
    check(uncounted(other) === "1", "another player's run is not touched");
    const again = await progressFor(client, u, Date.now());
    check(again.stars === 1 && again.games["sudoku"]?.classic?.best === 180, "and it is counted once");
  });

  /* ---------------------------------------------------------------- finding 9 */

  const balance = (u: string) => Number(q(`SELECT balance FROM public.coin_wallets WHERE user_id = '${u}'`));
  const has = (u: string, id: string) => q(`SELECT count(*) FROM public.inventory_items WHERE user_id = '${u}' AND item_id = '${id}'`) === "1";
  const lines = (u: string) => q(`SELECT count(*) FROM public.coin_ledger WHERE user_id = '${u}' AND amount < 0`);
  const request = (n: string) => `request-${n.padStart(8, "0")}`;
  const item = (await shop.shelfItems(client)).find((i) => (i.priceCoins ?? 0) > 0)!;

  await section("a purchase with the catalogue failing after it", async () => {
    const u = fresh();
    economy.forgetCatalogueCache();
    const f = fault({ on: "catalogue_items", method: "GET" });
    const out = await economy.purchaseItem(client, { userId: u, itemId: item.id, key: "shop:check:after" }).catch(() => null);
    clearFaults();
    check(f.hits > 0 && out?.status === "purchased" && has(u, item.id) && balance(u) === 100_000 - item.priceCoins!, `the purchase is answered as made (${out?.status ?? "threw"})`);
    economy.forgetCatalogueCache();
    fault({ on: "catalogue_items", method: "GET" });
    const equipped = await throws(async () => {
      const granted = await economy.grantItem(client, { userId: fresh(), itemId: item.id, how: "grant" });
      if (granted !== "granted") throw new Error(granted);
    });
    check(!equipped, "and so is an item given");
    clearFaults();
    economy.forgetCatalogueCache();
  });

  await section("a purchase whose answer was lost", async () => {
    const u = fresh();
    const f = fault({ on: "rpc/economy_purchase_item", mode: "lost", times: 1 });
    const out = await shop.buyItem(client, u, item.id, request("1"), NOW).catch(() => null);
    clearFaults();
    check(f.hits === 1 && out?.ok === true && has(u, item.id) && balance(u) === 100_000 - item.priceCoins! && lines(u) === "1", `one lost answer: found under its own request, charged once (${JSON.stringify(out)})`);
    const v = fresh();
    fault({ on: "rpc/economy_purchase_item", mode: "lost" });
    check(await throws(() => shop.buyItem(client, v, item.id, request("2"), NOW)), "every answer lost: an error to try again");
    clearFaults();
    const again = await shop.buyItem(client, v, item.id, request("2"), NOW);
    check(again.ok && again.status === "duplicate" && again.balance === balance(v) && balance(v) === 100_000 - item.priceCoins! && lines(v) === "1", "and the phone's repeat is answered with the purchase, charged once");
    fault({ on: "rpc/economy_purchase_item" });
    const w = fresh();
    check((await throws(() => shop.buyItem(client, w, item.id, request("3"), NOW))) && balance(w) === 100_000 && !has(w, item.id), "refused: nothing taken and nothing given");
  });

  await section("a bundle whose answer was lost", async () => {
    const u = fresh();
    const offer = await shop.offerFor(client, new Set(), NOW);
    check(offer.week !== null, "this week has a bundle");
    fault({ on: "rpc/shop_purchase_bundle", mode: "lost" });
    const first = await shop.buyBundle(client, u, request("4"), NOW);
    clearFaults();
    const [left, taken] = [balance(u), lines(u)];
    check(!first.ok && left < 100_000, "every answer lost: an error, though it went through");
    const again = await shop.buyBundle(client, u, request("4"), NOW);
    check(again.ok && again.status === "duplicate" && again.balance === left && balance(u) === left && lines(u) === taken, `the phone's repeat is answered with the bundle, not "already owned" (${JSON.stringify(again)})`);
    const other = await shop.buyBundle(client, u, request("5"), NOW);
    check(!other.ok && other.reason === "owned" && balance(u) === left, "a new request for it is still refused as owned");
    fault({ on: "coin_ledger", method: "GET" });
    check(await throws(() => shop.buyBundle(client, u, request("4"), NOW)), "an unreadable ledger is an error, never \"already owned\"");
    clearFaults();
    const v = fresh();
    fault({ on: "rpc/shop_purchase_bundle", mode: "lost", times: 1 });
    const one = await shop.buyBundle(client, v, request("6"), NOW);
    check(one.ok && balance(v) === left && lines(v) === taken, "one lost answer: found under its own request, charged once");
  });

  /* ---------------------------------------------------------------- finding 10 */

  q(`SELECT pass.start_test_season('reliability-economy-check')`);
  q(`UPDATE public.pass_seasons SET starts_at = now() - interval '1 day' WHERE id = 'test'`);
  /** A player with every level reached and the premium track. */
  const topPlayer = async () => {
    const u = fresh();
    const view = await pass.passViewFor(client, u, Date.now());
    if (!view.open) throw new Error(`pass: ${view.reason}`);
    q(`INSERT INTO public.pass_joules (season_id, epoch, user_id, source_key, kind, uk_day, at, base, amount)
       SELECT 'test', epoch, '${u}'::uuid, 'check:top', 'star', current_date, now(), 1000000, 1000000 FROM public.pass_members WHERE user_id = '${u}'
       UNION ALL SELECT 'test', floor(extract(epoch FROM starts_at) * 1000)::bigint, '${u}'::uuid, 'check:top', 'star', current_date, now(), 1000000, 1000000 FROM public.pass_seasons
        WHERE id = 'test' AND NOT EXISTS (SELECT 1 FROM public.pass_members WHERE user_id = '${u}')`);
    q(`SELECT public.pass_grant_premium('${u}', 'test', 'plus', 'check:${u}')`);
    // The premium track's own first reward arrives with this look, so nothing below counts it.
    await pass.passViewFor(client, u, Date.now());
    return u;
  };
  const claims = (u: string, track: string, level: number) => q(`SELECT count(*) FROM public.pass_claims WHERE user_id = '${u}' AND track = '${track}' AND level = ${level}`);
  /** Everything a reward could have added to the account. */
  const holding = (u: string) =>
    q(`SELECT (SELECT balance FROM public.coin_wallets WHERE user_id = '${u}') || '/' || (SELECT count(*) FROM public.inventory_items WHERE user_id = '${u}') || '/' ||
       (SELECT coalesce(sum(count), 0) FROM public.consumable_balances WHERE user_id = '${u}') || '/' || (SELECT count(*) FROM public.pass_title_unlocks WHERE user_id = '${u}')`);
  const rewards = (["free", "premium"] as const).flatMap((track) => Array.from({ length: 60 }, (_, i) => ({ track, level: i + 1, reward: rewardAt(track, i + 1) }))).filter((r) => r.reward);
  const kinds = ["coins", "item", "ticket", "freeze", "title"].map((k) => rewards.find((r) => r.reward!.kind === k)).filter((r) => r !== undefined);
  check(kinds.length === 5, `the pass pays coins, items, tickets, freezes and titles (${kinds.length})`);
  const stateOf = (view: Awaited<ReturnType<typeof pass.passViewFor>>, track: "free" | "premium", level: number) => (view.open ? view.levels[level - 1]![track]!.state : "closed");

  for (const { track, level, reward } of kinds)
    await section(`a claim of ${reward!.kind}`, async () => {
      const u = await topPlayer();
      const before = holding(u);
      // The claim's own insert fails inside the database, after the reward has been paid.
      q(`CREATE OR REPLACE FUNCTION public.check_refuse() RETURNS trigger LANGUAGE plpgsql AS $f$ BEGIN RAISE EXCEPTION 'claim refused by the check'; END $f$;
         CREATE TRIGGER check_refuse BEFORE INSERT ON public.pass_claims FOR EACH ROW EXECUTE FUNCTION public.check_refuse()`);
      const failed = await throws(() => pass.claimReward(client, u, { track, level }, Date.now()));
      q(`DROP TRIGGER check_refuse ON public.pass_claims`);
      check(failed && holding(u) === before && claims(u, track, level) === "0", `${reward!.kind}: a claim that can't be recorded pays nothing (${before} → ${holding(u)})`);
      check(stateOf(await pass.passViewFor(client, u, Date.now()), track, level) === "claimable", `${reward!.kind}: and the pass still offers it, truly`);
      const ok = await pass.claimReward(client, u, { track, level }, Date.now());
      const after = holding(u);
      check(ok.ok && after !== before && claims(u, track, level) === "1" && stateOf(ok.view, track, level) === "claimed", `${reward!.kind}: tried again, it is paid and claimed (${after})`);
      await pass.claimReward(client, u, { track, level }, Date.now());
      check(holding(u) === after && claims(u, track, level) === "1", `${reward!.kind}: a second tap pays nothing more`);
      // Left half made by an earlier build: paid, never recorded.
      q(`DELETE FROM public.pass_claims WHERE user_id = '${u}' AND track = '${track}' AND level = ${level}`);
      const mended = await pass.claimReward(client, u, { track, level }, Date.now());
      check(mended.ok && holding(u) === after && claims(u, track, level) === "1", `${reward!.kind}: one an earlier build left paid and unclaimed is claimed without paying again`);
    });

  await section("a claim whose answer was lost", async () => {
    const u = await topPlayer();
    const { track, level } = kinds[0]!;
    fault({ on: "rpc/pass_claim_reward", mode: "lost" });
    fault({ on: "rpc/pass_record_claim", mode: "lost" });
    check(await throws(() => pass.claimReward(client, u, { track, level }, Date.now())), "lost answer: an error to try again");
    clearFaults();
    const [after, view] = [holding(u), await pass.passViewFor(client, u, Date.now())];
    check(stateOf(view, track, level) === "claimed", "lost answer: the pass shows it claimed");
    await pass.claimReward(client, u, { track, level }, Date.now());
    check(holding(u) === after, "lost answer: and it is paid once");
  });
});
