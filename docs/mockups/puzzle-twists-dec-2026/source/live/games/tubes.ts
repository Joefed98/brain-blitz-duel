// Polypotions · the one-pour vial. The empty flask of the intro example (flask 1, top left) becomes a vial with a brass
// collar: it takes ONE pour for the whole round (pouring out of it stays free, and Undo gives the pour back).
// Proved on this board by A* (tubesLowerBound, as tubesLevelMinimum) with the vial's pours as part of the state:
//   - with no pour into the vial the board can't be finished at all (the spare is needed);
//   - with one pour the minimum is 24, today's par;
//   - of the nine possible first pours into the vial, only red (flask 3's top) leaves the board finishable; the other
//     eight, today's stored opening (purple from flask 2) among them, leave no way to sort it (the search runs dry).
import type { Ctx, Frame, Game } from "../lib";

const STAGE = "[data-logic-stage]";
const flask = (n: number) => `${STAGE} button[aria-label^="Flask ${n + 1}:"]`;
/** The vial's line: red into the vial first, then a shortest finish (24 pours, par; one pour into the vial). */
const LINE = "2>0,1>3,9>7,2>4,2>9,2>8,4>2,1>4,8>1,8>4,3>8,6>8,9>3,5>9,5>2,6>5,1>6,1>9,0>1,4>1,4>2,7>4,9>7,4>9";
/** Today's stored shortest line opens by pouring purple into the empty flask. */
const TODAY = "1>0,2>1,2>4";

/** One pour with real taps: lift the source, then tap the destination (as scripts/shots/drivers/logic.ts). */
async function pours(ctx: Ctx, line: string) {
  for (const m of line.split(",")) {
    const [from, to] = m.split(">").map(Number) as [number, number];
    const before = await ctx.page.locator(flask(to)).first().getAttribute("aria-label");
    for (let attempt = 0; attempt < 3; attempt++) {
      if (await ctx.page.locator(`${STAGE} [data-flask].border-primary`).count()) {
        await ctx.page.locator(`${STAGE} [data-flask].border-primary`).first().click();
        await ctx.wait(200);
      }
      await ctx.page.locator(flask(from)).first().click();
      await ctx.wait(200);
      await ctx.page.locator(flask(to)).first().click();
      await ctx.wait(700);
      if ((await ctx.page.locator(flask(to)).first().getAttribute("aria-label")) !== before) break;
    }
  }
}

type Tone = "" | "gold" | "red";
/** The vial: a brass collar round flask 1's neck with its pours left, and a ring in the state's tone. */
const vial = (ctx: Ctx, a: { left: number; tone: Tone; note?: string; noteTone?: string; rule?: boolean }) =>
  ctx.draw((tw, a: any) => {
    // The pour's liquid rise is a CSS animation, which the screenshot pause holds at its first frame: finish the ones
    // that end (the looping bubbles can't be finished and stay as they are).
    for (const an of document.getAnimations()) { try { an.finish(); } catch { /* a looping animation */ } }
    const f = tw.rect(a.sel);
    const col = a.tone === "red" ? "#E5484D" : a.tone === "gold" ? "#E2C07A" : "#E2C07A";
    // brass collar on the neck: a band just under the rim
    tw.svg(`<rect x="${f.x + 6}" y="${f.y + 13}" width="${f.w - 12}" height="9" rx="3" fill="url(#br)" stroke="#6B4E1C" stroke-width="1.2"/>
      <defs><linearGradient id="br" x1="0" x2="1"><stop offset="0" stop-color="#A87F35"/><stop offset=".45" stop-color="#FFF1C2"/><stop offset="1" stop-color="#A87F35"/></linearGradient></defs>
      ${a.tone ? `<rect x="${f.x - 3}" y="${f.y - 3}" width="${f.w + 6}" height="${f.h + 6}" rx="18" fill="none" stroke="${col}" stroke-width="3" style="filter:drop-shadow(0 0 6px ${col})"/>` : ""}`);
    // the counter tag hanging above the flask
    const txt = a.left === 1 ? "1 pour" : "0 left";
    tw.add(`<div class="tw-badge" style="left:${f.cx}px;top:${f.y - 34}px;transform:translateX(-50%);font-size:13px;${a.left ? "" : "filter:saturate(.35) brightness(.8)"}">⚗ ${txt}</div>`);
    if (a.rule) tw.add(`<div class="tw-note good" style="left:${innerWidth / 2}px;top:${f.b + 14}px;transform:translateX(-50%);white-space:nowrap">The vial takes one pour all round</div>`);
    if (a.note) tw.add(`<div class="tw-note ${a.noteTone}" style="left:${innerWidth / 2}px;top:${f.b + 14}px;transform:translateX(-50%);white-space:nowrap">${a.note}</div>`);
  }, { sel: flask(0), ...a });

const frames: Frame[] = [
  {
    id: "twist",
    title: "The twist: the empty flask is a vial with a brass collar. It takes one pour for the whole round (pouring out stays free), so what goes in first is a choice you can’t take back.",
    hud: { secondsLeft: 90, score: { label: "Best", value: 181 } },
    overlay: (ctx) => vial(ctx, { left: 1, tone: "", rule: true }),
  },
  {
    id: "great",
    title: "Great move: red from flask 3 into the vial. Of the nine first pours the vial could take, only red keeps the board finishable, and par stays 24.",
    hud: { secondsLeft: 86, score: { label: "Best", value: 181 }, race: { me: 0.04, rivals: [0.04] } },
    play: (ctx) => pours(ctx, "2>0"),
    overlay: (ctx) => vial(ctx, { left: 0, tone: "gold", note: "Red in the vial · 23 pours to par", noteTone: "good" }),
  },
  {
    id: "average",
    title: "Average move: purple from flask 2 into the vial, today’s opening pour. Legal and tidy, but it spends the vial’s only pour, and with purple in it the board can no longer be sorted.",
    hud: { secondsLeft: 86, score: { label: "Best", value: 181 }, race: { me: 0.04, rivals: [0.04] } },
    play: (ctx) => pours(ctx, "1>0"),
    overlay: (ctx) => vial(ctx, { left: 0, tone: "red", note: "Vial spent on purple · no way to sort now", noteTone: "bad" }),
  },
  {
    id: "win",
    title: "Win: every potion corked in 24 pours, par, with the vial used once. The flasks light as today, and the board’s edge lights gold.",
    hud: { secondsLeft: 38, score: { label: "Score", value: 193 }, race: { me: 1, rivals: [0.75] } },
    play: async (ctx) => { await pours(ctx, LINE); await ctx.wait(1500); },
    overlay: (ctx) => vial(ctx, { left: 0, tone: "gold" }),
    finish: "win",
  },
  {
    id: "loss",
    title: "Loss: the average line. Purple went into the vial first; every later line ran out of room, and the clock ran out with the rack still mixed.",
    hud: { secondsLeft: 0, score: { label: "Score", value: 41 }, race: { me: 0.2, rivals: [1] } },
    play: (ctx) => pours(ctx, TODAY),
    overlay: (ctx) => vial(ctx, { left: 0, tone: "red" }),
    finish: "loss",
    toast: { text: "Time ran out · the vial’s pour went on purple", tone: "bad" },
  },
  {
    id: "reveal",
    title: "Answer reveal (#745 B): the sorted rack, with the vial ringed: red was its one pour.",
    play: async (ctx) => { await pours(ctx, LINE); await ctx.wait(1500); },
    overlay: (ctx) => vial(ctx, { left: 0, tone: "gold" }),
    reveal: {
      score: 193, tier: "Supercharged", detail: "Solved · 150 + speed 23 + par 20", clock: "52s",
      summary: ["Yours: solved", "24 pours (par 24)", "Vial: red"], legend: ["⚗ the vial’s one pour ringed gold", "Corked flasks light as today"],
    },
  },
];

const game: Game = { id: "tubes", name: "Polypotions", category: "logic", clock: 90, best: 181, twist: "the one-pour vial", frames };
export default game;
