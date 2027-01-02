/** What one player does on their own (or against somebody who isn't there): the Daily, challenges, practice, Ranked, the shop, a tournament. */
import { mergePuzzle } from "../../src/lib/duel/secrets";
import type { PuzzleData } from "../../src/lib/duel/types";
import { planFor } from "../room-playthrough/answers";
import { pageSampler } from "../room-playthrough/sampler";
import { account, db, guest, sleep, type Any, type Hunt, type Pace, type Phone } from "./kit";
import { playByHand, roundScreen } from "./play";

const ready = async (p: Phone) => { await p.context.addInitScript(pageSampler); await p.page.addInitScript(pageSampler); };
const ON = /^(ready|i.m in|let.s go|continue|next|next round|see results|results|see your results|skip|done|got it|carry on)\b/i;

/** The round on this phone answered in full: with the database's secrets for it (a room, a Daily, a challenge), else as the phone has it (practice). */
async function answer(p: Phone, pick: number): Promise<boolean> {
  const live = (await p.page.evaluate(() => (window as any).__rp?.props?.()?.puzzle ?? null).catch(() => null)) as Any | null;
  if (!live) return false;
  const sql = await db();
  const rows = [
    ...(await sql`SELECT d.puzzles_public AS a, s.puzzles_private AS b FROM public.duel_secrets s JOIN public.duels d ON d.id = s.duel_id ORDER BY d.created_at DESC LIMIT 8`.catch(() => [])),
    ...(await sql`SELECT r.puzzles_public AS a, s.puzzles_private AS b FROM public.async_room_secrets s JOIN public.async_rooms r ON r.id = s.room_id ORDER BY r.created_at DESC LIMIT 8`.catch(() => [])),
  ] as Any[];
  const whole = rows.flatMap((r) => ((r["a"] ?? []) as Any[]).map((pub, i) => ({ pub, secret: (r["b"] ?? [])[i] }))).find(({ pub }) => pub?.["type"] === live["type"] && Object.entries(pub).every(([k, v]) => JSON.stringify(live[k]) === JSON.stringify(v)));
  try {
    const plan = planFor((whole ? mergePuzzle(whole.pub as never, whole.secret) : live) as PuzzleData, pick);
    return !!plan.answer && (await p.page.evaluate((a) => (window as any).__rp.submit(a) as boolean, plan.answer)) === true;
  } catch (e) {
    console.log(`no answer for ${live["type"]}: ${String(e).slice(0, 160)}`);
    return false;
  }
}

/** Plays whatever rounds come until `end` shows, noting each screen and how long it stood. */
export async function playOn(h: Hunt, p: Phone, end: string, o: { ms: number; hands?: number; pick?: number; reloadIn?: number } = { ms: 240_000 }): Promise<boolean> {
  const until = Date.now() + o.ms;
  let was = "", from = Date.now(), rounds = 0, sent = "";
  while (Date.now() < until) {
    if (await p.page.locator(end).filter({ visible: true }).first().isVisible().catch(() => false)) { h.write({ who: p.who, screen: "end", stood: was, ms: Date.now() - from }); return true; }
    const s = await roundScreen(p);
    if (s !== was) {
      h.write({ who: p.who, screen: s, before: was, stood: Date.now() - from });
      was = s; from = Date.now();
      if (s === "game") rounds++;
      void p.shot(s);
      setTimeout(() => void p.shot(`${s}-later`), 1800);
      if (["reveal", "box", "podium"].includes(s)) setTimeout(() => void p.text().then((t) => h.write({ who: p.who, words: s, text: t.slice(0, 900) })), 2500);
    }
    if (s === "game") {
      if (o.reloadIn === rounds) { o.reloadIn = 0; await sleep(3500); h.say("refresh in the middle of the round"); const before = (await p.text()).slice(0, 200); await p.page.reload({ waitUntil: "commit" }); await p.strip("refreshed", [500, 2500, 5000]); h.write({ who: p.who, refreshed: (await p.text()).slice(0, 300), before }); was = ""; continue; }
      await playByHand(p, o.hands ?? 7000, rounds * 5 + 3);
      if (sent !== `${rounds}` && (await roundScreen(p)) === "game") { sent = `${rounds}`; const ok = await answer(p, o.pick ?? 1); h.write({ who: p.who, answered: ok, round: rounds }); }
    } else {
      if (Date.now() - from > 1800) await p.tap(ON, { may: true, ms: 500, quiet: true });
      await sleep(350);
    }
    if (Date.now() - from > 60_000 && s !== "game") { h.fault(p.who, "stuck", `a minute on ${s}`, { text: (await p.text()).slice(0, 300), shot: await p.shot("stuck") }); return false; }
  }
  h.fault(p.who, "never came", `the end of the run (${end})`, { text: (await p.text()).slice(0, 300), shot: await p.shot("no-end") });
  return false;
}
const look = async (h: Hunt, p: Phone, label: string, times = [0, 1200, 3500]) => { await p.strip(label, times); h.write({ who: p.who, look: label, on: p.page.url(), text: (await p.text()).slice(0, 1200) }); };
const down = async (p: Phone, label: string) => { await p.page.evaluate(() => { for (const el of [document.scrollingElement, ...Array.from(document.querySelectorAll("*"))]) if (el && el.scrollHeight > el.clientHeight + 40) el.scrollTop = 99999; }).catch(() => undefined); await sleep(500); await p.shot(`${label}-down`); };

async function daily(h: Hunt, pace: Pace, kind: "puzzle" | "arcade") {
  const { phone: p, id } = await account(h, `daily${kind}`, { pace, size: kind === "puzzle" ? [375, 667] : [390, 844] });
  await ready(p);
  await p.go(`/daily?kind=${kind}`, "[data-daily-screen], [data-daily-play]");
  await look(h, p, "daily");
  await p.tap("[data-daily-play], button:has-text('Play')", { quiet: true });
  await playOn(h, p, "[data-async-results]", { ms: 420_000, reloadIn: 2, hands: 5000 });
  await look(h, p, "results", [0, 1500, 4000]);
  await down(p, "results");
  const sql = await db();
  h.write({ stored: (await sql`SELECT to_jsonb(r)->>'score' AS score FROM public.async_results r JOIN public.async_attempts t ON t.id = r.attempt_id WHERE t.user_id = ${id} ORDER BY r.round_number`).map((r: Any) => r["score"]) });
  await p.page.goBack().catch(() => undefined);
  await look(h, p, "back");
  await p.go("/", "[data-nav-avatar]");
  await look(h, p, "home-after", [1500, 3000]);
  await p.dump();
}
export const dailyPuzzle = (h: Hunt, pace: Pace) => daily(h, pace, "puzzle");
export const dailyArcade = (h: Hunt, pace: Pace) => daily(h, pace, "arcade");

/** A challenge made, played and sent; a friend who has never been here opens it, plays and sees who won; then the first sees it too. */
export async function friend(h: Hunt, pace: Pace) {
  const a = await guest(h, "maker", { pace });
  await ready(a);
  await a.go("/challenge", "text=Create and play");
  await sleep(1000);
  await a.tap("3 rounds", { quiet: true });
  await a.tap(/^create and play/i, { quiet: true });
  await playOn(h, a, "[data-async-results], [data-podium]", { ms: 300_000 });
  await look(h, a, "made");
  const code = new URL(a.page.url()).searchParams.get("code");
  h.say(`challenge ${code}`);
  await down(a, "made");
  await a.tap(/send the challenge/i, { may: true });
  await a.shot("sent");
  const b = await h.phone("friend", { pace, known: false, size: [375, 667] });
  await ready(b);
  await b.go(`/challenge?code=${code}&ref=challenge`);
  await look(h, b, "opened-link", [800, 2500, 5000]);
  await b.tap(/^(play|accept|start|beat)/i, { quiet: true });
  await look(h, b, "tapped-play", [600, 2500]);
  await b.tap(/^(i agree|agree|agree and play)/i, { may: true, ms: 2500, quiet: true });
  await playOn(h, b, "[data-podium], [data-async-results]", { ms: 300_000, pick: 2 });
  await look(h, b, "who-won", [0, 2000, 6000]);
  await down(b, "who-won");
  await a.page.reload();
  await look(h, a, "maker-sees", [1500, 4000, 7000]);
  await a.dump(); await b.dump();
}

/** Practice from the Games tab: a round, its result, again, then Challenge a friend with it and the friend's one game. */
export async function practice(h: Hunt, pace: Pace, page = "sudoku") {
  const a = await guest(h, "player", { pace });
  await ready(a);
  await a.go(`/practice?page=${page}`, "text=/^Play/");
  await look(h, a, "game-page", [800]);
  await a.tap(/^play (normal|easy|hard)/i, { quiet: true });
  await a.strip("into-it", [200, 900, 2200]);
  for (let i = 0; i < 40 && !["reveal", "box"].includes(await roundScreen(a)); i++) {
    if ((await roundScreen(a)) === "intro") await a.tap(ON, { may: true, ms: 800, quiet: true });
    await playByHand(a, 5000, i + 2);
    if (i === 2 && (await roundScreen(a)) === "game") h.write({ who: a.who, answered: await answer(a, 1) });
    if ((await roundScreen(a)) === "other") await sleep(500);
  }
  await look(h, a, "box", [0, 1500, 4000]);
  await a.tap(ON, { may: true, ms: 1500, quiet: true });
  await look(h, a, "result", [1500, 4000]);
  await down(a, "result");
  await a.tap(/challenge a friend/i, { may: true });
  await look(h, a, "challenge-a-friend", [500, 2500]);
  const sql = await db();
  const [row] = await sql`SELECT to_jsonb(c) AS c FROM public.challenges c ORDER BY created_at DESC LIMIT 1`.catch(() => []);
  h.write({ challenge: row?.["c"] });
  const code = row?.["c"]?.code;
  if (!code) return;
  const b = await h.phone("friend", { pace, known: false, size: [375, 667] });
  await ready(b);
  await b.go(`/c/${code}?ref=challenge`);
  await look(h, b, "one-game-link", [800, 2500, 5000]);
  await b.tap("[data-one-game-play], [data-one-game] button", { quiet: true });
  await playOn(h, b, "[data-one-game-headline]", { ms: 200_000, pick: 2 });
  await look(h, b, "one-game-over", [0, 2000, 5000]);
  await b.dump();
}
export const practiceArcade = (h: Hunt, pace: Pace) => practice(h, pace, "blockfall");

/** Coins spent in the shop, the item worn, the pass looked at. */
export async function shop(h: Hunt, pace: Pace) {
  const { phone: p, id } = await account(h, "buyer", { pace, coins: 6000 });
  const sql = await db();
  const coins = async () => (await sql`SELECT to_jsonb(w) AS w FROM public.coin_wallets w WHERE user_id = ${id}`.catch(() => []))[0]?.["w"];
  await p.go("/shop", "[data-shop-page]");
  await look(h, p, "shop", [500, 2500]);
  h.write({ wallet: await coins() });
  await p.tap("[data-shop-shelf-item], [data-shop-today] button", {});
  await look(h, p, "item", [400, 1800]);
  // A shelf opens its full list; a tile there opens the item's own sheet.
  if (!(await p.page.locator("[data-shop-tryon-buy]").first().isVisible().catch(() => false))) { await p.tap("[data-shop-price]", {}); await sleep(900); await p.shot("try-on"); }
  await p.tap("[data-shop-tryon-buy]", {});
  await look(h, p, "buy", [300, 1500]);
  await p.tap(p.page.getByRole("button", { name: "Buy", exact: true }), { quiet: true, label: "Buy" });
  await look(h, p, "bought", [200, 1200, 3500]);
  h.write({ walletAfter: await coins(), items: (await sql`SELECT to_jsonb(i) AS i FROM public.inventory_items i WHERE user_id = ${id}`.catch(() => [])).map((r: Any) => r["i"]?.item_id) });
  await p.tap(/^(wear|use|equip|put it on|done|close)/i, { may: true });
  await look(h, p, "worn", [500, 2000]);
  await p.page.reload();
  await look(h, p, "shop-again", [2500]);
  await p.tap(p.page.getByText("Pass", { exact: true }), { label: "Pass" });
  await look(h, p, "pass", [300, 1500, 4000]);
  await down(p, "pass");
  await p.go("/profile", "[data-profile-page]");
  await look(h, p, "you", [1500]);
  await p.dump();
}

/** Two players search at once, play their match to the result and go again; one of them refreshes in a round. */
export async function ranked(h: Hunt, pace: Pace) {
  const a = await account(h, "rina", { pace });
  const b = await account(h, "ross", { pace, size: [375, 667] });
  for (const x of [a, b]) { await ready(x.phone); await x.phone.go("/tournaments", "text=/Play placement|Find a match/"); }
  await sleep(1500);
  await Promise.all([a, b].map(async (x, i) => { await sleep(i * 1500); await x.phone.tap(/^(play placement|find a match)/i, { quiet: true }); await x.phone.strip("searching", [300, 1500, 3500, 6000]); }));
  const done = "[data-rated-screen=result], [data-rated-screen=placement-result]";
  await Promise.all([a, b].map((x, i) => playOn(h, x.phone, done, { ms: 600_000, pick: i + 1, hands: 6000, ...(i ? { reloadIn: 2 } : {}) })));
  await Promise.all([a, b].map((x) => look(h, x.phone, "match-result", [0, 2000, 5000, 9000])));
  const sql = await db();
  h.write({ matches: (await sql`SELECT to_jsonb(m) AS m FROM public.rated_matches m ORDER BY created_at DESC LIMIT 1`.catch((e: unknown) => [{ m: String(e) }])).map((r: Any) => r["m"]) });
  await Promise.all([a, b].map(async (x) => { await x.phone.tap("[data-next-match]", { quiet: true, may: true, ms: 5000 }); await look(h, x.phone, "next-match", [300, 1500, 5000, 12_000]); }));
  for (const x of [a, b]) await x.phone.dump();
}
/** Nobody else is about: what a search says as it goes on, and how it is left. */
export async function rankedAlone(h: Hunt, pace: Pace) {
  const { phone: p } = await account(h, "solo", { pace });
  await p.go("/tournaments", "text=/Play placement/");
  await sleep(1500);
  await p.tap(/^play placement/i, { quiet: true });
  await look(h, p, "alone", [500, 4000, 10_000, 20_000, 32_000, 48_000]);
  await p.page.goBack().catch(() => undefined);
  await look(h, p, "left", [500, 2000]);
}

/** The day's Score Attack: in for its coins, a run, and the place. */
export async function tournament(h: Hunt, pace: Pace) {
  const { phone: p, id } = await account(h, "tina", { pace, coins: 500 });
  await ready(p);
  await p.go("/tournaments", "[data-tournaments-tab=open]");
  await sleep(1500);
  await p.tap(/Ends midnight|now until midnight|\bDay\b/i, { quiet: true });
  await look(h, p, "event", [500, 2500]);
  await p.tap(/^enter/i, { quiet: true });
  await look(h, p, "entered", [300, 1500, 3500]);
  await p.tap(/^(play|start|play now|take)/i, { quiet: true });
  await playOn(h, p, "[data-tn-event], [data-tournament-event], .tn-event", { ms: 400_000, hands: 5000 });
  await look(h, p, "after-run", [0, 1500, 4000]);
  await down(p, "after-run");
  const sql = await db();
  h.write({ stored: (await sql`SELECT to_jsonb(e) AS e FROM public.tournament_entries e WHERE user_id = ${id}`.catch((e: unknown) => [{ e: String(e) }])).map((r: Any) => r["e"]) });
  await p.dump();
}

/** Every switch in Settings, then a round with the sound off and the battery saver on, and out. */
export async function settings(h: Hunt, pace: Pace) {
  const { phone: p } = await account(h, "sett", { pace });
  await ready(p);
  await p.go("/settings", "[data-settings-body]");
  await sleep(2500);
  const switches = p.page.getByRole("switch");
  const n = await switches.count();
  for (let i = 0; i < n; i++) {
    const s = switches.nth(i);
    // The voices follow Sound effects, and "On this phone" needs the phone's own leave: off, not broken.
    if (!(await s.isVisible().catch(() => false))) { h.write({ switch: i, gone: true }); continue; }
    if (await s.isDisabled().catch(() => false)) { h.write({ switch: i, off: true }); continue; }
    const name = (await s.getAttribute("aria-label").catch(() => "")) || (await s.innerText().catch(() => `switch ${i}`)).slice(0, 40);
    const was = await s.getAttribute("aria-checked");
    await s.scrollIntoViewIfNeeded().catch(() => undefined);
    await s.tap({ timeout: 3000 }).catch((e) => h.fault(p.who, "could not tap", `${name}: ${String(e).slice(0, 120)}`));
    await sleep(700);
    const now = await s.getAttribute("aria-checked");
    h.write({ switch: name, was, now });
    if (was === now) h.fault(p.who, "tap did nothing", `the switch ${name}`, { shot: await p.shot(`switch-${i}`) });
  }
  await p.shot("all-flipped");
  await p.page.reload();
  await sleep(3500);
  h.write({ after: await p.page.getByRole("switch").evaluateAll((all) => all.map((e) => `${e.getAttribute("aria-label") ?? e.textContent?.slice(0, 30)}=${e.getAttribute("aria-checked")}`)) });
  await p.go("/practice?page=blockfall", "text=/^Play/");
  await p.tap(/^play (normal|easy|hard)/i, { quiet: true });
  for (let i = 0; i < 12 && !["reveal", "box"].includes(await roundScreen(p)); i++) await playByHand(p, 5000, i + 2);
  await look(h, p, "quiet-round", [0, 2000]);
  h.write({ heardWithSoundOff: (await p.sounds()).slice(0, 20) });
  if ((await p.sounds()).length) h.fault(p.who, "sound", `${(await p.sounds()).length} sounds started with the sound off`);
  await p.go("/settings", "[data-settings-body]");
  await sleep(2500);
  await p.tap(/^sign out/i, {});
  await p.tap(/^(sign out|yes)/i, { may: true, ms: 2500, quiet: true });
  await look(h, p, "signed-out", [800, 3000]);
}
