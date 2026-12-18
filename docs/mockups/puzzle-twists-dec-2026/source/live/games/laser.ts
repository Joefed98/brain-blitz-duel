// Lightbender · glass splitter: today's one splitter (laserRev 4, a T that sends the beam out both sides and only
// takes a beam on its marked axis) becomes a glass splitter. The beam goes straight on through it, and a copy turns off
// one side like a mirror; a tap turns which side gets the copy. Drawn on today's live board (the intro example, 10 × 10,
// six gems, three bombs, ten mirrors and one splitter in the tray).
//
// The pieces are placed with real taps. The twist's beam is not what today's engine fires, so no frame presses FIRE:
// the beams, lit gems, the gem count, the par and the shots left are drawn over the live board in today's colours
// (cyan beam with a white core, the violet splitter diamond, the "Gems n / 6" line).
//
// Worked out from the example with the twist rule (scratch search, every placement of the splitter with up to two
// extra mirrors on top of today's eight): exactly two layouts light all six, the splitter at 82 or 81 facing "\" with
// a mirror under it (92 or 91 "/") and one more at 93 "\". Both use all ten mirrors, so the board's par becomes 10.
// Today's answer (the T at 93) lights 1 gem facing "/" or 5 facing "\": its straight beam runs off the bottom edge.
import type { Ctx, Frame, Game } from "../lib";

const CELL = "[data-laser-live] > .grid > *";
type Kind = "/" | "\\" | "S-" | "S|";
type Piece = [number, Kind];

/** Today's stored answer (8 mirrors + the T splitter at 93). */
const TODAY: Piece[] = [[41, "/"], [40, "/"], [80, "\\"], [83, "\\"], [93, "S|"], [99, "/"], [59, "\\"], [55, "\\"], [35, "/"]];
/** The twist's answer: the glass splitter at 82 (placed live as today's splitter, drawn over), ten mirrors. */
const GLASS: Piece[] = [[41, "/"], [40, "/"], [80, "\\"], [82, "S-"], [92, "/"], [83, "\\"], [93, "\\"], [99, "/"], [59, "\\"], [55, "\\"], [35, "/"]];
const MAIN = [1, 11, 21, 31, 41, 40, 50, 60, 70, 80, 81, 82, 83, 93, 94, 95, 96, 97, 98, 99, 89, 79, 69, 59, 58, 57, 56, 55, 45, 35, 36, 37, 38, 39];
const COPY = [82, 92, 91, 90];
const TO_93 = [1, 11, 21, 31, 41, 40, 50, 60, 70, 80, 81, 82, 83, 93];
const RIGHT = [93, 94, 95, 96, 97, 98, 99, 89, 79, 69, 59, 58, 57, 56, 55, 45, 35, 36, 37, 38, 39];
const LEFT = [93, 92, 91, 90];
const GEMS_RIGHT = [57, 56, 36, 38, 39];

async function place(ctx: Ctx, cell: number, kind: Kind) {
  const split = kind.startsWith("S");
  await ctx.page.getByRole("button", { name: split ? "Select splitter" : "Select mirror" }).click();
  await ctx.wait(80);
  const box = await ctx.page.locator(CELL).nth(cell).boundingBox();
  if (!box) throw new Error("no cell " + cell);
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await ctx.page.mouse.click(x, y);
  await ctx.wait(140);
  if (kind === "\\" || kind === "S|") { await ctx.page.mouse.click(x, y); await ctx.wait(140); }
}
const placeAll = async (ctx: Ctx, pieces: Piece[]) => { for (const [c, k] of pieces) await place(ctx, c, k); };

interface Scene {
  /** Solid beams (as fired) and dashed ones (what the splitter will do). */
  beams?: number[][];
  dashed?: number[][];
  lit?: number[];
  /** The glass splitter: cell, facing, ring. */
  glass?: { cell: number; face: "/" | "\\"; ring?: "gold" | "red" | ""; arrows?: boolean };
  /** A beam that runs off the board: cell and heading. */
  off?: { cell: number; dir: "D" | "R" | "U" | "L" };
  gems?: number;
  par?: number;
  shots?: number;
  /** Solved or out of shots: FIRE greys out as today. */
  done?: boolean;
  chips?: { text: string; cell: number; tone?: string; dx?: number; dy?: number }[];
}

/** Draws the twist over the live board: beams, lit gems, the glass splitter, chips, and today's counters updated. */
const scene = (ctx: Ctx, s: Scene) =>
  ctx.draw(
    (tw, a: any) => {
      const C = (i: number) => tw.rect(a.CELL, i);
      const c0 = C(0);
      const u = c0.w;
      const pts = (path: number[]) => path.map((i) => { const b = C(i); return `${b.cx},${b.cy}`; }).join(" ");
      let svg = `<defs><radialGradient id="glow"><stop offset="0" stop-color="#E8FDFF" stop-opacity=".95"/><stop offset=".45" stop-color="#5FE6FF" stop-opacity=".55"/><stop offset="1" stop-color="#5FE6FF" stop-opacity="0"/></radialGradient></defs>`;
      for (const p of a.s.beams ?? []) svg += `<polyline points="${pts(p)}" fill="none" stroke="#5FE6FF" stroke-opacity=".45" stroke-width="${u * 0.2}" stroke-linejoin="round" stroke-linecap="round"/><polyline points="${pts(p)}" fill="none" stroke="#E8FDFF" stroke-width="${u * 0.07}" stroke-linejoin="round" stroke-linecap="round"/>`;
      for (const p of a.s.dashed ?? []) svg += `<polyline points="${pts(p)}" fill="none" stroke="#9FF3FF" stroke-width="${u * 0.07}" stroke-dasharray="${u * 0.16} ${u * 0.14}" stroke-linejoin="round" stroke-linecap="round"/>`;
      if (a.s.off) {
        const b = C(a.s.off.cell);
        const d: any = { D: [0, 1], U: [0, -1], L: [-1, 0], R: [1, 0] }[a.s.off.dir];
        const ex = b.cx + d[0] * u * 0.62, ey = b.cy + d[1] * u * 0.62;
        svg += `<line x1="${b.cx}" y1="${b.cy}" x2="${ex}" y2="${ey}" stroke="#5FE6FF" stroke-opacity=".45" stroke-width="${u * 0.2}" stroke-linecap="round"/><line x1="${b.cx}" y1="${b.cy}" x2="${ex}" y2="${ey}" stroke="#E8FDFF" stroke-width="${u * 0.07}"/>`;
        svg += `<g transform="translate(${ex} ${ey})"><circle r="${u * 0.22}" fill="#2A0D14" stroke="#E5484D" stroke-width="2.5"/><path d="M${-u * 0.09} ${-u * 0.09}L${u * 0.09} ${u * 0.09}M${u * 0.09} ${-u * 0.09}L${-u * 0.09} ${u * 0.09}" stroke="#FF7A85" stroke-width="3" stroke-linecap="round"/></g>`;
      }
      for (const g of a.s.lit ?? []) { const b = C(g); svg += `<circle cx="${b.cx}" cy="${b.cy}" r="${u * 0.5}" fill="url(#glow)"/>`; }
      const gl = a.s.glass;
      if (gl) {
        const b = C(gl.cell);
        const r = u * 0.5;
        const ring = gl.ring === "gold" ? "#E2C07A" : gl.ring === "red" ? "#E5484D" : "";
        if (ring) svg += `<rect x="${b.x - 3}" y="${b.y - 3}" width="${b.w + 6}" height="${b.h + 6}" rx="9" fill="none" stroke="${ring}" stroke-width="3"/>`;
        // today's violet diamond, now glass: a paler see-through body and a half-silvered line on its facing
        svg += `<g transform="translate(${b.cx} ${b.cy})"><path d="M0 ${-r}L${r} 0L0 ${r}L${-r} 0Z" fill="#8F4FE0" stroke="#E9DAFF" stroke-width="2"/>`;
        svg += `<path d="M0 ${-r * 0.72}L${r * 0.72} 0L0 ${r * 0.72}L${-r * 0.72} 0Z" fill="#D9C2FF" fill-opacity=".45"/>`;
        const k = r * 0.78;
        const line = gl.face === "\\" ? `M${-k * 0.7} ${-k * 0.7}L${k * 0.7} ${k * 0.7}` : `M${-k * 0.7} ${k * 0.7}L${k * 0.7} ${-k * 0.7}`;
        svg += `<path d="${line}" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round"/><path d="${line}" stroke="#C9D3E6" stroke-width="1.2" stroke-dasharray="2 2.5" stroke-linecap="round"/></g>`;
        if (gl.arrows) {
          // straight on (right) and the copy (down, for "\" with a beam heading right)
          const ax = b.cx + u * 0.95, ay = b.cy, bx = b.cx, by = b.cy + u * 0.95;
          svg += `<path d="M${b.cx + u * 0.5} ${ay}L${ax} ${ay}" stroke="#F7DFA0" stroke-width="3" stroke-linecap="round"/><path d="M${ax + 6} ${ay}L${ax - 3} ${ay - 6}L${ax - 3} ${ay + 6}Z" fill="#F7DFA0"/>`;
          svg += `<path d="M${bx} ${b.cy + u * 0.5}L${bx} ${by}" stroke="#F7DFA0" stroke-width="3" stroke-linecap="round"/><path d="M${bx} ${by + 6}L${bx - 6} ${by - 3}L${bx + 6} ${by - 3}Z" fill="#F7DFA0"/>`;
        }
      }
      tw.svg(svg);
      for (const ch of a.s.chips ?? []) {
        const b = C(ch.cell);
        tw.add(`<div class="tw-chip ${ch.tone ?? ""}" style="left:${b.x + (ch.dx ?? 0)}px;top:${b.y + (ch.dy ?? 0)}px">${ch.text}</div>`);
      }
      // today's counters, as the twist would show them
      const lit = document.querySelector(".pattern-lit") as HTMLElement | null;
      if (lit && a.s.gems !== undefined) { lit.textContent = `Gems ${a.s.gems} / 6`; if (a.s.gems === 6) lit.setAttribute("data-lit", "all"); else lit.removeAttribute("data-lit"); }
      if (a.s.par !== undefined) {
        // today's "Mirrors n | Par p" counter in the goal row: the twist's par, and no over-par warning at par
        const par = document.querySelector(".pattern-counter > span:nth-child(2) b");
        if (par) par.textContent = String(a.s.par);
        for (const el of document.querySelectorAll(".pattern-counter[data-tone], [data-figure-own][data-tone]")) el.removeAttribute("data-tone");
      }
      if (a.s.done) for (const el of document.querySelectorAll(".laser-fire")) (el as HTMLElement).style.opacity = ".4";
      const shots = document.querySelector("[data-laser-shots-left] span") as HTMLElement | null;
      if (shots && a.s.shots !== undefined) shots.textContent = String(a.s.shots);
    },
    { CELL, s },
  );

const frames: Frame[] = [
  {
    id: "twist",
    title: "The twist: the splitter is now glass. The beam goes straight on through it and a copy turns off one side, like a mirror. Tapping it turns which side gets the copy.",
    hud: { secondsLeft: 52, score: { label: "Best", value: 176 } },
    play: (ctx) => placeAll(ctx, [[41, "/"], [40, "/"], [80, "\\"], [82, "S-"]]),
    overlay: (ctx) =>
      scene(ctx, {
        dashed: [[1, 11, 21, 31, 41, 40, 50, 60, 70, 80, 81, 82]],
        glass: { cell: 82, face: "\\", arrows: true },
        par: 10,
        chips: [{ text: "Straight on + one copy · tap to turn", cell: 12, tone: "teal", dy: 2 }],
      }),
  },
  {
    id: "great",
    title: "Great move: the glass splitter on the bottom-left run, facing down. The copy drops to a mirror and runs left into the corner gem; the straight beam carries on to the other five.",
    hud: { secondsLeft: 38, score: { label: "Best", value: 176 }, race: { me: 0.55, rivals: [0.4] } },
    play: (ctx) => placeAll(ctx, GLASS),
    overlay: (ctx) =>
      scene(ctx, {
        dashed: [MAIN.slice(MAIN.indexOf(82)), COPY],
        glass: { cell: 82, face: "\\", ring: "gold" },
        par: 10,
        chips: [{ text: "Copy left · straight on right", cell: 12, tone: "gold", dy: 2 }],
      }),
  },
  {
    id: "average",
    title: "Average move: the splitter where today’s answer puts it, on the bottom row. Today it splits left and right; glass sends one copy, the straight beam runs off the board, and five gems stay dark.",
    hud: { secondsLeft: 38, score: { label: "Best", value: 176 }, race: { me: 0.3, rivals: [0.4] } },
    play: (ctx) => placeAll(ctx, TODAY),
    overlay: (ctx) =>
      scene(ctx, {
        beams: [TO_93, LEFT],
        lit: [90],
        off: { cell: 93, dir: "D" },
        glass: { cell: 93, face: "/", ring: "red" },
        gems: 1,
        par: 10,
        shots: 2,
        chips: [{ text: "Straight beam lost off the edge", cell: 12, tone: "red", dy: 2 }],
      }),
  },
  {
    id: "win",
    title: "Win: one shot lights all six through the glass splitter, with no bomb touched. The gems light as today, and the board’s edge lights gold.",
    hud: { secondsLeft: 27, score: { label: "Score", value: 189 }, race: { me: 1, rivals: [0.6] } },
    play: (ctx) => placeAll(ctx, GLASS),
    overlay: (ctx) => scene(ctx, { beams: [MAIN, COPY], lit: [90, 57, 56, 36, 38, 39], glass: { cell: 82, face: "\\" }, gems: 6, par: 10, shots: 2, done: true }),
    finish: "win",
  },
  {
    id: "loss",
    title: "Loss: the average line. The splitter stayed on the bottom row and was turned each shot; the best shot lit five, and the shots ran out.",
    hud: { secondsLeft: 9, score: { label: "Score", value: 106 }, race: { me: 0.83, rivals: [1] } },
    play: (ctx) => placeAll(ctx, TODAY),
    overlay: (ctx) =>
      scene(ctx, { beams: [TO_93, RIGHT], lit: GEMS_RIGHT, off: { cell: 93, dir: "D" }, glass: { cell: 93, face: "\\", ring: "red" }, gems: 5, par: 10, shots: 0, done: true,
        chips: [{ text: "Out of shots · the best shot lit 5 of 6", cell: 11, tone: "red", dy: 4 }] }),
    finish: "loss",
  },
  {
    id: "reveal",
    title: "Answer reveal (#745 B): the solution, with the glass splitter ringed and both of its beams drawn.",
    play: (ctx) => placeAll(ctx, GLASS),
    overlay: (ctx) => scene(ctx, { beams: [MAIN, COPY], lit: [90, 57, 56, 36, 38, 39], glass: { cell: 82, face: "\\", ring: "gold" }, gems: 6, par: 10, shots: 2, done: true }),
    reveal: {
      score: 189, tier: "Par", detail: "Solved · 150 + speed 19 + par mirrors 20", clock: "7s",
      summary: ["Yours: solved", "Mirrors 10 of par 10", "Lit on shot 1 of 3"], legend: ["Glass splitter ringed gold", "Straight on + one copy"],
    },
  },
];

const game: Game = { id: "laser", name: "Lightbender", category: "pattern", clock: 60, best: 176, twist: "glass splitter (straight on + one copy, tap to turn)", frames };
export default game;
