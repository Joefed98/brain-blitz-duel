// Safe Cracker · choose your clues: the card holds five clue slips with their numbers under brass seals, and the player
// has three keys. Which three slips to open is the decision. Drawn on today's live vault (the intro example, code 6120).
//
// The slips: today's card with "② is less than ①" swapped for "① − ③ = 4" (both true of 6120). Checked with
// safeSolutions (src/lib/duel/safe.ts) over every set of opened slips (index order below):
//   0 ④ − ③ = -2 · 1 ④ is even · 2 The dials add up to 9 · 3 ① − ③ = 4 · 4 ① and ② differ by exactly 5
//   three slips: 023 → 1 code (the only set that locks it); 234 → 2; 024, 034 → 4; 123 → 6; 012, 124 → 12; 013 → 20;
//   134 → 30; 014 → 40. Any set with ④ is even leaves at least 6 codes for three tries.
//   all five → 1 code; no two slips lock it.
import type { Ctx, Frame, Game } from "../lib";

const CARD = "[data-sc-card]";
const VAULT = "[data-sc-vault]";
const ARENA = "[data-game-arena]";
const CODE = [6, 1, 2, 0];
/** The part of each slip's line that sits under the seal (the last occurrence in the row's text). */
const SEALED = ["-2", "even", "9", "4", "5"];

/** Turns the dials to `target` with real taps on today's arrows (reads each drum first). */
async function dial(ctx: Ctx, target: number[]) {
  const read = async (i: number) => Number(await ctx.page.locator(`[data-sc-dial="${i}"] .sc-digit`).last().innerText());
  for (const [i, want] of target.entries()) {
    // Re-read after every press (a press the stage misses is simply pressed again).
    for (let guard = 0; guard < 20; guard++) {
      const now = await read(i);
      if (now === want) break;
      const up = (want - now + 10) % 10;
      const b = await ctx.page.locator(`button[aria-label="${up <= 5 ? "Up" : "Down"}"]`).nth(i).boundingBox();
      if (!b) throw new Error("safe: no arrow");
      await ctx.page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      await ctx.page.mouse.down();
      await ctx.wait(40);
      await ctx.page.mouse.up();
      await ctx.wait(80);
    }
    if ((await read(i)) !== want) throw new Error(`safe: dial ${i + 1} stuck`);
  }
}

async function attempt(ctx: Ctx, code: number[]) {
  await dial(ctx, code);
  await ctx.page.getByRole("button", { name: /^Try/ }).first().click();
  await ctx.wait(1800);
}

interface Look {
  opened: number[];
  keys: number;
  /** Rings round slips: gold (good pick), red (poor pick), dashed (the next best). */
  rings?: { row: number; kind: "gold" | "red" | "next" }[];
  note?: { text: string; tone: "good" | "bad" };
  /** Hide today's try ticks on sealed slips (a try only checks opened slips). */
  allOpen?: boolean;
}

/** Today's card with the fifth slip swapped in, the seals, the key counter and the marks. */
/**
 * Today's card at today's size: in the harness the card's own step-down fit measures mid-transition (real time) and
 * settles at its 12 px floor, so the frame sets the size the live app shows (the biggest at which every line fits),
 * from each line's real content width, as an important inline size (React rewrites the card's size only when its own value changes), with the card's size transition off. Slip 3 is swapped in first.
 */
async function fitCard(ctx: Ctx) {
  // settle first (a try's finish re-renders the card; the card's width eases on real time after the resize), then
  // edit and measure with the clock still; measured twice, a real-time beat apart, so a late transition is caught
  await ctx.wait(300);
  for (let pass = 0; pass < 2; pass++) {
    await ctx.page.waitForTimeout(700);
    await ctx.page.evaluate(() => {
      const card = document.querySelector("[data-sc-card]") as HTMLElement;
      const row3 = card.querySelector('[data-sc-clue="3"] .sc-clue-text')!;
      row3.innerHTML = '<span class="sc-mark" aria-label="dial 1">1</span><span> − </span><span class="sc-mark" aria-label="dial 3">3</span><span> = 4</span>';
      // the card eases its size (a CSS transition on real time): set sizes at once so they can be measured
      for (const el of [card, ...card.querySelectorAll<HTMLElement>("*")]) el.style.setProperty("transition", "none", "important");
      // one line per clue, as today's card at its own size
      for (const p of card.querySelectorAll("[data-sc-clue]")) p.removeAttribute("data-wrap");
      const fits = () =>
        [...card.querySelectorAll<HTMLElement>("[data-sc-clue]")].every((p) => {
          const text = p.querySelector(".sc-clue-text") as HTMLElement;
          // the glyphs' extent: each text node's range (not clipped by the line's overflow, not the stretched span)
          let right = 0;
          const walk = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
          for (let n = walk.nextNode(); n; n = walk.nextNode()) {
            const range = document.createRange();
            range.selectNodeContents(n);
            right = Math.max(right, range.getBoundingClientRect().right);
          }
          return right <= text.getBoundingClientRect().right - 2;
        });
      for (let size = 24; size >= 12; size--) {
        card.style.setProperty("font-size", `${size}px`, "important");
        if (fits()) break;
      }
    });
  }
  await ctx.page.waitForTimeout(500);
}

const slips = async (ctx: Ctx, look: Look) => {
  await fitCard(ctx);
  await ctx.draw(
    (tw, a: any) => {
      const card = document.querySelector(a.card) as HTMLElement;
      const rows = [...card.querySelectorAll<HTMLElement>("[data-sc-clue]")];
      const cb = tw.rect(a.card);
      tw.css(`.seal{border-radius:8px;background:linear-gradient(165deg,#FBEDC4 0%,#E6C67E 34%,#C9A257 68%,#EED79C 100%);
        border:1.5px solid #7A5A22;box-shadow:0 2px 0 #00000055,inset 0 1px 0 #ffffffa0;display:flex;align-items:center;justify-content:center}
        .ring{border-radius:12px;border:3px solid #E2C07A;box-shadow:0 0 12px #E2C07A88}
        .ring.red{border-color:#E5484D;box-shadow:0 0 10px #E5484D77}.ring.next{border:2.5px dashed #B8913F;box-shadow:none}
        .keyb{display:flex;align-items:center;gap:6px;height:32px;padding:0 10px 0 8px;border-radius:16px;font-weight:900;font-size:15px;color:#2B1E06;
          background:linear-gradient(165deg,#FBEDC4 0%,#E6C67E 34%,#D2AC5E 68%,#EED79C 100%);border:1.5px solid #6B4E1C;box-shadow:0 2px 0 #00000070,inset 0 1px 0 #ffffff80;white-space:nowrap}
        .keyb.out{filter:grayscale(.85) brightness(.8)}`);
      const keySvg = (c: string) =>
        `<svg width="18" height="18" viewBox="0 0 24 24"><circle cx="7.5" cy="12" r="4.6" fill="none" stroke="${c}" stroke-width="2.6"/><path d="M12 12h10m-3 0v4m-3.5-4v3" stroke="${c}" stroke-width="2.6" stroke-linecap="round" fill="none"/></svg>`;
      const hole = `<svg width="12" height="16" viewBox="0 0 12 16"><circle cx="6" cy="5.2" r="3.4" fill="#4A3510"/><path d="M4.2 7.5h3.6L9 14H3z" fill="#4A3510"/></svg>`;
      // Each sealed value becomes a slot the seal's width (its text hidden), so the seal sits after whole words only;
      // then the card steps down, as today's own fit does, until every line holds its slot.
      rows.forEach((p, i) => {
        if (a.allOpen || a.opened.includes(i)) return;
        const tn = [...p.querySelectorAll(".sc-clue-text span, .sc-clue-text")].flatMap((el) => [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent!.includes(a.sealed[i])));
        const node = tn[tn.length - 1]! as Text;
        const at = node.textContent!.lastIndexOf(a.sealed[i]);
        const val = node.splitText(at);
        val.splitText(a.sealed[i].length);
        const slot = document.createElement("span");
        slot.className = "sealslot";
        slot.style.cssText = "display:inline-block;min-width:36px;color:transparent;text-align:center";
        val.replaceWith(slot);
        slot.append(val);
      });
      const fits = () =>
        rows.every((p) => {
          const text = p.querySelector(".sc-clue-text") as HTMLElement;
          let right = 0;
          const walk = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
          for (let n = walk.nextNode(); n; n = walk.nextNode()) {
            const range = document.createRange();
            range.selectNodeContents(n);
            right = Math.max(right, range.getBoundingClientRect().right);
          }
          for (const sl of text.querySelectorAll(".sealslot")) right = Math.max(right, sl.getBoundingClientRect().right);
          return right <= text.getBoundingClientRect().right - 2;
        });
      for (let size = parseFloat(getComputedStyle(card).fontSize); size >= 12 && !fits(); size -= 0.5) card.style.setProperty("font-size", `${size - 0.5}px`, "important");
      rows.forEach((p, i) => {
        const pr = p.getBoundingClientRect();
        const open = a.allOpen || a.opened.includes(i);
        if (!open) {
          // A try checks only opened slips: no tick or cross on a sealed one.
          const tick = p.querySelector<HTMLElement>(".sc-tick");
          if (tick) tick.style.visibility = "hidden";
          p.removeAttribute("data-broken");
          p.removeAttribute("data-held");
          // The seal over the hidden value only, in its slot after the whole words.
          const r = p.querySelector(".sealslot")!.getBoundingClientRect();
          const h = Math.max(26, r.height + 2);
          tw.add(`<div class="seal" style="left:${r.left}px;top:${r.top + r.height / 2 - h / 2}px;width:${r.width}px;height:${h}px">${hole}</div>`);
          // The whole slip is the tap target.
          tw.add(`<div data-hit style="left:${cb.x + 8}px;top:${pr.top + pr.height / 2 - 22}px;width:${cb.w - 16}px;height:44px"></div>`);
        } else if (!a.allOpen) {
          // An opened slip: the brass key in today's tick column.
          const t = (p.querySelector(".sc-tick") as HTMLElement).getBoundingClientRect();
          const tickShown = (p.querySelector(".sc-tick") as HTMLElement).textContent!.trim();
          if (!tickShown) tw.add(`<div style="left:${t.left + t.width / 2 - 10}px;top:${pr.top + pr.height / 2 - 9}px;width:20px;height:18px">${keySvg("#9A7428")}</div>`);
        }
      });
      for (const g of a.rings ?? []) {
        const pr = rows[g.row]!.getBoundingClientRect();
        const txt = (rows[g.row]!.querySelector(".sc-clue-text") as HTMLElement).getBoundingClientRect();
        tw.add(`<div class="ring ${g.kind === "gold" ? "" : g.kind}" style="left:${pr.left - 4}px;top:${pr.top + pr.height / 2 - 20}px;width:${Math.min(cb.r - pr.left - 4, txt.width + (txt.left - pr.left) + 22)}px;height:40px"></div>`);
      }
      // The key counter on the card's top edge, beside today's clip.
      tw.add(`<div class="keyb ${a.keys ? "" : "out"}" style="left:${cb.r - 104}px;top:${cb.y - 14}px">${keySvg("#2B1E06")}${a.keys} ${a.keys === 1 ? "key" : "keys"}</div>`);
      if (a.note) {
        const vb = tw.rect(a.vault);
        tw.add(`<div class="tw-note ${a.note.tone}" style="left:${cb.cx}px;top:${vb.y - 18}px;transform:translateX(-50%);width:${cb.w - 24}px">${a.note.text}</div>`);
      }
    },
    { card: CARD, vault: VAULT, sealed: SEALED, ...look },
  );
};

const frames: Frame[] = [
  {
    id: "twist",
    title: "The twist: every clue slip is sealed, and you hold three keys. Each line shows what it is about; a key breaks its seal. Which three to open is the puzzle.",
    hud: { secondsLeft: 72, score: { label: "Best", value: 186 } },
    overlay: (ctx) => slips(ctx, { opened: [], keys: 3 }),
  },
  {
    id: "great",
    title: "Great move: open the dials’ total first. It ties all four dials together; the two “minus ③” slips then pin ①, ③ and ④, and the total gives ②.",
    hud: { secondsLeft: 66, score: { label: "Best", value: 186 }, race: { me: 0.34, rivals: [0.2] } },
    overlay: (ctx) =>
      slips(ctx, {
        opened: [2],
        keys: 2,
        rings: [{ row: 2, kind: "gold" }, { row: 0, kind: "next" }, { row: 3, kind: "next" }],
        note: { text: "Total open: two keys left for ④ − ③ and ① − ③", tone: "good" },
      }),
  },
  {
    id: "average",
    title: "Average move: open “④ is even”. Legal and true, but it halves one dial and ties it to nothing: with this slip, the best pair of keys left still leaves six codes for three tries.",
    hud: { secondsLeft: 66, score: { label: "Best", value: 186 }, race: { me: 0.2, rivals: [0.34] } },
    overlay: (ctx) =>
      slips(ctx, {
        opened: [1],
        keys: 2,
        rings: [{ row: 1, kind: "red" }],
        note: { text: "④ is even: at best six codes stay open", tone: "bad" },
      }),
  },
  {
    id: "win",
    title: "Win: total, ④ − ③ and ① − ③ open, the other two slips never broken. 6 1 2 0 on the first try; the door swings as today, and the board’s edge lights gold.",
    hud: { secondsLeft: 41, score: { label: "Score", value: 197 }, race: { me: 1, rivals: [0.6] } },
    play: async (ctx) => {
      await attempt(ctx, CODE);
      await ctx.wait(2500);
    },
    overlay: (ctx) => slips(ctx, { opened: [0, 2, 3], keys: 0 }),
    finish: "win",
    edge: ARENA,
  },
  {
    id: "loss",
    title: "Loss: the average line. “④ is even”, the total and the 5 gap were opened, twelve codes fit them, and three tries could not find 6 1 2 0.",
    hud: { secondsLeft: 0, score: { label: "Score", value: 40 }, race: { me: 0.5, rivals: [1] } },
    play: async (ctx) => {
      for (const code of [[5, 0, 2, 2], [7, 2, 0, 0], [6, 1, 0, 2]]) await attempt(ctx, code);
      await ctx.wait(2500);
    },
    overlay: (ctx) => slips(ctx, { opened: [1, 2, 4], keys: 0, rings: [{ row: 1, kind: "red" }] }),
    finish: "loss",
    edge: ARENA,
    toast: { text: "Out of tries · twelve codes fitted your slips", tone: "bad" },
  },
  {
    id: "reveal",
    title: "Answer reveal (#745 B): every slip unsealed, with the three that lock the code ringed gold, so the player sees which keys mattered.",
    play: async (ctx) => {
      await attempt(ctx, CODE);
      await ctx.wait(2500);
    },
    overlay: (ctx) => slips(ctx, { opened: [0, 1, 2, 3, 4], keys: 0, allOpen: true, rings: [{ row: 0, kind: "gold" }, { row: 2, kind: "gold" }, { row: 3, kind: "gold" }] }),
    reveal: {
      score: 197, tier: "Supercharged", detail: "Solved · 150 + speed 27 + sharp picks 20", clock: "7s",
      summary: ["Yours: first try", "3 keys, 1 code", "2 slips sealed"], legend: ["Gold ring: the three slips that lock it", "Key: a slip you opened"],
    },
  },
];

const game: Game = { id: "safe", name: "Safe Cracker", category: "logic", clock: 75, best: 186, twist: "choose your clues (three keys, five sealed slips)", frames };
export default game;
