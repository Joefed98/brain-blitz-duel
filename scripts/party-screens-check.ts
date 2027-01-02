/**
 * party-screens-check (docs/live/party-games.md): what a party game shows, in a browser, over a whole scripted match.
 *
 *  1. The phone, at 375×667 and 390×844, with the longest name there can be: every word is on the screen, whole, 10 px or more and clear of
 *     the others; nothing scrolls; the stick and the button are big enough to find with a thumb and never move between two moments.
 *  2. The TV, with sixteen of the longest names: the field is drawn, every name shown is wholly on the screen and none lies on
 *     another or under the line in big letters, which fits.
 *  3. The result each player sees after it, at both sizes, as the phone.
 *
 * About a minute for three games: the field is drawn without a graphics card.
 *
 *   bun scripts/party-screens-check.ts [game…] [--part=k/n]
 */
import { chromium, type Page } from "playwright";
import { PARTY_TYPES, type PartyType } from "../src/lib/party/catalogue";
import { partOf } from "./party/parts";
import { startTheatre } from "./party/theatre/server";
import { checker } from "./live-field-prove";

const check = checker("party-screens-check");
const args = process.argv.slice(2);
const named = args.filter((a) => !a.startsWith("--"));
if (named.some((t) => !(PARTY_TYPES as string[]).includes(t))) throw new Error(`no such party game: ${named.join(", ")}`);
const games = partOf(named.length ? PARTY_TYPES.filter((t) => named.includes(t)) : [...PARTY_TYPES], args);
const SIZES = [{ width: 375, height: 667 }, { width: 390, height: 844 }];
type Theatre = { theatre: { ready: boolean; ticks: number; draw(t: number): void } };

/** Everything wrong with the words on the page: off it, cut short, too small, or over one another. */
const wordsWrong = (within: string): string[] => {
  const out: string[] = [];
  const seen: { text: string; box: DOMRect }[] = [];
  const root = document.querySelector(within);
  if (!root) return [`no ${within}`];
  if (document.documentElement.scrollHeight > innerHeight + 1 || document.documentElement.scrollWidth > innerWidth + 1) out.push("the page scrolls");
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    const text = node.textContent!.trim();
    const el = node.parentElement!;
    const style = getComputedStyle(el);
    if (!text || style.visibility === "hidden" || el.closest("[aria-hidden='true'], .sr-only")) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const box = range.getBoundingClientRect();
    if (!box.width) continue;
    if (box.left < -1 || box.right > innerWidth + 1 || box.top < -1 || box.bottom > innerHeight + 1) out.push(`“${text}” is off the screen`);
    if (el.scrollWidth > el.clientWidth + 1 && style.overflow !== "visible" && style.display !== "inline") out.push(`“${text}” is cut short`);
    if (/…$/.test(text)) out.push(`“${text}” ends in dots`);
    if (parseFloat(style.fontSize) < 10) out.push(`“${text}” is ${style.fontSize}`);
    for (const other of seen) if (Math.min(box.right, other.box.right) - Math.max(box.left, other.box.left) > 2 && Math.min(box.bottom, other.box.bottom) - Math.max(box.top, other.box.top) > 4) out.push(`“${text}” lies on “${other.text}”`);
    seen.push({ text, box });
  }
  return out;
};

const { origin, close } = await startTheatre("party-screens");
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
async function open(view: string, type: PartyType, n: number, seat: number, viewport: { width: number; height: number }, errors: string[]): Promise<Page> {
  const page = await browser.newPage({ viewport });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${origin}/theatre.html?view=${view}&game=${type}&n=${n}&seed=5&seat=${seat}&long`, { timeout: 90_000 });
  await page.waitForFunction(() => "theatre" in window, null, { timeout: 90_000 });
  return page;
}

async function phone(type: PartyType, size: (typeof SIZES)[number]): Promise<void> {
  const name = `${type} on a phone, ${size.width}×${size.height}`;
  const errors: string[] = [];
  const page = await open("pad", type, 8, 2, size, errors);
  const ticks = await page.evaluate(() => (window as never as Theatre).theatre.ticks);
  const wrong = new Set<string>();
  const places = new Map<string, Set<string>>();
  const small = new Set<string>();
  let hands = 0;
  const moments = 24;
  for (let i = 0; i < moments; i++) {
    await page.evaluate((t) => (window as never as Theatre).theatre.draw(t), Math.round((ticks * i) / (moments - 1)));
    await page.waitForTimeout(190);
    for (const w of await page.evaluate(wordsWrong, ".party-pad")) wrong.add(w);
    const found = await page.evaluate(() => [[".party-stick", 110], [".party-jewel", 76], [".party-slab", 200], [".party-pull svg", 200], [".party-arc", 240], [".party-doors", 240], [".party-tray", 240], [".party-bid", 240]].flatMap(([sel, least]) => {
      const box = document.querySelector(sel as string)?.getBoundingClientRect();
      return box ? [{ sel: sel as string, at: [box.left, box.top, box.width].map(Math.round).join(), ok: box.width >= (least as number) && box.left >= 0 && box.right <= innerWidth && box.bottom <= innerHeight, both: !!document.querySelector("[data-hands='both']") }] : [];
    }));
    if (found.length) hands++;
    for (const { sel, at, ok, both } of found) {
      const key = `${sel}${both ? " of two" : ""}`;
      places.set(key, (places.get(key) ?? new Set()).add(at));
      if (!ok) small.add(`${sel} ${at}`);
    }
  }
  check(!wrong.size && !errors.length, `${name}: every word is there, whole and clear (${[...wrong, ...errors].slice(0, 4).join("; ") || "ok"})`);
  check(hands > moments / 3 && !small.size, `${name}: the controls are on the screen and easy to find (${hands} of ${moments} moments; ${[...small].join("; ") || "ok"})`);
  check([...places.values()].every((at) => at.size === 1), `${name}: and never move (${[...places].map(([k, at]) => `${k} ${[...at].join(" / ")}`).join("; ")})`);
  await page.close();
}

async function result(type: PartyType, size: (typeof SIZES)[number]): Promise<void> {
  const errors: string[] = [];
  const page = await open("after", type, 16, 3, size, errors);
  await page.waitForFunction(() => (window as never as Theatre).theatre.ready, null, { timeout: 30_000 });
  await page.waitForTimeout(900);
  const wrong = await page.evaluate(wordsWrong, "#root");
  check(!wrong.length && !errors.length, `${type}, the result, ${size.width}×${size.height}: every word is there, whole and clear (${[...wrong, ...errors].slice(0, 4).join("; ") || "ok"})`);
  await page.close();
}

async function tv(type: PartyType): Promise<void> {
  const errors: string[] = [];
  const page = await open("tv", type, 16, 0, { width: 960, height: 540 }, errors);
  const ticks = await page.evaluate(() => (window as never as Theatre).theatre.ticks);
  const ready = await page.evaluate(async () => {
    const { theatre } = window as never as Theatre;
    for (let i = 0; i < 500 && !theatre.ready; i++) {
      theatre.draw(1);
      await new Promise((r) => setTimeout(r, 60));
    }
    return theatre.ready;
  });
  const wrong = new Set<string>();
  let fewest = 99;
  const moments = 14;
  for (let i = 0; i < moments; i++) {
    const at = Math.round(((ticks - 2) * i) / (moments - 1));
    const said = await page.evaluate((t) => {
      const { theatre } = window as never as Theatre;
      for (const k of [6, 3, 0]) theatre.draw(Math.max(0, t - k));
      const names = [...document.querySelectorAll<HTMLElement>(".tvp-name")].filter((el) => el.style.visibility !== "hidden").map((el) => ({ text: el.textContent!, box: el.getBoundingClientRect() }));
      const out: string[] = [];
      names.forEach((a, k) => {
        if (a.box.left < -1 || a.box.right > innerWidth + 1 || a.box.top < -1 || a.box.bottom > innerHeight + 1) out.push(`${a.text} is off the screen at ${t}`);
        for (const b of names.slice(k + 1)) if (Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left) > 2 && Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top) > 2) out.push(`${a.text} lies on ${b.text} at ${t}`);
      });
      for (const word of document.querySelectorAll(".tvp-call > *")) {
        const box = word.getBoundingClientRect();
        if (box.left < 0 || box.right > innerWidth) out.push(`“${word.textContent}” is off the screen at ${t}`);
        for (const a of names) if (Math.min(a.box.right, box.right) - Math.max(a.box.left, box.left) > 6 && Math.min(a.box.bottom, box.bottom) - Math.max(a.box.top, box.top) > 6) out.push(`“${word.textContent}” lies on ${a.text} at ${t}`);
      }
      return { out, n: names.length };
    }, at);
    said.out.forEach((w) => wrong.add(w));
    fewest = Math.min(fewest, said.n);
  }
  check(ready && !errors.length, `${type} on the TV: the field is drawn (${errors[0] ?? "ok"})`);
  check(!wrong.size, `${type} on the TV: sixteen long names, all on the screen and none on another or under the big line (${[...wrong].slice(0, 4).join("; ") || "ok"}; never fewer than ${fewest})`);
  await page.close();
}

for (const type of games) await Promise.all([tv(type), (async () => {
  for (const size of SIZES) await Promise.all([phone(type, size), result(type, size)]);
})()]);
await browser.close();
await close();
check.report();
process.exit(0);
