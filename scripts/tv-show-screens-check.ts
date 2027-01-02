/**
 * tv-show-screens-check (docs/live/tv-show.md): every screen of the TV game show, drawn on the real /tv page in Chromium with
 * 2, 4, 6, 8 and 16 players, at 1920 × 1080 and 1280 × 720, and measured.
 *
 *  1. Each screen comes, with nothing wrong on the page, the logo and its bolt on it.
 *  2. Every word is at least 28 px (of 1080), inside the screen and whole: none cut, none ended with dots. No name lies over
 *     another, nor a figure over a figure, with the signed names and with sixteen letters in every one.
 *  3. The stacks stand from one floor at one scale: each bar is as high as its points.
 *  4. Live points of the round before never show in the next; a room that counts places shows points alone until the standings.
 *  5. With movement turned off, each screen ends the same.
 *     The games being played stand in their frames with a picture in each, clear of the stacks, the number and each other.
 *  6. Away, left, level and nobody scored: each has its picture.
 *
 *   bun scripts/tv-show-screens-check.ts [--part=k/3] [--only=<words of one television>]
 */
import { chromium, type Page } from "playwright";
import { chromiumPath } from "./arcade-viewport-lib";
import { checker } from "./live-field-prove";
import { startSafeAreaServer } from "./safe-area-server";
import { cardsOf, castOf, liveOf, replayOf, replaysOf, seatOf, shotView, slotOf, type Shot } from "./tv-show/cast";
import { SCENES, type Scene } from "./tv-show/scenes";
import { partOf } from "./theme-screens";
import { bring, openTv, settled, type Tv } from "./tv-show/stage";

const check = checker("tv-show-screens-check");
/** Every name as long as the app allows, and as wide. */
const LONG = ["Electromagnetic9", "MidnightFalcon42", "CinnamonRocket88", "NorthernLights77", "MountainRunner82", "ElectricMarmot99", "Bartholomew_Smit", "ThunderBadger_01", "QuietStorm_Agnes", "MarmaladeSkies_7", "VelvetHammer_205", "SaturdayNightSam", "PocketDynamo_x12", "GrandmaWinsAgain", "TurboPenguin_640", "LastOneStanding1"];
const longest = (_: string, i: number) => LONG[i]!;

interface Seen {
  beat: string | null;
  mark: boolean;
  small: string[];
  off: string[];
  cut: string[];
  over: string[];
  bars: string[];
  /** The places of the winner's scene whose names are up. */
  named: string;
  /** The live pictures that are up: who, where, whether anything lies over them, and whether the game is drawn. */
  pics: { slot: number; x: number; y: number; w: number; h: number; /** What lies over it. */ clear: string; drawn: boolean }[];
}
/** What is on the screen, in the stage's own px. Only the picture that stands: not one that is fading out. */
const look = (page: Page): Promise<Seen> =>
  page.evaluate(() => {
    const k = innerHeight / 1080;
    const box = (e: Element | Range) => e.getBoundingClientRect();
    const seen: Seen = { beat: document.querySelector("[data-tv-beat]")?.getAttribute("data-tv-beat") ?? null, mark: !!document.querySelector(".tvs-mark .jz-wordmark-mark") && box(document.querySelector(".tvs-mark .jz-wordmark-mark")!).height / k > 30, small: [], off: [], cut: [], over: [], bars: [], named: [...document.querySelectorAll(".tvs-layer:not([data-tvs-leaving]) [data-tv-winner][data-named]")].map((e) => e.getAttribute("data-tv-winner")).join(), pics: [] };
    const words: { text: string; kind: string; r: DOMRect }[] = [];
    const walk = document.createTreeWalker(document.querySelector(".tvs")!, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const node = walk.currentNode;
      const text = node.textContent?.trim();
      const el = node.parentElement!;
      if (!text || el.closest("[data-tvs-leaving], svg, .tvs-run, .tvs-coin, button")) continue;
      let shown = 1;
      for (let e: HTMLElement | null = el; e; e = e.parentElement) shown *= Number(getComputedStyle(e).opacity);
      if (shown < 0.05 || getComputedStyle(el).visibility === "hidden") continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const r = box(range);
      const size = parseFloat(getComputedStyle(el).fontSize);
      if (size < 28) seen.small.push(`${text} ${size}`);
      if (r.left < 8 * k || r.right > innerWidth - 8 * k || r.top < 0 || r.bottom > innerHeight) seen.off.push(`${text} ${Math.round(r.left / k)}–${Math.round(r.right / k)}, ${Math.round(r.top / k)}–${Math.round(r.bottom / k)}`);
      if (/…|\.\.\./.test(text) || getComputedStyle(el).textOverflow === "ellipsis") seen.cut.push(text);
      words.push({ text, kind: el.closest(".tvs-name") ? "name" : el.closest(".tvs-total") ? "total" : el.closest(".tvs-gain") ? "gain" : "word", r });
    }
    for (let i = 0; i < words.length; i++)
      for (let j = i + 1; j < words.length; j++) {
        const [a, b] = [words[i]!, words[j]!];
        const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
        // A line's box is taller than its letters: two lines may share a little of it.
        const y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
        if (x > 2 * k && y > Math.min(a.r.height, b.r.height) * 0.3) seen.over.push(`${a.text} / ${b.text} (${Math.round(x / k)} × ${Math.round(y / k)})`);
      }
    const floor = document.querySelector(".tvs-layer:not([data-tvs-leaving]) .tvs-floor");
    for (const el of document.querySelectorAll<HTMLElement>(".tvs-layer:not([data-tvs-leaving]) .tvs-stack[data-tv-up]")) {
      const tall = (box(floor!).top - box(el.querySelector(".tvs-top")!).top) / k;
      if (Math.abs(tall - Number(el.dataset["tvUp"])) > 2) seen.bars.push(`${el.dataset["tvPlayer"]}: ${Math.round(tall)} for ${el.dataset["tvUp"]}`);
    }
    const frames = [...document.querySelectorAll<HTMLElement>("[data-tv-picture]")].filter((e) => e.dataset["tvPicture"]);
    for (const el of frames) {
      const r = box(el);
      const apart = (o: DOMRect) => o.right <= r.left || o.left >= r.right || o.bottom <= r.top || o.top >= r.bottom;
      // A name's or a number's box is wider than what is written in it.
      const ink = (e: Element): DOMRect => {
        const range = document.createRange();
        range.selectNodeContents(e);
        const r = e.textContent ? box(range) : box(e);
        // The countdown's line goes on under its figure, which has nothing below the line it stands on.
        return e.matches(".tvs-number") ? new DOMRect(r.x, r.y, r.width, r.height * 0.85) : r;
      };
      const near = [...document.querySelectorAll(".tvs-layer:not([data-tvs-leaving]) :is(.tvs-bar, .tvs-coin, .tvs-total, .tvs-name, .tvs-gain, .tvs-number, .tvs-place)"), ...frames.filter((f) => f !== el)].filter((e) => e.checkVisibility({ visibilityProperty: true }) && box(e).width && !apart(e.matches("[data-tv-picture]") ? box(e) : ink(e)));
      const clear = near.map((e) => `${e.className} ${e.textContent}`).join("; ");
      const drawn = [...el.querySelectorAll("canvas")].some((c) => Number(c.dataset["tick"] ?? 0) > 0);
      seen.pics.push({ slot: Number(el.dataset["tvPicture"]), x: Math.round(r.left / k), y: Math.round(r.top / k), w: Math.round(r.width / k), h: Math.round(r.height / k), clear, drawn });
    }
    return seen;
  });

async function put(tv: Tv, scene: Scene, shot: Shot): Promise<void> {
  await bring(tv, scene, shot);
  await tv.page.waitForSelector(`[data-tv-beat="${scene.beat}"]`, { timeout: 5_000 }).catch(() => undefined);
  // The lead change, a close look and the drum roll are judged as they go: waited for, they would be over.
  await settled(tv.page, scene.beat === "lead" || scene.id === "drum8" ? 800 : 1_100, scene.beat === "lead" || scene.live === "climb" || scene.id === "drum8");
}
const judge = (name: string, seen: Seen, beat: string): void => {
  check(seen.beat === beat, `${name}: it shows ${beat} (${seen.beat})`);
  check(seen.mark, `${name}: the logo has its bolt`);
  check(!seen.small.length, `${name}: nothing under 28 px (${seen.small.join("; ") || "ok"})`);
  check(!seen.off.length, `${name}: nothing off the screen (${seen.off.join("; ") || "ok"})`);
  check(!seen.cut.length, `${name}: nothing cut (${seen.cut.join("; ") || "ok"})`);
  check(!seen.over.length, `${name}: nothing over anything (${seen.over.join("; ") || "ok"})`);
  check(!seen.bars.length, `${name}: every stack is as high as its points (${seen.bars.join("; ") || "ok"})`);
};

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-tv-show", buildId: "tv-show" });
const browser = await chromium.launch({ executablePath: chromiumPath() });
/** One television: the scenes of one size of room, one after another, as a game would bring them. */
async function television(name: string, scenes: Scene[], opts: { width?: number; height?: number; names?: Shot["names"]; reduced?: boolean; alone?: boolean }): Promise<void> {
  const first = scenes[0]!;
  const with_ = (shot: Shot): Shot => ({ ...shot, ...(opts.names ? { names: opts.names } : {}) });
  const tv = await openTv(browser, server.origin, shotView(with_(first.shot)), { ...opts, cards: cardsOf(first.shot.players), replay: replayOf(first.shot.players) });
  await tv.page.waitForSelector("[data-tv-beat]", { timeout: 30_000 });
  for (const scene of scenes) {
    await put(tv, scene, with_(scene.shot));
    const seen = await look(tv.page);
    judge(`${name}, ${scene.title}`, seen, scene.beat);
    if (scene.id === "drum8") check(seen.named === "3", `${name}, ${scene.title}: third has a name, and nobody above (${seen.named})`);
    const wants = opts.reduced ? null : scene.beat !== "live" || !shotView(scene.shot).show?.pics ? 0 : scene.live === "climb" ? 1 : scene.shot.players > 8 ? 1 : 2;
    // A close look doesn't wait for ever for its player's game (watch.ts): on a machine that is drawing four TVs at once it may
    // go without. Alone, it has it.
    const may = scene.live === "climb" && !opts.alone ? [0, 1] : [wants];
    if (wants !== null) check(may.includes(seen.pics.length) && seen.pics.every((p) => !p.clear && p.drawn), `${name}, ${scene.title}: ${wants} live picture${wants === 1 ? "" : "s"}, drawn and clear of everything (${JSON.stringify(seen.pics)})`);
  }
  check(!tv.errors.length, `${name}: nothing went wrong on the page (${tv.errors.join(" | ") || "ok"})`);
  await tv.close();
}
const of = (n: number) => SCENES.filter((s) => s.shot.players === n && !s.after);

/** The best moment and the interval: their pictures are made before they are on, play as they stand, and go as the room moves on. */
async function breaks(name: string, opts: { width?: number; height?: number; names?: Shot["names"]; reduced?: boolean }): Promise<void> {
  const with_ = (shot: Shot): Shot => ({ ...shot, ...(opts.names ? { names: opts.names } : {}) });
  for (const scene of SCENES.filter((s) => s.after && (s.id !== "int3"))) {
    const shot = with_(scene.shot);
    const tv = await openTv(browser, server.origin, shotView({ ...shot, ...scene.after!.shot }), { ...opts, cards: cardsOf(8), replay: scene.beat === "interval" ? replaysOf(8) : replayOf(8) });
    await tv.page.waitForSelector("[data-tv-beat]", { timeout: 30_000 });
    // The page may have taken longer to load than its first moment lasts: from the opening once more.
    tv.view(shotView({ ...shot, ...scene.after!.shot }));
    await tv.page.waitForTimeout(700);
    // The second award's own opening is the first one, on the screen already.
    const early = scene.id === "int2" ? 0 : await tv.page.evaluate(() => document.querySelectorAll("[data-tv-moment=best], [data-tv-moment=interval]").length);
    await tv.page.evaluate(() => {
      const film: { of: string; ticks: number[] }[] = ((window as unknown as { __film: unknown }).__film = []);
      setInterval(() => {
        const on = document.querySelector<HTMLElement>("[data-tv-moment=best], [data-tv-moment=interval]");
        if (on) film.push({ of: on.dataset["tvAward"] ?? "best", ticks: [...on.querySelectorAll<HTMLCanvasElement>("canvas[data-tick]")].filter((c) => c.checkVisibility({ visibilityProperty: true })).map((c) => Number(c.dataset["tick"])) });
      }, 100);
    });
    await bring(tv, scene, shot);
    const which = scene.beat === "interval" ? "interval" : "best";
    await tv.page.waitForSelector(`[data-tv-moment="${which}"]`, { timeout: 5_000 }).catch(() => undefined);
    await settled(tv.page, which === "best" ? 1_100 : 700, true);
    judge(`${name}, ${scene.title}`, await look(tv.page), scene.beat);
    // What stood in it at every tenth of a second it was on: of an interval, while its own award was.
    const film = (await tv.page.evaluate(() => (window as unknown as { __film: { of: string; ticks: number[] }[] }).__film)).filter((f) => f.of === (which === "best" ? "best" : scene.id === "int1" ? "start" : "climb"));
    const run = film.flatMap((f) => f.ticks);
    check(!early && film.length > 2 && film.every((f) => f.ticks.length === 1) && run.every((t, i) => !i || t >= run[i - 1]!) && (opts.reduced ? run.at(-1) === run[0] : run.at(-1)! > run[0]!), `${name}, ${scene.title}: one game on the screen, ${opts.reduced ? "standing still" : "playing"} (${film.map((f) => f.ticks.join("+") || "none").join(" ")}), and nothing of it before its time`);
    if (which === "best") {
      const seen = await tv.page.evaluate(() => ({ words: document.querySelector("[data-tv-best-words]")?.textContent ?? "", claps: !!document.querySelector(".tvs-layer:not([data-tvs-leaving]) [data-tv-captain=applaud]"), stacks: [...document.querySelectorAll(".tvs-layer:not([data-tvs-leaving]) .tvs-bar")].filter((e) => e.checkVisibility({ visibilityProperty: true })).length, drawn: [...document.querySelectorAll<HTMLCanvasElement>(".tvs-side")].map((c) => { const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data; let full = 0; for (let i = 3; i < d.length; i += 400) if (d[i]!) full++; return full / (d.length / 400); }) }));
      check(/^\d+\.\d s ?in: [a-z]/.test(seen.words) && seen.claps && seen.stacks === 0 && seen.drawn.length === 2 && seen.drawn.every((d) => d > 0.99), `${name}, ${scene.title}: what it was has landed, the Captain claps, before and after are whole (${JSON.stringify(seen)})`);
    }
    tv.view(shotView({ ...shot, phase: which === "best" ? "standings" : "round_title", at: 300, ...(which === "best" ? {} : { round: shot.round ?? 5 }) }));
    await settled(tv.page, 1_100);
    check((await tv.page.locator("[data-tv-moment=best], [data-tv-moment=interval]").count()) === 0, `${name}, ${scene.title}: gone as the room moves on`);
    check(!tv.errors.length, `${name}, ${scene.title}: nothing went wrong on the page (${tv.errors.join(" | ") || "ok"})`);
    await tv.close();
  }
  // A TV that comes in the middle of it: the board and its winner's run, as in any other round.
  const best = SCENES.find((s) => s.id === "best8")!;
  const late = await openTv(browser, server.origin, shotView(with_(best.shot)), { ...opts, cards: cardsOf(8), replay: replayOf(8) });
  await late.page.waitForSelector(".tvs-stack[data-tv-up]", { state: "attached", timeout: 30_000 });
  await settled(late.page);
  check((await late.page.locator("[data-tv-moment=best]").count()) === 0 && (await late.page.locator("[data-tv-moment=round]").count()) === 1, `${name}: a TV that comes in the middle has the round board`);
  await late.close();
}

async function rules(): Promise<void> {
  const tv = await openTv(browser, server.origin, shotView({ players: 4 }), { cards: cardsOf(4) });
  const { page } = tv;
  await page.waitForSelector("[data-tv-beat]", { timeout: 30_000 });
  const figures = () => page.evaluate(() => [...document.querySelectorAll<HTMLElement>(".tvs-layer:not([data-tvs-leaving]) .tvs-stack")].map((e) => ({ slot: Number(e.dataset["tvPlayer"]), gain: e.querySelector(".tvs-gain")?.textContent ?? null, total: e.querySelector(".tvs-total")?.textContent ?? null, place: e.dataset["tvPlace"] ?? null })));
  const fact = () => page.evaluate(() => document.querySelector(".tvs-layer:not([data-tvs-leaving]) [data-tv-fact]")?.textContent ?? null);
  const now = async (shot: Shot, ms = 1_000) => {
    tv.view(shotView(shot));
    await settled(page, ms);
  };
  const live = liveOf(4);
  tv.view(shotView({ players: 4, leaves: 40_000 }));
  await page.waitForTimeout(100);
  tv.say({ m: "live", s: live });
  await settled(page);
  check((await figures()).every((f) => f.gain === `+${live.find(([s]) => s === f.slot)![1]}`), "the live points are on the stacks");
  await now({ players: 4, leaves: 40_000, done: ["ali"] });
  const ali = slotOf(4, "ali");
  check((await figures()).find((f) => f.slot === ali)?.gain === `+${seatOf("ali").live}` && (await page.locator(`.tvs-stack[data-tv-player="${ali}"] [data-tv-home]`).count()) === 1, "a player who has finished keeps theirs, and is marked");
  await now({ players: 4, round: 1, phase: "reveal", at: 1_000 }, 200);
  await now({ players: 4, round: 2, leaves: 40_000 });
  check((await figures()).every((f) => f.gain === "+0" || f.gain === null), "the next round begins with none of it");

  const places: Shot = { players: 4, mode: "placings" };
  tv.view(shotView({ ...places, leaves: 40_000 }));
  await page.waitForTimeout(100);
  tv.say({ m: "live", s: live });
  await settled(page);
  check((await figures()).every((f) => f.gain === null && f.total === String(live.find(([s]) => s === f.slot)![1])), "a room that counts places: the round's live points, and nothing else");
  await now({ ...places, phase: "standings", at: 9_000 });
  const points = await figures();
  check(points.every((f) => Number(f.total) <= 25) && points.some((f) => f.place === "1"), `the points for places come at the standings (${points.map((f) => f.total).join(", ")})`);

  const level = (id: string, r: number) => (["priya", "sam"].includes(id) ? 120 : r === 5 ? 30 : 60);
  await now({ players: 4, phase: "result", at: 3_000, scores: level });
  check((await fact()) === "Two on 120, the round’s best", `two level on a round are both said (${await fact()})`);
  await now({ players: 4, phase: "standings", at: 9_000, scores: level });
  check((await fact()) === "Level at the top", `level at the top (${await fact()})`);
  await now({ players: 4, phase: "result", at: 3_000, scores: () => 0 });
  check((await fact()) === "Nobody got that one" && (await figures()).every((f) => f.total === "0"), "nobody scored: said, and everyone stands at 0");
  await now({ players: 4, status: "waiting", phase: "starting", away: ["kit"] });
  check((await page.locator(`[data-tv-player="${slotOf(4, "kit")}"] .tvs-coin[data-dim]`).count()) === 1 && (await page.locator(".tvs-coin[data-dim]").count()) === 1, "somebody who has gone is dimmed, nobody else");
  await now({ players: 4, phase: "winner_reveal", round: 6, at: 30_000, left: ["kit"] });
  check((await page.evaluate(() => document.querySelector(".tvs")!.textContent!)).includes("Kit, left"), "somebody who left is there with their score, and it says so");
  const code = await page.evaluate(() => [...document.querySelectorAll(".tvs-layer:not([data-tvs-leaving]) [data-tv-winner]")].map((e) => e.getAttribute("data-tv-winner")));
  check(code.join() === "1,2,3", "the top three have their cards");
  check(!tv.errors.length, `the rules: nothing went wrong on the page (${tv.errors.join(" | ") || "ok"})`);
  await tv.close();
}

// `--only=<words>`: the televisions whose name has them, while working on one. With none named, all of them.
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
try {
  const wide = { width: 1280, height: 720 };
  type Job = [string, () => Promise<void>];
  const jobs: Job[] = partOf((
    [
      // By themselves: the first, so the page's code is built once, and those looked at closely as they run. Then the rest, three
      // at a time. In thirds for the suite (--part=k/3).
      ["2 players", () => television("2 players", of(2), {})],
      ["8 players, by itself", () => television("8 players, by itself", of(8).filter((s) => s.live === "climb"), { alone: true })],
      ["breaks", () => breaks("8 players", {})],
      ["breaks at 1280", () => breaks("8 players at 1280 × 720, the longest names", { ...wide, names: longest })],
      ["breaks, no movement", () => breaks("8 players, no movement", { reduced: true })],
      ["16 players, the longest names", () => television("16 players, the longest names", of(16), { names: longest })],
      ["8 players", () => television("8 players", of(8), {})],
      ["16 players at 1280", () => television("16 players at 1280 × 720", of(16), wide)],
      ["4 players, the longest names", () => television("4 players, the longest names", of(4), { names: longest })],
      ["8 players, the longest names, no movement", () => television("8 players, the longest names, no movement", of(8), { names: longest, reduced: true })],
      ["rules", rules],
      ["6 players", () => television("6 players", of(6), {})],
    ] as Job[]
  ).filter(([name]) => !only || name.includes(only)), process.argv);
  const alone = jobs.filter(([name], i) => !i || name.startsWith("breaks") || name.endsWith("by itself"));
  for (const job of alone) await job[1]();
  jobs.splice(0, jobs.length, ...jobs.filter((job) => !alone.includes(job)));
  await Promise.all([1, 2, 3].map(async () => {
    for (let next = jobs.shift(); next; next = jobs.shift()) await next[1]();
  }));
  check(castOf(16).length === 16, "sixteen seats");
} finally {
  await browser.close();
  await server.close();
}
check.report();
process.exit(0);
