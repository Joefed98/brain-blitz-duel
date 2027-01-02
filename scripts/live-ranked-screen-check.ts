/**
 * live-ranked-screen-check (docs/rated/live-ranked.md; signed Dec 2026: docs/design/mockups-dec-2026/live-match, 1-8, 1-10, 5A-5,
 * 5-10, 7-3, 7A-4): a live game of a ranked match on the room's own screens in Chromium, at 390 x 844 and 375 x 667. The live
 * server runs in the page (live-rally-harness.tsx) and matches are played in real time.
 *
 *  - Every screen names the match and the game ("Ranked, game 1 of 3"), never a round, and says what the game counts for.
 *  - Won; lost; a rival who never comes; this player never coming; a rival who goes for good; both gone; a result being
 *    checked; no live server. Each says what happened, who scores, and what comes next, and none says "round".
 *  - The player who missed the start tells the server they are here; nobody else does.
 *  - A friendly room's are word for word as they were. Nothing is cut or spills, with the longest name too; no page error.
 *
 * About three minutes, much of it matches played for real: run it in parts.
 *
 *   bun scripts/live-ranked-screen-check.ts [--part=k/n] [--shots=<folder>] [--only=<case>,<case>]
 */
import { existsSync, mkdirSync } from "node:fs";
import { chromium, type Page } from "playwright";
import { checker } from "./live-field-prove";
import { openRally, startBench } from "./live-rally-bench";
import type { RallyScene } from "./live-rally-harness";
import { CHROMIUM_PATHS, partOf } from "./theme-screens";

const check = checker("live-ranked-screen-check");
const shots = process.argv.find((a) => a.startsWith("--shots="))?.slice(8);
if (shots) mkdirSync(shots, { recursive: true });
const SIZES = [{ w: 390, h: 844 }, { w: 375, h: 667 }] as const;
type Size = (typeof SIZES)[number];
/** The room is a rated match in this tab, as it is when the match is opened from the search; and what the page calls is kept. */
const RANKED = `try { sessionStorage.setItem("duelz-rated-room:v1:SAFE", "00000000-0000-4000-8000-00000000abcd"); } catch {}`;
const WATCH = `(() => { const said = (window.__said = []); setInterval(() => { const n = document.querySelector("[data-rally-live]"); const t = n && (n.innerText || "").replace(/\\s+/g, " ").trim(); if (t && said.at(-1) !== t) said.push(t); }, 60); })()`;

const spills = (page: Page): Promise<string[]> =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>(".rll-head *, [data-rally-live] :is(h2,p,b,small), .rll-page :is(h1,h3,p,span,b,button)")]
      .filter((n) => n.childElementCount === 0 && n.textContent?.trim())
      .filter((n) => {
        const b = n.getBoundingClientRect();
        return b.width > 0 && (n.scrollWidth > n.clientWidth + 1 || b.left < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1 || /…$/.test(n.textContent ?? "") || parseFloat(getComputedStyle(n).fontSize) < 10);
      })
      .map((n) => `${n.className || n.tagName}: ${n.textContent}`),
  );

const bench = await startBench();
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p)) });

interface Case {
  name: string;
  scene: Omit<RallyScene, "seed">;
  /** What the page's mark is, and words on it. */
  mark: string;
  says: RegExp[];
  rival?: string;
  friendly?: boolean;
  /** Words on the court before it. */
  live?: RegExp;
  /** The room moves on by itself after this long (no live server). */
  moveOn?: number;
  /** The server hears that this player is here. */
  stays?: boolean;
}
const LONG = "AlexandriaRiver1";
const WIN = ["me", "them", "me", "me", "me", "me"] as RallyScene["wins"];
const LOSE = ["them", "them", "them", "them", "them"] as RallyScene["wins"];
const CASES: Case[] = [
  { name: "won", scene: { wins: WIN, ranked: true, decider: true }, mark: "played", says: [/^Ranked, game 1 of 3 /, /You win/, /Points this game 200 40 for each point 40/, /Match score/] },
  { name: "lost", scene: { wins: LOSE, ranked: true, decider: true }, mark: "played", rival: LONG, says: [/^Ranked, game 1 of 3 /, new RegExp(`${LONG} wins`), /Points this game 0 /, /Match score/] },
  { name: "never came", scene: { wins: [], ranked: true, decider: true, rivalAfter: null }, mark: "no-show", live: /Marlowe has \d+ seconds If they don’t make it, this game is yours/, says: [/^Ranked, game 1 of 3 1 – 0 Marlowe didn’t connect You win this game\. Marlowe has 20 seconds to come back, or the match is yours too\. Match score/] },
  { name: "you never came", scene: { wins: [], ranked: true, decider: true, dead: true }, mark: "no-show", rival: LONG, moveOn: 1_500, stays: true, says: [new RegExp(`^Ranked, game 1 of 3 0 – 1 You didn’t connect ${LONG} wins this game\\. Stay here to play the next one\\.`)] },
  { name: "rival gone", scene: { wins: ["them", "them", "me"], ranked: true, decider: true, drops: [{ who: "them", tick: 420, forMs: 60_000 }] }, mark: "played", says: [/You win Marlowe was gone for ten seconds, so the game is yours\. It counts as normal\./] },
  { name: "both gone", scene: { wins: [], ranked: true, decider: true, keeps: "void", rivalAfter: 300, drops: [{ who: "them", tick: 120, forMs: 60_000 }] }, mark: "void", says: [/You both dropped out Neither of you got back in ten seconds, so nobody scores this game\./] },
  { name: "being checked", scene: { wins: LOSE, ranked: true, decider: true, keeps: "held" }, mark: "held", says: [/We’re checking this one The game is over, but its result needs a second look, so nobody scores it\./] },
  { name: "no live server", scene: { wins: [], ranked: true, decider: true, dead: true }, mark: "none", moveOn: 2_500, says: [/We couldn’t start this game That was us, not either of you\. Nobody scores, and your rating doesn’t move\./] },
  { name: "friendly, never came", friendly: true, scene: { wins: [], rivalAfter: null }, mark: "never", live: /If they don’t make it, nobody scores this round\./, says: [/^Round 1 of 3 Marlowe didn’t connect Nobody scores this round\. Your totals stay as they were\. Round results/] },
];

async function run(c: Case, size: Size): Promise<void> {
  const at = `${c.name}, ${size.w}`;
  const { page, context, errors } = await openRally(browser, bench.origin, { seed: 120, ...c.scene } as RallyScene, { ...size, scale: shots ? 2 : 1 }, { ...(c.rival ? { rival: c.rival } : {}), first: `${WATCH};${c.friendly ? "" : RANKED}` });
  const cut: string[] = [];
  const spy = setInterval(() => void spills(page).then((s) => cut.push(...s), () => {}), 500);
  await page.evaluate(() => {
    const w = window as unknown as { __stays: number; __harness: { call(m: string, n: string): unknown } };
    w.__stays = 0;
    const was = w.__harness.call;
    w.__harness.call = (m, n) => (n === "ratedStayFn" ? async () => (w.__stays++, { stays: true }) : was(m, n));
  });
  if (c.moveOn) {
    await page.waitForSelector("[data-rally-live]", { timeout: 30_000 });
    await page.waitForTimeout(c.moveOn);
    await page.evaluate((lost) => {
      const w = window as unknown as { __rallyGo(p: string): void; __harness: { room: { results: object[] } } };
      // The stored no-show of the seat that is this phone's.
      if (lost)
        w.__harness.room.results = [1, 2].map((slot) => ({
          id: `live-${slot}`, duel_id: "duel-theme", player_slot: slot, round_number: 1, answer: "{}", is_correct: slot === 2, ms_remaining: 0, reaction_avg_ms: null, correct_count: null, errors: null, score: slot === 2 ? 40 : 0, submitted_at: new Date().toISOString(),
          extra: { live: { id: "rallylive", rev: 1, rules: 1, winner: 1, points: [0, 0], left: [0], endTick: 0, setup: { level: "normal", decider: true }, seat: slot - 1, slots: [1, 2] } },
        }));
      w.__rallyGo("reveal");
    }, !!c.stays);
  } else if (shots && c.name === "never came") {
    await page.waitForFunction(() => /has \d+ seconds/.test(document.querySelector<HTMLElement>("[data-rally-live]")?.innerText ?? ""), null, { timeout: 30_000 });
    await page.screenshot({ path: `${shots}/waiting-${size.w}.png` });
  }
  const shown = await page.waitForSelector("[data-rally-result]", { timeout: 55_000 }).then(() => true, () => false);
  await page.waitForTimeout(600);
  const [text, mark, stays, said] = await page.evaluate(() => {
    const n = document.querySelector<HTMLElement>("[data-rally-result]");
    const w = window as unknown as { __stays: number; __said: string[] };
    return [(n?.innerText ?? "").replace(/\s+/g, " ").trim(), n?.dataset["rallyResult"] ?? "", w.__stays, w.__said] as const;
  });
  cut.push(...(await spills(page)));
  clearInterval(spy);
  if (shots) await page.screenshot({ path: `${shots}/${c.name.replace(/\W+/g, "-")}-${size.w}.png` });
  if (process.env["SAY_TIMES"]) console.log(at, shown, mark);
  check(shown && mark === c.mark && c.says.every((w) => w.test(text)), `${at}: ${mark} (${text.slice(0, 220)})`);
  if (c.live) check(said.some((t) => c.live!.test(t)), `${at}: the wait says what happens if they don't come`);
  if (!c.friendly) check(!/\bround\b/i.test(text), `${at}: it is a game of a match, never a round`);
  check(stays === (c.stays ? 1 : 0), `${at}: ${c.stays ? "the server is told once that they are here" : "nothing is asked of the server"} (${stays})`);
  check(cut.length === 0, `${at}: nothing is cut or spills (${[...new Set(cut)].slice(0, 3).join(" | ")})`);
  check(errors.length === 0, `${at}: no page error (${errors.slice(0, 2).join(" | ")})`);
  await context.close();
}

try {
  // Once, so what follows isn't timed against the first build of the page.
  await (await openRally(browser, bench.origin, { seed: 1, wins: [], rivalAfter: null }, SIZES[0])).context.close();
  const only = process.argv.find((x) => x.startsWith("--only="))?.slice(7).split(",");
  const mine = partOf(CASES.filter((c) => !only || only.includes(c.name)).flatMap((c) => SIZES.map((size) => () => run(c, size))), process.argv.slice(2));
  const next = async (): Promise<void> => {
    for (let job = mine.shift(); job; job = mine.shift()) {
      const from = Date.now();
      await job();
      if (process.env["SAY_TIMES"]) console.log(`${Date.now() - from} ms`);
    }
  };
  await Promise.all([next(), next(), next(), next()]);
} catch (error) {
  check(false, `threw ${error instanceof Error ? error.stack?.split("\n").slice(0, 3).join(" | ") : String(error)}`);
} finally {
  await browser.close();
  await bench.close();
}
check.report();
process.exit(0);
