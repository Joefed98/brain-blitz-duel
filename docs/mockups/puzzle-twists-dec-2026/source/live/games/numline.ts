// Ballpark · placeable reference pins: three brass pins for the whole round. Drop one anywhere on a line before you
// estimate and it shows its exact value there. Where (and on which line) to spend them is the decision. Drawn on today's
// live glass ruler (the intro example: 0 to 1, 0 to 100, 0 to 1,000).
//
// Line 3 (0 to 1,000) holds the hard ones: 6³ = 216, 1,000 ÷ 13 + 600 = 676.9, 5³ = 125, 100√79 = 888.8, 100√17 = 412.3.
// Lines 1 and 2 are fractions, percents and small sums the ruler's ends already pin down.
import type { Ctx, Frame, Game } from "../lib";

const LINES: number[][] = [
  [4 / 5, 7 / 9, 0.22, 0.53, 1 / 10],
  [0.06, 0.54, 0.75, 0.81, 0.33],
  [0.216, 8800 / 13 / 1000, 0.125, Math.sqrt(79) / 10, Math.sqrt(17) / 10],
];
/**
 * Line 3's placements, as a share of the line: within today's full band (3 %) but past its bullseye (1.5 %), so today's
 * gap labels never say "bullseye" (that bonus is cut). The two pinned roots land closest.
 */
const NEAR = [0.019, -0.018, 0.017, -0.016, 0.017];

/** The ruler's geometry (numlineRuler.tsx): the svg is H tall with 35 px above and below the line. */
async function yAt(ctx: Ctx, share: number) {
  return ctx.page.evaluate((s) => {
    const svg = document.querySelector("[data-ruler]") as SVGSVGElement;
    const r = svg.getBoundingClientRect();
    const H = Number(svg.getAttribute("height"));
    const rh = H - 70;
    return { y: r.top + ((35 + (1 - s) * rh) * r.height) / H, x: r.left + r.width * 0.5 };
  }, share);
}

async function pause(ctx: Ctx) {
  const now = await ctx.page.evaluate(() => Date.now());
  await ctx.page.clock.pauseAt(now + 1000);
}

/** Drag the gold line to `share` and press Place (a line's fifth placement waits for today's 1.5 s drop). */
async function placeAt(ctx: Ctx, share: number, fifth: boolean, press = true) {
  const { x, y } = await yAt(ctx, share);
  await ctx.page.mouse.move(x, y);
  await ctx.page.mouse.down();
  await ctx.page.mouse.move(x, y + 0.5);
  await ctx.page.mouse.move(x, y);
  await ctx.page.mouse.up();
  // Let the gold line settle (page clock and real time both) before Place reads it.
  await ctx.wait(120);
  await ctx.page.waitForTimeout(120);
  await ctx.wait(60);
  if (!press) return;
  await ctx.page.locator("[data-game-stage]").getByRole("button", { name: /^place$/i }).click();
  await ctx.wait(fifth ? 2400 : 300);
}

/** Lines played in full (near the truth), then `extra` placements on the next line. */
async function play(ctx: Ctx, lines: number, extra: number[] = [], marker?: number) {
  await pause(ctx);
  for (let l = 0; l < lines; l++) for (let i = 0; i < 5; i++) await placeAt(ctx, LINES[l]![i]! + 0.02, i === 4);
  for (const [i, s] of extra.entries()) await placeAt(ctx, s, i === 4);
  if (marker !== undefined) await placeAt(ctx, marker, false, false);
}

interface Pins {
  /** Placed pins on the current ruler: share and the value it reads. */
  at: { share: number; text: string; tone?: "gold" | "red" }[];
  left: number;
  note?: string;
  noteTone?: "" | "good" | "bad";
  /** Ring round a pin's neighbour mark, if any. */
}

/** The pins: a brass bar across the glass with its exact value on a brass plate inside the ruler, and the holder. */
const pins = (ctx: Ctx, p: Pins) =>
  ctx.draw(
    (tw, a: any) => {
      const svg = document.querySelector("[data-ruler]") as SVGSVGElement;
      const r = svg.getBoundingClientRect();
      const H = Number(svg.getAttribute("height"));
      const W = Number(svg.getAttribute("width"));
      const k = r.height / H;
      const rh = H - 70;
      const twd = Math.round(Math.max(88, Math.min(124, W * 0.325)));
      const rx = r.left + ((W - twd) / 2) * k;
      const gw = twd * k;
      const yOf = (s: number) => r.top + (35 + (1 - s) * rh) * k;
      // Bullseyes are cut, so the upgrade's gap label always gives the distance: a live "bullseye" label (a drag can land
      // inside 1.5 %) is rewritten from its own gap bar's height.
      for (const off of document.querySelectorAll("[data-ruler-off]")) {
        if (!/bullseye/.test(off.textContent ?? "")) continue;
        const i = off.getAttribute("data-ruler-off");
        // Where the player put it (the gap's dashed line) and the true spot (the diamond: its path starts 7 above it).
        const you = document.querySelector(`[data-ruler-gap="${i}"] line`) as SVGLineElement | null;
        const dia = [...document.querySelectorAll(`[data-numline-placed="${i}"] path`)].find((d) => / l7 7 /.test(d.getAttribute("d") ?? ""));
        if (!you || !dia) continue;
        const yTrue = Number((dia.getAttribute("d") ?? "").split(" ")[1]) + 7;
        const gap = Math.abs(Number(you.getAttribute("y1")) - yTrue) / rh;
        off.textContent = `${(Math.max(0.1, gap * 100)).toFixed(1)} % off`;
      }
      for (const pin of a.at) {
        const y = yOf(pin.share);
        const col = pin.tone === "red" ? "#E5484D" : "#C9A24E";
        tw.svg(`<line x1="${rx + 3}" x2="${rx + gw - 3}" y1="${y}" y2="${y}" stroke="${col}" stroke-width="3" stroke-dasharray="7 3"/>
          <circle cx="${rx + 4}" cy="${y}" r="5" fill="${col}" stroke="#3B2A0C" stroke-width="1.5"/>`);
        tw.add(`<div class="tw-badge" style="left:${rx + gw - 58}px;top:${y - 13}px;height:24px;min-width:52px;padding:0 6px;font-size:13px;${pin.tone === "red" ? "background:radial-gradient(circle at 35% 30%,#FFD0D4,#E5484D 60%,#8C1C22);border-color:#5C1015;color:#fff" : ""}">${pin.text}</div>`);
      }
      // The holder: brass pins left for the round, top right of the board.
      const b = tw.rect("[data-game-arena]");
      const pinSvg = (on: boolean) => `<svg width="14" height="22" viewBox="0 0 14 22"><circle cx="7" cy="6" r="5.5" fill="${on ? "#E2C07A" : "none"}" stroke="${on ? "#6B4E1C" : "#8F9BBF"}" stroke-width="1.5"/><line x1="7" y1="11" x2="7" y2="21" stroke="${on ? "#E2C07A" : "#8F9BBF"}" stroke-width="2.5" stroke-linecap="round"/></svg>`;
      const icons = Array.from({ length: 3 }, (_, i) => pinSvg(i < a.left)).join("");
      tw.add(`<div class="tw-chip gold" data-hit style="left:${b.r - 112}px;top:${b.y + 2}px;width:110px;height:48px;flex-direction:column;gap:1px;padding:3px 6px">
        <div style="display:flex;gap:3px">${icons}</div><div style="font-size:11px">Pins · ${a.left} left</div></div>`);
      if (a.note) tw.add(`<div class="tw-note ${a.noteTone ?? ""}" style="left:${b.x + 2}px;top:${b.y + 2}px;width:${Math.min(150, rx - b.x - 10)}px;font-size:12px;padding:5px 7px;line-height:1.25">${a.note}</div>`);
    },
    p,
  );

const L3 = LINES[2]!;
const frames: Frame[] = [
  {
    id: "twist",
    title: "The twist: three brass pins for the whole round. Drop one on a line before you estimate and it shows its exact value there. Which line, and where, is yours to choose.",
    hud: { secondsLeft: 88, score: { label: "Best", value: 171 } },
    overlay: (ctx) => pins(ctx, { at: [], left: 3, note: "Tap Pins, then the ruler: the pin reads its value" }),
  },
  {
    id: "great",
    title: "Great move: all three pins kept for the 0 to 1,000 line. Dropped near 410 and 890, they read their exact heights, so √17 and √79 go straight beside them.",
    hud: { secondsLeft: 47, score: { label: "Best", value: 171 }, race: { me: 0.68, rivals: [0.6] } },
    play: (ctx) => play(ctx, 2, [], L3[0]! + 0.02),
    overlay: (ctx) => pins(ctx, { at: [{ share: 0.408, text: "408" }, { share: 0.893, text: "893" }], left: 1, note: "Roots line: pins where the guesses are hardest", noteTone: "good" }),
  },
  {
    id: "average",
    title: "Average move: two pins on the first line, at a half and three quarters. Legal and accurate, but the fractions line was easy from its ends, and the roots line will have one pin.",
    hud: { secondsLeft: 84, score: { label: "Best", value: 171 }, race: { me: 0.05, rivals: [0.07] } },
    play: (ctx) => play(ctx, 0, [], 0.8 * 1.01),
    overlay: (ctx) => pins(ctx, { at: [{ share: 0.5, text: "0.50", tone: "red" }, { share: 0.75, text: "0.75", tone: "red" }], left: 1, note: "Spent on the easy line", noteTone: "bad" }),
  },
  {
    id: "win",
    title: "Win: the roots line done with two pins, every number within 3 %. The marks drop onto their true spots as today, and the board’s edge lights gold.",
    hud: { secondsLeft: 21, score: { label: "Score", value: 188 }, race: { me: 1, rivals: [0.8] } },
    play: (ctx) => play(ctx, 2, L3.map((v, i) => v + NEAR[i]!)),
    overlay: (ctx) => pins(ctx, { at: [{ share: 0.408, text: "408" }, { share: 0.893, text: "893" }], left: 1 }),
    finish: "win",
  },
  {
    id: "loss",
    title: "Loss: the average line. The last pin went near 1,000 ÷ 13 + 600, √79 went in at 800 with nothing to check it against, and the clock ran out before √17.",
    hud: { secondsLeft: 0, score: { label: "Score", value: 98 }, race: { me: 0.93, rivals: [1] } },
    play: (ctx) => play(ctx, 2, [L3[0]! + 0.02, L3[1]! - 0.019, L3[2]! + 0.018, 0.8]),
    overlay: (ctx) => pins(ctx, { at: [{ share: 0.6, text: "600" }], left: 0 }),
    finish: "loss",
    toast: { text: "Time ran out · √79 went in 10 % low", tone: "bad" },
  },
  {
    id: "reveal",
    title: "Answer reveal (#745 B): the roots line with each mark on its true spot and the two pins shown where they were dropped.",
    play: (ctx) => play(ctx, 2, L3.map((v, i) => v + NEAR[i]!)),
    overlay: (ctx) => pins(ctx, { at: [{ share: 0.408, text: "408" }, { share: 0.893, text: "893" }], left: 1 }),
    reveal: {
      score: 188, tier: "Supercharged", detail: "Solved · 150 + speed 18 + on target 20", clock: "69s",
      summary: ["Yours: 15 placed", "15 within 3 %", "Pins: 2 of 3 used"], legend: ["Brass bar: a pin’s exact value", "Gap bar: how far off"],
    },
  },
];

const game: Game = { id: "numline", name: "Ballpark", category: "number", clock: 90, best: 171, twist: "reference pins", frames };
export default game;
