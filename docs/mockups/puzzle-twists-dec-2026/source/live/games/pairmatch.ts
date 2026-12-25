// Matchmaker · earned peeks: today's 3 s preview stays. On top of it, a clean match (one with no miss since your last
// match) earns a peek: tap the peek chip, then a row, and that row turns face up for 1 s. You hold at most two, so a full
// hand wastes the next clean match; when and where to spend one is the decision. Drawn on today's live board (the intro
// example, 30 cards in 5 columns), the peeked row's faces captured from today's own preview.
//
// Pairs (card indices): hexagon Y 0·18, square P 1·13, circle P 2·26, square Y 3·7, star G 4·20, diamond Y 5·12,
// square B 6·19, circle Y 8·27, star P 9·11, square R 10·25, star Y 14·22, diamond R 15·16, triangle Y 17·29,
// star B 21·23, triangle G 24·28.
import { practiceGameUrl } from "../../../../../../scripts/practice-side-lib";
import { ORIGIN, type Ctx, type Frame, type Game } from "../lib";

const PAIRS: [number, number][] = [
  [0, 18], [15, 16], [1, 13], [2, 26], [3, 7], [4, 20], [5, 12], [6, 19], [8, 27], [9, 11], [10, 25], [14, 22], [17, 29], [21, 23], [24, 28],
];
const COLS = 5;

/** The gold pair is cut: its star tag is hidden on today's cards. */
const NO_GOLD = ".pairmatch-gold-tag{display:none!important}";

/**
 * Today's card faces, from a second copy of the same round caught inside today's 3 s face-up preview (lib.ts's
 * openGame waits past it, so this opens the round itself: the same practice URL and the same intro-example deal).
 */
async function faces(ctx: Ctx, cards: number[]) {
  const out: Record<string, any> = {};
  if (!cards.length) return out;
  const browser = ctx.page.context().browser()!;
  const context = await browser.newContext({ viewport: { width: ctx.W, height: ctx.H }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.clock.install();
  await page.route("**/_serverFn/**", (route) => {
    const body = route.request().postData() ?? "";
    return route.continue({ postData: body.replace(/("k":\["type","example"\],"v":\[\{"t":1,"s":"\w+"\},)\{"t":2,"s":3\}/, '$1{"t":2,"s":2}') });
  });
  await page.goto(practiceGameUrl(ORIGIN, "pairmatch"), { waitUntil: "domcontentloaded" });
  const ready = page.getByRole("button", { name: /^Ready/ }).first();
  await ready.waitFor({ timeout: 150_000 });
  await page.addStyleTag({ content: NO_GOLD });
  // The page clock stands still from here, so the 3 s preview can't run out while the stage loads.
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
  await ready.click();
  for (let k = 0; k < 300; k++) {
    if (await page.evaluate(() => document.querySelectorAll(".pairmatch-flipper.is-open").length >= 30)) break;
    await page.clock.runFor(50);
  }
  await page.clock.runFor(200);
  await page.waitForTimeout(600); // the flip's CSS transition settles
  // One shot of the whole board at once (the preview lasts 3 s), then each card cut from it.
  const shot = (await page.screenshot()).toString("base64");
  const boxes = await page.locator("[data-pair-card]").evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }));
  for (const i of cards) out[i] = boxes[i];
  out.shot = shot;
  await context.close();
  return out;
}

async function press(ctx: Ctx, i: number, settle = 160) {
  const box = await ctx.page.locator("[data-pair-card]").nth(i).boundingBox();
  if (!box) throw new Error("no card " + i);
  await ctx.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await ctx.page.mouse.down();
  await ctx.page.mouse.up();
  await ctx.wait(settle);
}

/** Play: pause the page clock, capture faces for `rows`, wait out the preview, then the given turns (pairs of cards). */
async function play(ctx: Ctx, rows: number[], turns: [number, number][]) {
  const cards = rows.flatMap((r) => Array.from({ length: COLS }, (_, c) => r * COLS + c));
  (ctx as any).faces = await faces(ctx, cards);
  const now = await ctx.page.evaluate(() => Date.now());
  await ctx.page.clock.pauseAt(now + 1000);
  await ctx.wait(3200);
  await ctx.page.addStyleTag({ content: NO_GOLD });
  for (const [a, b] of turns) {
    await press(ctx, a, 120);
    await press(ctx, b, 1300);
  }
  await ctx.wait(800);
}

interface Peek {
  held: number;
  /** A row shown face up (the peek in use), with its faces from today's preview. */
  row?: number;
  rowTone?: "gold" | "red";
  note?: string;
  noteTone?: "" | "good" | "bad";
}

/** The peek chip (in place of today's gold-pair chip, which goes) and, when one is spent, the peeked row face up. */
const peek = (ctx: Ctx, p: Peek) =>
  ctx.draw(
    (tw, a: any) => {
      const cards = [...document.querySelectorAll("[data-pair-card]")].map((el) => el.getBoundingClientRect());
      if (a.row != null) {
        const first = cards[a.row * 5]!, last = cards[a.row * 5 + 4]!;
        const col = a.rowTone === "red" ? "#E5484D" : "#E2C07A";
        for (let c = 0; c < 5; c++) {
          const i = a.row * 5 + c, r = cards[i]!;
          const f = a.faces?.[i];
          // A card already face up (matched) shows as today; only face-down cards take the peek's face.
          const up = document.querySelectorAll("[data-pair-card]")[i]!.querySelector(".pairmatch-flipper.is-open");
          if (f && !up) tw.add(`<div style="left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;background-image:url(data:image/png;base64,${a.faces.shot});background-size:${innerWidth}px ${innerHeight}px;background-position:${-f.x}px ${-f.y}px"></div>`);
        }
        tw.add(`<div style="left:${first.left - 5}px;top:${first.top - 5}px;width:${last.right - first.left + 10}px;height:${first.height + 10}px;border-radius:12px;border:3px solid ${col};box-shadow:0 0 16px ${col}99"></div>`);
        tw.add(`<div class="tw-chip ${a.rowTone === "red" ? "red" : "gold"}" style="left:${first.left + 6}px;top:${first.top - 17}px;height:24px;font-size:12px">Peek · 1 s</div>`);
      }
      // Today's Streak and Gold pills go (both cut); the peek chip sits beside Misses in today's pill row.
      const bar = document.querySelector("[data-polish='pairmatch'] [data-game-controls='status']") as HTMLElement;
      const pills = [...bar.querySelectorAll("*")].filter((el) => /^(Streak|Gold)\b/.test((el as HTMLElement).innerText?.trim() ?? "") && (el as HTMLElement).innerText.trim().split("\n").length <= 2 && el.getBoundingClientRect().height < 60);
      for (const el of pills) (el as HTMLElement).style.visibility = "hidden";
      const bw = bar.getBoundingClientRect().width;
      const misses = [...bar.querySelectorAll("*")].find((el) => /^Misses\b/.test((el as HTMLElement).innerText?.trim() ?? "") && el.getBoundingClientRect().width < bw * 0.6) as HTMLElement;
      const m = misses.getBoundingClientRect();
      const eye = (on: boolean) => `<svg width="20" height="14" viewBox="0 0 20 14"><path d="M1 7 Q10 -2 19 7 Q10 16 1 7Z" fill="${on ? "#E2C07A" : "none"}" stroke="${on ? "#6B4E1C" : "#8F9BBF"}" stroke-width="1.6"/><circle cx="10" cy="7" r="2.6" fill="${on ? "#2B1E06" : "#8F9BBF"}"/></svg>`;
      // Misses moves left a little so the pair of pills stays centred.
      const chipW = 150, gap = 10, total = m.width + gap + chipW;
      const left = (innerWidth - total) / 2;
      misses.style.transform = `translateX(${left - m.left}px)`;
      tw.add(`<div data-hit style="left:${left + m.width + gap}px;top:${m.top + m.height / 2 - 23}px;height:46px;width:${chipW}px;display:flex;align-items:center;justify-content:center;gap:5px;padding:0 10px;border-radius:23px;
        background:${a.held ? "#2A2140" : "#1B2340"};border:2px solid ${a.held ? "#E2C07A" : "#ffffff22"};box-shadow:${a.held ? "0 0 12px #E2C07A66" : "none"};font-weight:800;font-size:16px;white-space:nowrap;color:${a.held ? "#F7DFA0" : "#B8C1DC"}">
        ${eye(a.held > 0)}${eye(a.held > 1)}<span>Peek${a.held === 1 ? "" : "s"} ${a.held}</span></div>`);
      if (a.note) {
        const b = tw.rect("[data-game-arena]");
        tw.add(`<div class="tw-note ${a.noteTone ?? ""}" style="left:${b.cx}px;top:${b.y - 34}px;transform:translateX(-50%);white-space:nowrap;font-size:12.5px">${a.note}</div>`);
      }
    },
    { ...p, faces: (ctx as any).faces },
  );

const frames: Frame[] = [
  {
    id: "twist",
    title: "The twist: today’s 3 s preview stays. A clean match (no miss since your last one) earns a peek: tap Peek, then a row, and it turns face up for 1 s. Hold two at most.",
    hud: { secondsLeft: 84, score: { label: "Best", value: 176 } },
    play: (ctx) => play(ctx, [], [[0, 18]]),
    overlay: (ctx) => peek(ctx, { held: 1 }),
  },
  {
    id: "great",
    title: "Great move: two clean matches have filled the hand, so spend one now on the bottom row, untouched since the preview. Held, the next clean match would earn nothing.",
    hud: { secondsLeft: 76, score: { label: "Best", value: 176 }, race: { me: 0.14, rivals: [0.1] } },
    play: (ctx) => play(ctx, [5], [[0, 18], [15, 16]]),
    overlay: (ctx) => peek(ctx, { held: 1, row: 5 }),
  },
  {
    id: "average",
    title: "Average move: after two misses along the top row, a peek on that same row. Legal, but it shows four cards turned over seconds ago.",
    hud: { secondsLeft: 76, score: { label: "Best", value: 176 }, race: { me: 0.07, rivals: [0.1] } },
    play: (ctx) => play(ctx, [0], [[0, 18], [1, 2], [3, 4]]),
    overlay: (ctx) => peek(ctx, { held: 0, row: 0, rowTone: "red" }),
  },
  {
    id: "win",
    title: "Win: all fifteen pairs, two peeks spent where nothing had been turned. The cards show their faces as today, and the board’s edge lights gold.",
    hud: { secondsLeft: 22, score: { label: "Score", value: 190 }, race: { me: 1, rivals: [0.8] } },
    play: (ctx) => play(ctx, [], PAIRS),
    overlay: (ctx) => peek(ctx, { held: 0 }),
    finish: "win",
  },
  {
    id: "loss",
    title: "Loss: the average line. Peeks spent on rows already known, misses piled up in the bottom half, and the clock ran out with five pairs left.",
    hud: { secondsLeft: 0, score: { label: "Score", value: 92 }, race: { me: 0.67, rivals: [1] } },
    play: (ctx) => play(ctx, [], [[0, 18], [1, 2], [3, 4], [1, 13], [2, 26], [3, 7], [4, 20], [5, 12], [6, 19], [8, 27], [9, 11], [10, 25], [17, 21], [14, 24]]),
    overlay: (ctx) => peek(ctx, { held: 0 }),
    finish: "loss",
    toast: { text: "Time ran out · five pairs left", tone: "bad" },
  },
  {
    id: "reveal",
    title: "Answer reveal (#745 B): every pair found, with the peeks used and the memory misses counted.",
    play: (ctx) => play(ctx, [], PAIRS),
    reveal: {
      score: 190, tier: "Supercharged", detail: "Solved · 150 + speed 20 + clean memory 20", clock: "66s",
      summary: ["Yours: 15 of 15", "Peeks: 2 used", "0 memory misses"], legend: ["Clean: no miss since the last match", "Peek: a row face up 1 s"],
    },
  },
];

const game: Game = { id: "pairmatch", name: "Matchmaker", category: "attention", clock: 90, best: 176, twist: "earned peeks", frames };
export default game;
