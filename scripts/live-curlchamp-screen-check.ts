/**
 * live-curlchamp-screen-check (docs/live/next-live, k-01 to k-24): a live Curl Champ round on the room's own screens in Chromium, built as joulz.uk is
 * with live games in it, at 390 x 844 and 375 x 667. The live server runs in the page (live-curlchamp-harness.tsx) against a scripted rival, this
 * phone's player plays by touch, and the page's clock runs a few times as fast as life (live-curlchamp-bench.ts).
 *
 *  - Every state drawn is reached, and says what its drawing says (live-curlchamp-states.ts), on both phones.
 *  - The header is 52 px high, and the hall under it is where an ordinary Curl Champ's is, its size or a little larger, and never moves.
 *  - Nothing is cut or spills, with the longest name too; no page error.
 *  - The replay pauses, steps by stones, looks from above, and stays up till it is closed.
 *  - The drawn hall where a phone has no 3D one, and Practice's 3D hall where it has: both show the ice.
 *
 *   bun scripts/live-curlchamp-screen-check.ts   (parts: live-curlchamp-screen-check.ts@1/4 …)
 */
import { existsSync } from "node:fs";
import { chromium, type Page } from "playwright";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import type { PuzzleData } from "../src/lib/duel/types";
import { curlScene, openCurl, until } from "./live-curlchamp-bench";
import { CURL_SHOWS, walk } from "./live-curlchamp-states";
import { checker, same } from "./live-field-prove";
import { startBench } from "./live-rally-bench";
import { CHROMIUM_PATHS, partOf } from "./theme-screens";

const check = checker("live-curlchamp-screen-check");
const PHONE = { w: 390, h: 844 };
const SMALL = { w: 375, h: 667 };
type Size = typeof PHONE;

/** Text that is cut off, too small, or runs out of the screen; and a header whose parts touch. */
const spills = (page: Page): Promise<string[]> =>
  page.evaluate(() =>
    [...document.querySelectorAll(".rll-side")].flatMap((side) => {
      const score = side.querySelector(".rll-score")?.getBoundingClientRect();
      return !score ? [] : [...side.querySelectorAll(".rll-quiet, .rll-name, .ccl-stones")].flatMap((n) => {
        const by = n.getBoundingClientRect();
        return by.width > 0 && score.left < by.right - 0.5 && by.left < score.right - 0.5 ? [`the score touches ${n.className} in ${side.textContent}`] : [];
      });
    }).concat([...document.querySelectorAll<HTMLElement>(".rll-head *, [data-curl-live] :is(h2,p,b,small,button), .rll-page :is(h1,h3,p,span,b,button), .rll-replay :is(h1,small,p,span,button)")]
      .filter((n) => n.childElementCount === 0 && n.textContent?.trim() && !n.classList.contains("sr-only"))
      .filter((n) => {
        const b = n.getBoundingClientRect();
        return b.width > 0 && (n.scrollWidth > n.clientWidth + 1 || b.left < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1 || /…$/.test(n.textContent ?? "") || parseFloat(getComputedStyle(n).fontSize) < 10);
      })
      .map((n) => `${n.className || n.tagName}: ${n.textContent}`)));
const table = (page: Page) =>
  page.evaluate(() => {
    const box = (q: string) => { const b = document.querySelector(q)?.getBoundingClientRect(); return b ? [b.x, b.y, b.width, b.height].map(Math.round) : null; };
    return { head: box(".rll-head"), hall: box("[data-curl-live] canvas.puzzle-board") };
  });
/** How many different colours a picture of the hall has, roughly: a blank one has next to none. */
const inks = async (page: Page, selector: string): Promise<number> => {
  const png = (await page.locator(selector).first().screenshot({ timeout: 90_000 })).toString("base64");
  return page.evaluate(async (data) => {
    const img = new Image();
    img.src = `data:image/png;base64,${data}`;
    await img.decode();
    const c = document.createElement("canvas");
    [c.width, c.height] = [60, 110];
    const g = c.getContext("2d")!;
    g.drawImage(img, 0, 0, 60, 110);
    const { data: d } = g.getImageData(0, 0, 60, 110);
    const seen = new Set<number>();
    for (let i = 0; i < d.length; i += 4) seen.add(((d[i]! >> 4) << 8) | ((d[i + 1]! >> 4) << 4) | (d[i + 2]! >> 4));
    return seen.size;
  }, png);
};

const bench = await startBench("live-curlchamp-harness.tsx");
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p)) });
/** Most of them are played on the drawn hall, which a machine without a graphics card draws fast enough. */
const FLAT = `(() => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...a) { return /webgl/.test(kind) ? null : real.call(this, kind, ...a); }; })();`;

async function states(name: keyof typeof CURL_SHOWS, size: Size, rival = "Marlowe"): Promise<void> {
  const show = CURL_SHOWS[name]();
  const at = `${name}, ${size.w} x ${size.h}`;
  const { page, context, errors } = await openCurl(browser, bench.origin, show.scene, size, { rival, first: FLAT });
  const cut: string[] = [];
  const spots = new Set<string>();
  const wrong: string[] = [];
  const missed = await walk(page, show, async ({ n, says }, { mode, say, text }) => {
    const words = `${say} ${text}`;
    if (says && !new RegExp(says.source.replaceAll("Marlowe", rival), says.flags).test(words)) wrong.push(`k-${n}: ${words.slice(0, 160)}`);
    cut.push(...(await spills(page)).map((t) => `k-${n} ${t}`));
    if (mode !== "result" && mode !== "replay") spots.add(JSON.stringify(await table(page)));
    if (n === 23) await replay(page, at);
  });
  check(missed.length === 0, `${at}: every state is reached (${show.states.map((s) => s.n).join(", ")})${missed.length ? `, but not ${missed.join(", ")}` : ""}`);
  check(wrong.length === 0, `${at}: and each says what it should (${wrong.slice(0, 2).join(" | ")})`);
  const spot = JSON.parse([...spots][0]!) as Awaited<ReturnType<typeof table>>;
  check(spots.size === 1 && same(spot.head, [0, 0, size.w, 52]) && spot.hall![1] === 52, `${at}: a header 52 px high, and a hall under it that never moves (${[...spots].join(" ")})`);
  check(cut.length === 0, `${at}: nothing is cut or spills (${[...new Set(cut)].slice(0, 3).join(" | ")})`);
  check(errors.length === 0, `${at}: no page error (${errors.slice(0, 2).join(" | ")})`);
  await context.close();
}

async function replay(page: Page, at: string): Promise<void> {
  const now = () => page.evaluate(() => { const r = document.querySelector<HTMLElement>("[data-curl-replay]"); return { tick: Number(r?.dataset["tick"] ?? -1), is: r?.dataset["curlReplay"], moment: r?.querySelector(".rll-moment")?.textContent ?? "" }; });
  const a = await now();
  await page.waitForTimeout(500);
  const b = await now();
  check(a.tick >= 0 && b.tick > a.tick, `${at}: the replay plays (${a.tick}, ${b.tick})`);
  await page.getByRole("button", { name: "Pause" }).click();
  for (let i = 0; i < 4; i++) await page.getByRole("button", { name: "The next stone" }).click();
  await page.waitForTimeout(200);
  const c = await now();
  await page.getByRole("button", { name: "From above" }).click();
  await page.waitForTimeout(300);
  const d = await now();
  check(c.is === "paused" && c.tick > b.tick && d.tick === c.tick && /stone, end 1/.test(c.moment) && (await inks(page, ".rll-replay-court")) > 12, `${at}: it pauses, steps by stones and looks from above (${c.moment})`);
  await page.evaluate(() => (window as unknown as { __curlGo: (p: string) => void }).__curlGo("result"));
  await page.waitForTimeout(500);
  const stays = await page.locator("[data-curl-replay]").count();
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  check(stays === 1 && (await page.locator("[data-curl-replay]").count()) === 0, `${at}: it stays up over the room's next screen until it is closed`);
}

/** An ordinary Curl Champ in the same room, from the same build: where its hall is. */
async function ordinary(size: Size): Promise<void> {
  const plain = withSeededRandom(41, () => generatePuzzle("curling")) as PuzzleData;
  const box = async (over: PuzzleData | null) => {
    const it = await openCurl(browser, bench.origin, curlScene(120, [], { rivalAfter: null }), size, { first: FLAT, ...(over ? { puzzle: over } : {}) });
    await it.page.waitForSelector("canvas.puzzle-board", { timeout: 30_000 });
    await it.page.waitForTimeout(1_500);
    // The live canvas is as wide as the phone, so that 3D fills it: the hall in it is the part hallBox gives, in the middle.
    const r = await it.page.evaluate(() => {
      const board = document.querySelector("canvas.puzzle-board")!;
      const b = board.getBoundingClientRect();
      const tall = parseFloat(getComputedStyle(board).getPropertyValue("--curl-foot")) || b.height;
      return [b.x + (b.width - (tall * 390) / 720) / 2, b.y, (tall * 390) / 720, tall].map(Math.round);
    });
    await it.context.close();
    return r;
  };
  const [a, b] = await Promise.all([box(null), box(plain)]);
  check(a[1] === b[1] && a[2]! >= b[2]! && a[2]! - b[2]! <= 10 && Math.abs(a[0]! + a[2]! / 2 - b[0]! - b[2]! / 2) <= 1, `${size.w}: the hall is where an ordinary Curl Champ's is, at its size or up to 10 px wider (${a.join(" ")} and ${b.join(" ")})`);
}

async function intro(size: Size): Promise<void> {
  const { page, context, errors } = await openCurl(browser, bench.origin, curlScene(120, [], { from: "intro" }), size);
  await page.waitForSelector(".round-intro-time, [data-round-intro], canvas", { timeout: 20_000 });
  await page.waitForTimeout(1_500);
  const text = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  check(/Have the stones nearest the middle\./.test(text) && errors.length === 0, `${size.w}: the intro is the live game's own (${text.slice(0, 200)})`);
  await context.close();
}

/** Practice's 3D hall behind it, as a phone has: it comes up, and the ice is there. */
async function deep(size: Size): Promise<void> {
  const { page, context, errors } = await openCurl(browser, bench.origin, curlScene(31, [1], { opener: 0 }), size);
  await until(page, "r.tick > 120");
  const up = await page.waitForFunction(() => document.querySelector<HTMLElement>("[data-curl-live] [data-three-view]")?.style.opacity === "1", null, { timeout: 40_000 }).then(() => true, () => false);
  const colours = await inks(page, "[data-curl-live] [data-fill-slot]");
  // Its place under the marks drawn over it: the hall is narrower than a small phone, and stands in the middle.
  const at = await page.evaluate(() => {
    const [hall, board] = ["[data-curl-live] [data-three-view]", "[data-curl-live] canvas.puzzle-board"].map((q) => document.querySelector<HTMLElement>(q)!);
    const tall = parseFloat(getComputedStyle(board!).getPropertyValue("--curl-foot"));
    return { given: Number(hall!.dataset["box"]?.split(",")[0]), want: (board!.clientWidth - (tall * 390) / 720) / 2 };
  });
  check(Math.abs(at.given - at.want) <= 1, `${size.w}: the 3D hall stands right under the marks drawn over it (${at.given} px in, ${at.want.toFixed(1)})`);
  check(up && colours > 20 && errors.length === 0, `${size.w}: the 3D hall is up behind the match, and drawn (${colours} colours; ${errors.slice(0, 2).join(" | ")})`);
  await context.close();
}

try {
  // Once, so what follows isn't timed against the first build of the page.
  await (await openCurl(browser, bench.origin, curlScene(1, [], { rivalAfter: null }), PHONE, { first: FLAT })).context.close();
  const LONG = "AlexandriaRiver1";
  const jobs: (() => Promise<void>)[] = [
    () => states("lost", PHONE),
    () => states("lost", SMALL, LONG),
    () => states("won", PHONE),
    () => states("won", SMALL, LONG),
    () => states("draw", PHONE, LONG),
    () => states("draw", SMALL),
    () => states("lines", PHONE, LONG),
    () => states("lines", SMALL),
    () => states("never", PHONE),
    () => states("never", SMALL, LONG),
    () => deep(PHONE),
    () => deep(SMALL),
    () => ordinary(PHONE),
    () => ordinary(SMALL),
    () => intro(PHONE),
    () => intro(SMALL),
  ];
  const mine = partOf(jobs, process.argv.slice(2));
  const next = async (): Promise<void> => {
    for (let job = mine.shift(); job; job = mine.shift()) {
      const from = Date.now();
      await job();
      if (process.env["SAY_TIMES"]) console.log(String(job).slice(6), `${Date.now() - from} ms`);
    }
  };
  await Promise.all([next(), next(), next()]);
} catch (error) {
  check(false, `threw ${error instanceof Error ? error.stack?.split("\n").slice(0, 3).join(" | ") : String(error)}`);
} finally {
  await browser.close();
  await bench.close();
}
check.report();
process.exit(0);
