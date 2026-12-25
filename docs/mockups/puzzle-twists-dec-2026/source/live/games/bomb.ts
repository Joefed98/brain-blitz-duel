// Bomb Defusal · changing panel states: cutting a marked wire changes a part of the panel (here wire 4 pushes the
// switch from the middle to the right), the change is printed on the wire in advance, and a state card reads the
// panel ("press A only while the switch is in the middle"). Drawn on today's live case (the intro example: 7 wires,
// 6 steps, Normal) with real key presses (1 to 7 cut, A / B press, as on desktop).
//
// The example's card has six order clues with one answer: cut 6, press A, cut 4, cut 7, cut 2, cut 1. The twist
// replaces "Step 2: press A" with the state card. Worked out by hand from the other five clues: without the step-2 clue
// three orders pass (6 A 4 7 2 1, 4 6 A 7 2 1, 4 7 6 A 2 1); the state card rules out the two that cut wire 4 before
// pressing A, so the answer is today's answer again, now reached through the panel's state.
import { caseGeometry } from "../../../../../../src/puzzles/bombCase";
import type { Ctx, Frame, Game } from "../lib";

const CASE = "canvas.bomb-case";
const CARD = ".bomb-icon-card";

async function keys(ctx: Ctx, seq: string) {
  for (const k of seq) {
    await ctx.page.keyboard.press(k);
    await ctx.wait(260);
  }
}

/** The case's parts in page pixels (today's canvas geometry, offset by the canvas box). */
async function geo(ctx: Ctx) {
  const b = await ctx.page.locator(CASE).first().boundingBox();
  if (!b) throw new Error("no bomb case");
  const g = caseGeometry(b.width, b.height, 7);
  return {
    sw: { x: b.x + g.sw.x, y: b.y + g.sw.y },
    a: { x: b.x + g.keys.A.x, y: b.y + g.keys.A.y, r: g.kz * 1.2 },
    wire4: { x: b.x + g.tr, y: b.y + g.wireY(3) },
    layout: g.layout,
  };
}

interface Scene {
  /** Where the switch knob sits now. */
  sw: "MID" | "RIGHT";
  /** The state card's ring and the A key's state. */
  card?: "gold" | "red" | "";
  aLocked?: boolean;
  /** The card's action is made: faded with today's green tick, as the live cards do. */
  done?: boolean;
  /** The tag on wire 4: shown in advance, ticked once used. */
  tag?: "ahead" | "used" | "bad";
  note?: { text: string; tone: "gold" | "red" | "teal" };
}

const scene = async (ctx: Ctx, s: Scene) => {
  const g = await geo(ctx);
  await ctx.draw(
    (tw, a: any) => {
      const s = a.s, g = a.g;
      // 1. the state card, over the "2nd A" card in today's card style
      const c = tw.rect(a.CARD, 0);
      const live = document.querySelectorAll(a.CARD)[0] as HTMLElement;
      const cs = getComputedStyle(live);
      const ring = s.card === "gold" ? "#E2C07A" : s.card === "red" ? "#E5484D" : "transparent";
      const sw = (pos: string, w = 38) =>
        `<span style="position:relative;display:inline-block;width:${w}px;height:14px;border-radius:7px;background:#14161C;border:1.5px solid #5A6072;box-shadow:inset 0 1px 2px #000">` +
        `<i style="position:absolute;top:-4px;left:${pos === "MID" ? w / 2 - 6 - 1.5 : w - 12 - 3}px;width:12px;height:19px;border-radius:4px;background:linear-gradient(#FFFFFF,#C9CED8);border:1px solid #6B7080"></i></span>`;
      const key = (lock: boolean) =>
        `<span style="position:relative;display:inline-flex;align-items:center;justify-content:center;width:27px;height:27px;border-radius:6px;font-weight:900;font-size:16px;color:#FFF;background:linear-gradient(#F0565C,#C0262C);box-shadow:0 2px 0 #7A1418,inset 0 1px 0 #ffffff60">A${lock ? '<b style="position:absolute;right:-7px;top:-7px;width:16px;height:16px;border-radius:8px;background:#2A0D14;border:1.5px solid #E5484D;color:#FF7A85;font-size:10px;line-height:13px;text-align:center">✕</b>' : ""}</span>`;
      tw.add(
        `<div style="left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px;border-radius:${cs.borderRadius};background:${cs.backgroundImage !== "none" ? cs.backgroundImage + "," : ""}${cs.backgroundColor};box-shadow:${cs.boxShadow};outline:${s.card ? "2.5px solid " + ring : "0"};outline-offset:1px;display:flex;align-items:center;justify-content:center;gap:6px">` +
          `${s.done ? '<b style="position:absolute;right:4px;top:3px;width:16px;height:16px;border-radius:8px;z-index:1;background:#2FA36B;color:#fff;font-size:12px;line-height:16px;text-align:center;opacity:1">✓</b>' : ""}<span style="display:flex;align-items:center;gap:4px;opacity:${s.done ? 0.55 : 1}">${key(false)}<span style="display:inline-flex;align-items:center;height:20px;padding:0 5px;border-radius:10px;background:#E2C07A;color:#2B1E06;font-weight:800;font-size:11px">while</span>${sw("MID", 28)}</span></div>`,
      );
      // 2. the change printed on wire 4 in advance: scissors, then the switch pushed right
      const tagTone = s.tag === "bad" ? "red" : s.tag === "used" ? "" : "gold";
      tw.add(
        `<div class="tw-chip ${tagTone}" style="left:${g.wire4.x - 116}px;top:${g.wire4.y - 34}px;height:26px;gap:6px;padding:0 8px">✂ 4 <span style="color:#E2C07A">→</span> ${sw("RIGHT", 30)}</div>`,
      );
      // 3. the switch itself, where it is now (drawn over today's switch in the same materials)
      tw.add(`<div style="left:${g.sw.x - 26}px;top:${g.sw.y - 15}px;width:52px;height:28px;border-radius:8px;background:#23262E;display:flex;align-items:center;justify-content:center">${sw(s.sw, 40)}</div>`);
      if (s.sw === "RIGHT") tw.add(`<div style="left:${g.sw.x - 28}px;top:${g.sw.y - 17}px;width:56px;height:32px;border-radius:10px;border:2px solid ${s.aLocked ? "#E5484D" : "#E2C07A"}"></div>`);
      // 4. A is refused while the switch is off the middle
      if (s.aLocked) {
        tw.add(`<div style="left:${g.a.x - g.a.r}px;top:${g.a.y - g.a.r}px;width:${g.a.r * 2}px;height:${g.a.r * 2}px;border-radius:14px;background:#0B102099;border:2.5px solid #E5484D;display:flex;align-items:center;justify-content:center;font-size:22px;color:#FF7A85;font-weight:900">✕</div>`);
      }
      if (s.note) {
        const box = tw.rect(a.CASE);
        tw.add(`<div class="tw-note ${s.note.tone === "red" ? "bad" : "good"}" style="left:${box.x + 8}px;top:${box.y - 4}px;max-width:${box.w - 16}px;transform:translateY(-100%)">${s.note.text}</div>`);
      }
    },
    { s, g, CARD, CASE },
  );
};

const frames: Frame[] = [
  {
    id: "twist",
    title: "The twist: a wire can change the panel. Wire 4’s tag says cutting it pushes the switch to the right, and the new card says A presses only while the switch is in the middle.",
    hud: { secondsLeft: 84, score: { label: "Best", value: 181 } },
    overlay: (ctx) => scene(ctx, { sw: "MID", tag: "ahead" }),
  },
  {
    id: "great",
    title: "Great move: cut wire 6 and press A straight away, while the switch is still in the middle. Now wire 4 can go and push the switch over.",
    hud: { secondsLeft: 71, score: { label: "Best", value: 181 }, race: { me: 0.33, rivals: [0.17] } },
    play: (ctx) => keys(ctx, "6a"),
    overlay: (ctx) => scene(ctx, { sw: "MID", card: "gold", tag: "ahead", done: true }),
  },
  {
    id: "average",
    title: "Average move: cut wire 4 first. Every order card allows it, but the switch goes to the right and stays there, so A can never be pressed.",
    hud: { secondsLeft: 71, score: { label: "Best", value: 181 }, race: { me: 0.17, rivals: [0.17] } },
    play: (ctx) => keys(ctx, "4"),
    overlay: (ctx) => scene(ctx, { sw: "RIGHT", card: "red", tag: "bad", aLocked: true }),
  },
  {
    id: "win",
    title: "Win: 6, A, 4, 7, 2, 1, with A pressed before wire 4 moved the switch. The case defuses as today, and the board’s edge lights gold.",
    hud: { secondsLeft: 52, score: { label: "Score", value: 190 }, race: { me: 1, rivals: [0.67] } },
    play: async (ctx) => { await keys(ctx, "6a4721"); await ctx.page.keyboard.press("Enter"); await ctx.wait(1500); },
    overlay: (ctx) => scene(ctx, { sw: "RIGHT", tag: "used", done: true }),
    finish: "win",
  },
  {
    id: "loss",
    title: "Loss: the average line. Wire 4 went first, then 6, then A with the switch on the right; the press is wrong at step 3 and the bomb goes off at DEFUSE.",
    hud: { secondsLeft: 46, score: { label: "Score", value: 40 }, race: { me: 0.33, rivals: [1] } },
    play: (ctx) => keys(ctx, "46a"),
    overlay: (ctx) => scene(ctx, { sw: "RIGHT", card: "red", tag: "bad", aLocked: true }),
    finish: "loss",
    toast: { text: "Boom · A pressed with the switch on the right", tone: "bad" },
  },
  {
    id: "reveal",
    title: "Answer reveal (#745 B): the defused case, with the state card and wire 4’s tag ringed so the player sees why A came first.",
    play: (ctx) => keys(ctx, "6a4721"),
    overlay: (ctx) => scene(ctx, { sw: "RIGHT", card: "gold", tag: "ahead", done: true }),
    reveal: {
      score: 190, tier: "Clean", detail: "Solved · 150 + speed 20 + no reset 20", clock: "7s",
      summary: ["Yours: defused", "Switch read right", "No reset"], legend: ["State card ringed gold", "✂ 4 pushes the switch right"],
    },
  },
];

const game: Game = { id: "bomb", name: "Bomb Defusal", category: "attention", clock: 90, best: 181, twist: "changing panel states (wire 4 pushes the switch)", frames };
export default game;
