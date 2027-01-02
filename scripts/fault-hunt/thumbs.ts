/** Two quick thumbs, slid taps and fast strokes on the real puzzles, in Practice: each touch is read back off the board a player sees. */
import type { CDPSession } from "playwright";

import { guest, sleep, type Hunt, type Pace, type Phone } from "./kit";
import { roundScreen } from "./play";

type Point = { x: number; y: number };
interface Hand { down(id: number, p: Point): Promise<void>; move(id: number, p: Point): Promise<void>; up(id: number): Promise<void>; tap(p: Point): Promise<void>; both(a: Point, b: Point): Promise<void> }

function hand(cdp: CDPSession): Hand {
  const on = new Map<number, Point>();
  const send = (type: "touchStart" | "touchMove") => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: [...on].map(([id, p]) => ({ id, ...p })) });
  const h: Hand = {
    async down(id, p) { on.set(id, p); await send("touchStart"); },
    async move(id, p) { on.set(id, p); await send("touchMove"); },
    // Chromium lifts the finger a touchEnd names and leaves the others down.
    async up(id) { const p = on.get(id)!; on.delete(id); await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: on.size ? [{ id, ...p }] : [] }); },
    async tap(p) { await h.down(1, p); await sleep(40); await h.up(1); await sleep(250); },
    // The second thumb lands before the first is let go of.
    async both(a, b) { await h.down(1, a); await sleep(50); await h.down(2, b); await sleep(40); await h.up(1); await sleep(40); await h.up(2); await sleep(500); },
  };
  return h;
}

/** The middles of what a selector finds, in page order, with what each says. */
const places = (p: Phone, sel: string) =>
  p.page.evaluate((s) => [...document.querySelectorAll<HTMLElement>(s)].filter((e) => e.getClientRects().length).map((e) => { const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height, text: (e.textContent ?? "").trim(), data: { ...e.dataset } as Record<string, string> }; }), sel);
const count = async (p: Phone, sel: string) => (await places(p, sel)).length;

async function into(h: Hunt, pace: Pace, page: string): Promise<{ p: Phone; f: Hand }> {
  const p = await guest(h, page, { pace });
  await p.go(`/practice?page=${page}`, "text=/^Play/");
  await p.tap(/^play (normal|easy|hard)/i, { quiet: true });
  for (let i = 0; i < 40 && (await roundScreen(p)) !== "game"; i++) { await p.tap(/^(ready|i.m in|let.s go|got it|skip|continue)\b/i, { may: true, ms: 500, quiet: true }); await sleep(400); }
  // The countdown lies over the board and takes any touch until it is over.
  await p.page.waitForFunction(() => ![...document.querySelectorAll(".intro-count")].some((e) => e.getClientRects().length > 0), null, { timeout: 20_000 }).catch(() => undefined);
  await sleep(1200);
  await p.shot("dealt");
  return { p, f: hand(await p.context.newCDPSession(p.page)) };
}
/** What the touches came to against what they should have. */
function expect(h: Hunt, p: Phone, what: string, ok: boolean, got: unknown) {
  h.write({ who: p.who, touches: what, ok, got });
  console.log(`${ok ? "ok  " : "LOST"} ${p.who}: ${what} (${JSON.stringify(got)?.slice(0, 160)})`);
  if (!ok) h.fault(p.who, "touch lost", what, { got });
}

export async function words(h: Hunt, pace: Pace) {
  {
    const { p, f } = await into(h, pace, "wordhunt");
    const at = await places(p, "[data-wordhunt-board] [data-cell]");
    const row = at.filter((c) => Math.abs(c.y - at[0]!.y) < 5);
    const entry = async () => ((await places(p, "[data-fg-entry]"))[0]?.text ?? "").replace(/[^A-Za-z]/g, "");
    await f.both(row[0]!, row[1]!);
    expect(h, p, "two overlapping taps are two letters", (await entry()).length === 2, await entry());
    await p.shot("two-taps");
    await f.tap(row[1]!); await f.tap(row[0]!);
    await f.down(1, row[0]!); await f.move(1, { x: row[0]!.x + 11, y: row[0]!.y }); await f.up(1); await sleep(300);
    await p.shot("slid");
    h.write({ who: p.who, after: await entry() });
  }
  {
    const { p, f } = await into(h, pace, "letterwheel");
    const letters = (await places(p, "[data-lw-wheel] *")).filter((l) => /^[A-Z]$/.test(l.text));
    await f.both(letters[0]!, letters.find((l) => l.text !== letters[0]!.text)!);
    const word = /(\b[A-Z]{1,7})$/.exec((await p.text()).trim())?.[1] ?? "";
    expect(h, p, "two overlapping taps are two letters", word.length === 2, word);
    await p.shot("two-taps");
  }
  {
    const { p, f } = await into(h, pace, "swapword");
    const at = await places(p, "[data-sw-tile]");
    const before = at.map((a) => a.text).join("");
    const a = at.findIndex((t) => t.data["lit"] !== "green" && t.text), b = at.findIndex((t, i) => i > a && t.text && t.text !== at[a]!.text);
    await f.both(at[a]!, at[b]!);
    await sleep(700);
    const after = (await places(p, "[data-sw-tile]")).map((x) => x.text).join("");
    expect(h, p, "two overlapping taps swap the two tiles", before !== after, { before, after });
    await p.shot("two-taps");
  }
  {
    const { p, f } = await into(h, pace, "wordsmith");
    const at = (await places(p, "[data-wordsmith-tile]")).filter((t) => t.w > 20);
    await f.both(at[0]!, at[2]!);
    const word = / ([A-Z]+) Shuffle/.exec(await p.text())?.[1] ?? "";
    await p.shot("two-taps");
    expect(h, p, "two overlapping taps are two letters", word === `${at[0]!.text}${at[2]!.text}`, word);
  }
}

export async function boards(h: Hunt, pace: Pace) {
  {
    const { p, f } = await into(h, pace, "nonogram");
    const at = await places(p, "[data-nono-index]");
    const row = at.filter((c) => Math.abs(c.y - at[0]!.y) < 5);
    await f.down(1, row[0]!); await sleep(40); await f.move(1, row[4]!); await sleep(40); await f.up(1); await sleep(400);
    const marked = (await places(p, "[data-nono-index]")).slice(0, 5).map((c) => c.data["mark"] ?? c.data["state"] ?? "");
    await p.shot("fast-stroke");
    expect(h, p, "a fast stroke paints every square it crosses", new Set(marked).size === 1 && !!marked[0], marked);
  }
  {
    const { p, f } = await into(h, pace, "sudoku");
    const keys = (await places(p, "[data-game-controls] button")).filter((k) => /^[1-9]/.test(k.text));
    h.write({ who: p.who, keys: keys.map((k) => k.text) });
    await p.shot("keys");
    if (keys.length > 1) await f.both(keys[0]!, keys[1]!);
  }
  {
    const { p, f } = await into(h, pace, "numpyramid");
    const stones = await places(p, "[data-np-stone]"), cells = (await places(p, "[data-np-pair-cell]")).filter((c) => !c.text);
    await f.both(stones[0]!, cells[0]!);
    await p.shot("two-taps");
    const left = await count(p, "[data-np-stone]");
    expect(h, p, "a stone and then its place, two overlapping taps, sets it", left === stones.length - 1, { was: stones.length, left });
  }
  {
    const { p, f } = await into(h, pace, "fences");
    const box = (await places(p, "[data-game-stage] svg")).sort((a, b) => b.w * b.h - a.w * a.h)[0]!;
    await f.both({ x: box.x - box.w / 4, y: box.y }, { x: box.x + box.w / 4, y: box.y });
    await p.shot("two-taps");
    const moves = /(\d+) moves/.exec(await p.text())?.[1];
    expect(h, p, "two overlapping taps draw two lines", moves === "2", moves);
  }
}

export async function more(h: Hunt, pace: Pace) {
  {
    const { p, f } = await into(h, pace, "flow");
    const at = await places(p, "[data-flow-pair]");
    // From the topmost dot, one fast stroke two squares down: the squares between are drawn too.
    const d = [...at].sort((x, y) => x.y - y.y)[0]!, cell = Math.min(...at.flatMap((x, i) => at.slice(i + 1).map((y) => Math.max(Math.abs(x.x - y.x), Math.abs(x.y - y.y)))).filter((n) => n > 20));
    const before = await p.page.evaluate(() => document.querySelector("[data-game-stage]")!.innerHTML.length);
    await f.down(1, d); await sleep(40); await f.move(1, { x: d.x, y: d.y + cell * 2 }); await sleep(40); await f.up(1); await sleep(400);
    h.write({ who: p.who, cell, before, after: await p.page.evaluate(() => document.querySelector("[data-game-stage]")!.innerHTML.length) });
    await p.shot("fast-stroke");
  }
  {
    const { p, f } = await into(h, pace, "trail");
    const at = await places(p, "[data-trail-cell]");
    h.write({ who: p.who, cells: at.slice(0, 12).map((c) => ({ t: c.text, ...c.data })) });
    await p.shot("board");
    void f;
  }
  {
    const { p, f } = await into(h, pace, "tilegrid");
    const rack = await places(p, "[data-tg-loose]"), cells = await places(p, "[data-tg-cell]");
    await f.both(rack[0]!, cells[Math.floor(cells.length / 2)]!);
    await p.shot("two-taps");
    const left = await count(p, "[data-tg-loose]");
    expect(h, p, "a tile and then its square, two overlapping taps, sets it", left === rack.length - 1, { was: rack.length, left });
  }
  {
    const { p, f } = await into(h, pace, "checkout");
    const [board] = await places(p, "[data-game-arena]");
    const darts = () => p.page.evaluate(() => document.querySelector("[data-checkout-darts]")?.textContent ?? "");
    const was = await darts();
    await p.shot("board");
    await f.both({ x: board!.x - 60, y: board!.y }, { x: board!.x + 60, y: board!.y });
    await sleep(900);
    await p.shot("two-taps");
    h.write({ who: p.who, darts: [was, await darts()] });
  }
  {
    const { p, f } = await into(h, pace, "numline");
    const [line] = await places(p, "[data-numline-board], [data-game-arena]");
    await f.tap({ x: line!.x, y: line!.y });
    await p.shot("placed");
    void line;
  }
}
