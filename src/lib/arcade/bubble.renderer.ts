import { drawReefAim, drawReefPlay, reefFill } from "./bubbleReef.renderer";
import { banked, progress, strategyStats } from "./strategyFrame.renderer";
/**
 * Bubble Pop art: an underwater reef in the High Seas world. Render only.
 * Uses the sim's own stretched world transform (scaleX/scaleY) and draws every
 * bubble at the sim's radius on its sim cell; rock, kelp and coral sit only in
 * the side wall margins and above the sim ceiling line. 3 Nov 2026 polish (display
 * only): the HUD on the rock is the shared pills ("Popped n", "Treasure n/6", "Combo ×n").
 */
import { drawFinishPlaque, finishPlaqueAge } from "./finishPlaque.renderer";
import type { CanvasSize } from "./engine";
import { strategyArtVersion, strategyImage, type StrategyArtName } from "./strategyArt";
import { artReady, drawArtSprite } from "./sprites.renderer";
import { arcadeFx } from "./arcadeFx.renderer";
import { bubbleFxFor } from "./arcadeFxGames.renderer";
import { successHud, successFrame } from './success.renderer';
import { hudInWorld } from "./hudPlacement";
import { drawHudPill, HUD_PILL_GAP } from "./hudPill.renderer";
import {
  bubbleGame, BUB_LAGOON_H,
  bubStdCleared,
  bubCellX,
  bubV16Forecast,
  bubCellY,
  bubColour,
  bubIsSpecial,
  bubNextColour,
  bubRowCols,
  BUB_BOMB,
  BUB_CHEST,
  BUB_COLS,
  BUB_JOKER,
  BUB_LINE,
  BUB_PALETTE,
  BUB_R,
  BUB_ROW_H,
  BUB_SHOOTER_X,
  BUB_TOP,
  BUB_WALL,
  BUB_WORLD_W,
  bubShooterY,
  bubWorldH,
  bubDangerLine,
  bubRowsOf,
  BUB_V8_CHESTS,
  BUB_SIXTH,
  BUB_SHORT_TRAIL_PX,
  type BubState,
  bubBombRadius,
  bubMineNearest,
} from "./bubble";
import { reducedMotion } from "./art.renderer";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { bubbleNearLine, fxAmount, fxMemory, strategyFx } from "./strategyFx";

/** The shot trail's memory per canvas (display only; the Strategy overhaul, stage 2). */
const shotTrails = new WeakMap<object, { shots: number; tick: number; pts: { x: number; y: number }[] }>();
import {
  seaClock,
  seaCoral,
  seaDeviceScale,
  seaKelp,
  seaNow,
  seaLayer,
  seaSprite,
  seaWater,
  SEA_BRASS,
  SEA_BRASS_DARK,
  SEA_GOLD,
  SEA_TEXT,
} from "./seas.renderer";

export type BubCreature = "crab" | "starfish" | "fish" | "jellyfish" | "shell" | "seahorse";
/** Colour value 1…5 → creature, one-to-one. */
export const BUB_CREATURES: readonly BubCreature[] = ["crab", "starfish", "fish", "jellyfish", "shell"];
export function bubCreature(value: number): BubCreature {
  // The sixth colour (Expert only): a seahorse, a shape no other creature shares (drawn in code, as all five are).
  if (value === BUB_SIXTH) return "seahorse";
  return BUB_CREATURES[(value - 1) % BUB_CREATURES.length] ?? "fish";
}

/** True once all five creature sprites are ready; art is all five or none. */
function creatureArtReady(): boolean {
  return BUB_CREATURES.every((k) => artReady("underwater", k));
}

/** Draws a creature centred at (cx, cy), fitting radius r. */
export function drawCreature(c: CanvasRenderingContext2D, kind: BubCreature, cx: number, cy: number, r: number): void {
  // Art pilot (Underwater): creature sprites inside the bubble (the bubble circle stays the drawn bound),
  // only once all five are ready so art and drawn symbols never mix.
  if (kind !== "seahorse" && creatureArtReady() && drawArtSprite(c, "underwater", kind, cx - r * 0.62, cy - r * 0.62, r * 1.24, r * 1.24)) return;
  c.save();
  c.fillStyle = "rgba(8,20,36,0.82)";
  c.strokeStyle = "rgba(8,20,36,0.82)";
  c.lineWidth = Math.max(1, r * 0.13);
  c.lineCap = "round";
  switch (kind) {
    case "fish":
      c.beginPath();
      c.ellipse(cx - r * 0.12, cy, r * 0.55, r * 0.34, 0, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.moveTo(cx + r * 0.35, cy);
      c.lineTo(cx + r * 0.78, cy - r * 0.34);
      c.lineTo(cx + r * 0.78, cy + r * 0.34);
      c.closePath();
      c.fill();
      c.fillStyle = "rgba(255,255,255,0.9)";
      c.beginPath();
      c.arc(cx - r * 0.38, cy - r * 0.07, r * 0.09, 0, Math.PI * 2);
      c.fill();
      break;
    case "starfish":
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const d = i % 2 === 0 ? r * 0.72 : r * 0.3;
        c.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
      }
      c.closePath();
      c.fill();
      break;
    case "shell":
      c.beginPath();
      c.moveTo(cx, cy + r * 0.6);
      c.arc(cx, cy + r * 0.05, r * 0.62, Math.PI * 1.05, Math.PI * 1.95);
      c.closePath();
      c.fill();
      c.strokeStyle = "rgba(255,255,255,0.55)";
      c.lineWidth = Math.max(0.8, r * 0.07);
      c.beginPath();
      for (const dx of [-0.36, -0.12, 0.12, 0.36]) {
        c.moveTo(cx, cy + r * 0.55);
        c.lineTo(cx + dx * r * 1.4, cy - r * 0.38);
      }
      c.stroke();
      break;
    case "crab":
      c.beginPath();
      c.ellipse(cx, cy + r * 0.1, r * 0.42, r * 0.28, 0, 0, Math.PI * 2);
      c.fill();
      for (const side of [-1, 1]) {
        c.beginPath();
        c.arc(cx + side * r * 0.55, cy - r * 0.32, r * 0.17, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.moveTo(cx + side * r * 0.3, cy);
        c.lineTo(cx + side * r * 0.52, cy - r * 0.22);
        for (const k of [0, 1, 2]) {
          c.moveTo(cx + side * r * 0.3, cy + r * (0.12 + k * 0.1));
          c.lineTo(cx + side * r * 0.66, cy + r * (0.26 + k * 0.14));
        }
        c.stroke();
      }
      break;
    case "jellyfish":
      c.beginPath();
      c.arc(cx, cy - r * 0.05, r * 0.5, Math.PI, 0);
      c.closePath();
      c.fill();
      c.beginPath();
      for (const dx of [-0.32, -0.1, 0.12, 0.34]) {
        c.moveTo(cx + dx * r, cy);
        c.quadraticCurveTo(cx + (dx - 0.12) * r, cy + r * 0.32, cx + dx * r, cy + r * 0.62);
      }
      c.stroke();
      break;
    case "seahorse":
      // Expert's sixth colour: head and snout up top, a curved body and a curled tail (an S no other creature has).
      c.beginPath();
      c.ellipse(cx + r * 0.05, cy - r * 0.42, r * 0.22, r * 0.18, 0, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.moveTo(cx + r * 0.2, cy - r * 0.48);
      c.lineTo(cx + r * 0.58, cy - r * 0.4);
      c.lineTo(cx + r * 0.22, cy - r * 0.32);
      c.closePath();
      c.fill();
      c.lineWidth = Math.max(1.2, r * 0.26);
      c.beginPath();
      c.moveTo(cx, cy - r * 0.28);
      c.quadraticCurveTo(cx - r * 0.34, cy + r * 0.05, cx, cy + r * 0.3);
      c.quadraticCurveTo(cx + r * 0.3, cy + r * 0.56, cx + r * 0.02, cy + r * 0.66);
      c.stroke();
      c.lineWidth = Math.max(1, r * 0.14);
      c.beginPath();
      c.arc(cx - r * 0.12, cy + r * 0.6, r * 0.13, 0, Math.PI * 1.6);
      c.stroke();
      c.fillStyle = "rgba(255,255,255,0.9)";
      c.beginPath();
      c.arc(cx + r * 0.08, cy - r * 0.46, r * 0.07, 0, Math.PI * 2);
      c.fill();
      break;
  }
  c.restore();
}

/**
 * bubbleRev 2 specials, each with its own look and none of the creature
 * symbols, all drawn inside the bubble circle (the collision bound):
 *  - Joker (Tuning B): a night-black bubble with a thin five-colour rainbow
 *    rim, a gold three-point crown with three jewels and white glints.
 *  - Mine: a black naval sea mine with round-tipped horns and a red light, on an
 *    amber warning bubble.
 *  - Torpedo: a silver torpedo side-on (red-banded nose, cross fins, propeller)
 *    with arrowheads at both ends of the bubble: it clears the whole row.
 *    bubbleRev 4 (`directional`): one arrowhead, at the nose only, and the
 *    sprite is turned to the way it travels (it destroys what it runs into).
 */
function paintSpecial(value: number, directional: boolean) {
  return (c: CanvasRenderingContext2D, size: number) => {
    const r = size / 2;
    c.save();
    c.beginPath();
    c.arc(r, r, r - 0.5, 0, Math.PI * 2);
    c.clip();
    if (value === BUB_JOKER) {
      // Tuning B redesign: a night-black bubble (every creature bubble is a
      // bright colour, the mine amber, the torpedo sea blue) with a thin
      // rainbow rim, a gold crown with three jewels and white glints: reads as
      // "wild" at a glance and shares no shape with a creature.
      const night = c.createRadialGradient(r * 0.75, r * 0.68, r * 0.05, r, r, r);
      night.addColorStop(0, "#3A2A6E");
      night.addColorStop(1, "#0E0820");
      c.fillStyle = night;
      c.fillRect(0, 0, size, size);
      // Rainbow rim: the five creature colours in an even ring round the edge.
      const rim = Math.max(1.5, r * 0.2);
      c.lineWidth = rim;
      BUB_PALETTE.forEach((colour, i) => {
        const a0 = -Math.PI / 2 + (i * 2 * Math.PI) / BUB_PALETTE.length;
        c.strokeStyle = colour;
        c.beginPath();
        c.arc(r, r, r - rim / 2, a0 - 0.03, a0 + (2 * Math.PI) / BUB_PALETTE.length + 0.03);
        c.stroke();
      });
      // Gold crown: band and three points, each tipped with a ball.
      const base = r + r * 0.28;
      const band = r * 0.2;
      const left = r - r * 0.46;
      const right = r + r * 0.46;
      const tip = r - r * 0.36;
      const crown = c.createLinearGradient(0, tip, 0, base);
      crown.addColorStop(0, "#FFF1A8");
      crown.addColorStop(1, "#E3A81B");
      c.fillStyle = crown;
      c.beginPath();
      c.moveTo(left, base);
      c.lineTo(left, base - band);
      c.lineTo(left - r * 0.04, tip + r * 0.06);
      c.lineTo(r - r * 0.2, base - band - r * 0.12);
      c.lineTo(r, tip);
      c.lineTo(r + r * 0.2, base - band - r * 0.12);
      c.lineTo(right + r * 0.04, tip + r * 0.06);
      c.lineTo(right, base - band);
      c.lineTo(right, base);
      c.closePath();
      c.fill();
      c.strokeStyle = "#7A4A00";
      c.lineWidth = Math.max(0.8, r * 0.06);
      c.lineJoin = "round";
      c.stroke();
      c.fillStyle = "#FFE066";
      for (const [x, y] of [[left - r * 0.04, tip + r * 0.06], [r, tip], [right + r * 0.04, tip + r * 0.06]] as const) {
        c.beginPath();
        c.arc(x, y, r * 0.08, 0, Math.PI * 2);
        c.fill();
      }
      // Three jewels on the band: pink, cyan, lime.
      ["#FF4FA3", "#3FE0F0", "#9BF24B"].forEach((jewel, i) => {
        c.fillStyle = jewel;
        c.beginPath();
        c.arc(r + (i - 1) * r * 0.27, base - band / 2, r * 0.075, 0, Math.PI * 2);
        c.fill();
      });
      // White four-point glints.
      const glint = (cx: number, cy: number, outer: number) => {
        c.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = -Math.PI / 2 + (i * Math.PI) / 4;
          const d = i % 2 === 0 ? outer : outer * 0.25;
          c.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
        }
        c.closePath();
        c.fill();
      };
      c.fillStyle = "#FFFFFF";
      glint(r + r * 0.42, r - r * 0.5, r * 0.16);
      glint(r - r * 0.5, r + r * 0.48, r * 0.11);
    } else if (value === BUB_BOMB) {
      const warn = c.createRadialGradient(r * 0.75, r * 0.7, r * 0.1, r, r, r);
      warn.addColorStop(0, "#FFC46B");
      warn.addColorStop(1, "#E0662A");
      c.fillStyle = warn;
      c.fillRect(0, 0, size, size);
      // Horns with round tips, then the black body over their roots.
      c.strokeStyle = "#141519";
      c.fillStyle = "#141519";
      c.lineWidth = Math.max(1.5, r * 0.15);
      c.lineCap = "round";
      for (let i = 0; i < 8; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 4;
        c.beginPath();
        c.moveTo(r + Math.cos(a) * r * 0.4, r + Math.sin(a) * r * 0.4);
        c.lineTo(r + Math.cos(a) * r * 0.72, r + Math.sin(a) * r * 0.72);
        c.stroke();
        c.beginPath();
        c.arc(r + Math.cos(a) * r * 0.76, r + Math.sin(a) * r * 0.76, r * 0.11, 0, Math.PI * 2);
        c.fill();
      }
      const body = c.createRadialGradient(r * 0.8, r * 0.78, r * 0.05, r, r, r * 0.55);
      body.addColorStop(0, "#4A4E58");
      body.addColorStop(1, "#141519");
      c.fillStyle = body;
      c.beginPath();
      c.arc(r, r, r * 0.52, 0, Math.PI * 2);
      c.fill();
      // Red light with a glint.
      c.fillStyle = "#FF2E2E";
      c.beginPath();
      c.arc(r, r, r * 0.17, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "rgba(255,255,255,0.85)";
      c.beginPath();
      c.arc(r - r * 0.06, r - r * 0.06, r * 0.06, 0, Math.PI * 2);
      c.fill();
    } else {
      const sea = c.createRadialGradient(r * 0.75, r * 0.7, r * 0.1, r, r, r);
      sea.addColorStop(0, "#2E7FA8");
      sea.addColorStop(1, "#0D3550");
      c.fillStyle = sea;
      c.fillRect(0, 0, size, size);
      // Arrowheads at both edges: it clears left and right (rev 4: the nose only, it runs where it points).
      c.fillStyle = "#FFE14D";
      for (const side of directional ? [-1] : [-1, 1]) {
        c.beginPath();
        c.moveTo(r + side * r * 0.86, r);
        c.lineTo(r + side * r * 0.64, r - r * 0.26);
        c.lineTo(r + side * r * 0.64, r + r * 0.26);
        c.closePath();
        c.fill();
      }
      // Torpedo, nose left: tail fins, body, nose band, propeller.
      const top = r - r * 0.17, h = r * 0.34;
      const left = r - r * 0.56, right = r + r * 0.34;
      c.fillStyle = "#8E98A6";
      c.beginPath();
      c.moveTo(right - r * 0.06, top + h * 0.15);
      c.lineTo(right + r * 0.16, top - r * 0.14);
      c.lineTo(right + r * 0.16, top + h + r * 0.14);
      c.lineTo(right - r * 0.06, top + h * 0.85);
      c.closePath();
      c.fill();
      const metal = c.createLinearGradient(0, top, 0, top + h);
      metal.addColorStop(0, "#F2F5F8");
      metal.addColorStop(0.55, "#B8C1CC");
      metal.addColorStop(1, "#6E7884");
      c.fillStyle = metal;
      c.beginPath();
      c.moveTo(left + h / 2, top);
      c.lineTo(right, top);
      c.lineTo(right, top + h);
      c.lineTo(left + h / 2, top + h);
      c.arc(left + h / 2, r, h / 2, Math.PI / 2, Math.PI * 1.5);
      c.closePath();
      c.fill();
      c.fillStyle = "#E23B3B";
      c.fillRect(left + h * 0.62, top, r * 0.1, h);
      c.fillStyle = "#3C434D";
      c.fillRect(right, r - r * 0.06, r * 0.12, r * 0.12);
      c.fillRect(right + r * 0.1, r - r * 0.16, r * 0.05, r * 0.32);
    }
    c.restore();
    c.strokeStyle = "rgba(255,255,255,0.9)";
    c.lineWidth = Math.max(1, r * 0.1);
    c.beginPath();
    c.arc(r, r, r - c.lineWidth / 2 - 0.5, 0, Math.PI * 2);
    c.stroke();
    // Rim highlight, as on the colour bubbles.
    c.strokeStyle = "rgba(255,255,255,0.7)";
    c.lineWidth = Math.max(1, r * 0.1);
    c.lineCap = "round";
    c.beginPath();
    c.arc(r, r, r * 0.8, Math.PI * 1.12, Math.PI * 1.42);
    c.stroke();
    bubbleGloss(c, r);
  };
}

/**
 * Polish A3: the glass finish every bubble shares, inside its circle (the collision bound): a fine dark
 * outer rim, a soft specular sheen high on the lit side and a thin bright line just inside the rim.
 */
function bubbleGloss(c: CanvasRenderingContext2D, r: number): void {
  // The Strategy overhaul (15 Nov 2026, display only): candy glass with depth: a shade low on the far side and the
  // light that passes through the glass glowing softly near the bottom (no glare), under the shared sheen.
  c.save();
  const depth = c.createRadialGradient(r * 0.75, r * 0.7, r * 0.2, r, r, r);
  depth.addColorStop(0, "rgba(0,0,0,0)");
  depth.addColorStop(0.75, "rgba(0,0,0,0)");
  depth.addColorStop(1, "rgba(2,10,30,0.32)");
  c.fillStyle = depth;
  c.beginPath();
  c.arc(r, r, r - 0.5, 0, Math.PI * 2);
  c.fill();
  // (C2.3, 20 Nov 2026: the white "light through the glass" is gone.)
  c.restore();
  c.save();
  const fine = Math.max(0.8, r * 0.06);
  c.strokeStyle = "rgba(3,12,28,0.7)";
  c.lineWidth = fine;
  c.beginPath();
  c.arc(r, r, r - 0.5 - fine / 2, 0, Math.PI * 2);
  c.stroke();
  c.translate(r * 0.66, r * 0.46);
  c.rotate(-0.6);
  c.scale(1, 0.55);
  const sheen = c.createRadialGradient(0, 0, 0, 0, 0, r * 0.42);
  sheen.addColorStop(0, "rgba(255,255,255,0.34)");
  sheen.addColorStop(0.55, "rgba(255,255,255,0.12)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = sheen;
  c.beginPath();
  c.arc(0, 0, r * 0.42, 0, Math.PI * 2);
  c.fill();
  c.restore();
  c.strokeStyle = "rgba(255,255,255,0.2)";
  c.lineWidth = Math.max(0.8, r * 0.05);
  c.beginPath();
  c.arc(r, r, r - fine - Math.max(0.6, r * 0.05), Math.PI * 0.55, Math.PI * 1.05);
  c.stroke();
  // Refinement (A3): a bright highlight crescent high on the lit side, inside the rim.
  c.save();
  c.strokeStyle = "rgba(255,255,255,0.36)";
  c.lineCap = "round";
  c.lineWidth = Math.max(1, r * 0.11);
  c.beginPath();
  c.arc(r, r, r * 0.8, Math.PI * 1.12, Math.PI * 1.5);
  c.stroke();
  c.restore();
}

/**
 * bubbleRev 8: the treasure chest bubble. The same glass bubble (gloss, rim, sheen) round a small
 * wooden chest with brass bands, a lock plate and a gold glint, on a warm amber glow, so it reads as
 * "not a colour" next to the creature bubbles and the specials.
 */
function paintChest(c: CanvasRenderingContext2D, size: number): void {
  const r = size / 2;
  c.save();
  c.beginPath();
  c.arc(r, r, r - 0.5, 0, Math.PI * 2);
  c.clip();
  const water = c.createRadialGradient(r * 0.8, r * 0.7, r * 0.08, r, r, r);
  water.addColorStop(0, "#FFE7A0");
  water.addColorStop(0.55, "#C98A2E");
  water.addColorStop(1, "#5A3510");
  c.fillStyle = water;
  c.fillRect(0, 0, size, size);
  // Chest: a lid (rounded top) over a box, both wood, with brass bands and a lock plate.
  const w = r * 1.2, h = r * 0.62, lidH = r * 0.36;
  const x0 = r - w / 2, boxTop = r - h / 2 + r * 0.14;
  const wood = c.createLinearGradient(0, boxTop - lidH, 0, boxTop + h);
  wood.addColorStop(0, "#A5642A");
  wood.addColorStop(1, "#5C3412");
  c.fillStyle = wood;
  c.beginPath();
  c.moveTo(x0, boxTop);
  c.quadraticCurveTo(x0, boxTop - lidH * 1.1, r, boxTop - lidH * 1.15);
  c.quadraticCurveTo(x0 + w, boxTop - lidH * 1.1, x0 + w, boxTop);
  c.lineTo(x0 + w, boxTop + h);
  c.lineTo(x0, boxTop + h);
  c.closePath();
  c.fill();
  c.strokeStyle = "#2E1806";
  c.lineWidth = Math.max(0.8, r * 0.06);
  c.stroke();
  c.fillStyle = SEA_BRASS;
  c.fillRect(x0, boxTop - r * 0.04, w, r * 0.1);
  for (const bx of [x0 + w * 0.2, x0 + w * 0.8]) c.fillRect(bx - r * 0.05, boxTop - lidH, r * 0.1, h + lidH);
  c.fillStyle = "#FFE7A0";
  c.fillRect(r - r * 0.1, boxTop - r * 0.02, r * 0.2, r * 0.24);
  c.fillStyle = "#2E1806";
  c.fillRect(r - r * 0.025, boxTop + r * 0.07, r * 0.05, r * 0.08);
  // A gold glint escaping under the lid.
  c.fillStyle = "rgba(255,240,170,0.95)";
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 4;
    const d = i % 2 === 0 ? r * 0.2 : r * 0.05;
    c.lineTo(r + r * 0.42 + Math.cos(a) * d, r - r * 0.42 + Math.sin(a) * d);
  }
  c.closePath();
  c.fill();
  c.restore();
  c.strokeStyle = "rgba(255,240,200,0.85)";
  c.lineWidth = Math.max(1, r * 0.1);
  c.beginPath();
  c.arc(r, r, r - c.lineWidth / 2 - 0.5, 0, Math.PI * 2);
  c.stroke();
  bubbleGloss(c, r);
}

export function paintBubble(value: number) {
  if (value === BUB_CHEST) return paintChest;
  if (bubIsSpecial(value)) return paintSpecial(value, false);
  return (c: CanvasRenderingContext2D, size: number) => {
    const r = size / 2;
    // The Strategy overhaul (stage 2, display only): the rendered candy-glass bubble (strategy_art.py) at the bubble's
    // own radius, its creature printed in it, then the rendered gloss over the top; the code bubble until both load.
    // Expert's sixth colour (BUB_SIXTH) has its own rendered orange bubble (16 Nov 2026), the seahorse printed in it.
    const sixth = value === BUB_SIXTH;
    const body = strategyImage(sixth ? "bubble-orange" : (BUBBLE_ART[value - 1] ?? "bubble-red"));
    // The polish plan's C2.3 (Joe, 20 Nov 2026): no gloss overlay; the satin re-render alone, so the bubble reads as
    // its colour.
    if (body && (sixth || (value >= 1 && value <= BUBBLE_ART.length))) {
      c.drawImage(body, 0, 0, size, size);
      c.save();
      c.globalAlpha = 0.92;
      drawCreature(c, bubCreature(value), r, r + r * 0.03, r * BUB_CREATURE_FIT);
      c.restore();
      return;
    }
    const colour = bubColour(value);
    const g = c.createRadialGradient(r * 0.75, r * 0.7, r * 0.1, r, r, r);
    g.addColorStop(0, colour + "B0");
    g.addColorStop(0.8, colour + "D8");
    g.addColorStop(1, colour);
    c.fillStyle = g;
    c.beginPath();
    c.arc(r, r, r - 0.5, 0, Math.PI * 2);
    c.fill();
    // Glass depth: a shaded lower edge and a soft glow through the centre.
    const shade = c.createRadialGradient(r * 0.8, r * 0.72, r * 0.2, r, r, r);
    shade.addColorStop(0, "rgba(255,255,255,0.16)");
    shade.addColorStop(0.62, "rgba(255,255,255,0)");
    shade.addColorStop(1, "rgba(4,16,34,0.34)");
    c.fillStyle = shade;
    c.beginPath();
    c.arc(r, r, r - 0.5, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(255,255,255,0.55)";
    c.lineWidth = Math.max(1, r * 0.08);
    c.beginPath();
    c.arc(r, r, r - c.lineWidth, 0, Math.PI * 2);
    c.stroke();
    // Refinement (A3): the creature fills about 60 % of the bubble's diameter (was ~80 %), so more glass shows.
    // Phone notes (27 Oct 2026, display only, every revision): a little smaller again, 82 % of that (BUB_CREATURE_FIT).
    drawCreature(c, bubCreature(value), r, r + r * 0.03, r * BUB_CREATURE_FIT);
    // Rim highlight, a round glint and the reflected light low on the far side (C2.3: all soft, no white glare).
    c.strokeStyle = "rgba(255,255,255,0.32)";
    c.lineWidth = Math.max(1, r * 0.12);
    c.lineCap = "round";
    c.beginPath();
    c.arc(r, r, r * 0.74, Math.PI * 1.1, Math.PI * 1.45);
    c.stroke();
    c.fillStyle = "rgba(255,255,255,0.4)";
    c.beginPath();
    c.arc(r * 0.62, r * 0.42, Math.max(0.8, r * 0.07), 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(255,255,255,0.18)";
    c.lineWidth = Math.max(0.8, r * 0.07);
    c.beginPath();
    c.arc(r, r, r * 0.8, Math.PI * 0.15, Math.PI * 0.5);
    c.stroke();
    bubbleGloss(c, r);
  };
}

/** The rendered body for each colour value 1…5 (BUB_PALETTE's order: red, yellow, green, blue, purple). */
const BUBBLE_ART: readonly StrategyArtName[] = ["bubble-red", "bubble-yellow", "bubble-green", "bubble-blue", "bubble-purple"];

/** The creature's fitting radius as a share of the bubble's (0.75 until the phone notes of 27 Oct 2026; 82 % of it). */
const BUB_CREATURE_FIT = 0.74;

/** Polish A3: the sand's colour at the world's very bottom, where the screen fill-in (bubbleFill) carries on. */
export const BUB_SAND_FOOT = "#6E5A3E";
/** The sandy floor's depth above the world's bottom, in world px (the gun's base rests on it). */
const SAND_DEPTH = 26;

/**
 * The cached reef layer: deeper water, a far reef in silhouette, shaded margin rock up to the walls, then
 * the sandy floor under the gun with ripples, pebbles and shells, and pink coral and stones on it. All of it
 * sits below the shooter line (the field never reaches it) or in the side margins.
 */
function paintReef(c: CanvasRenderingContext2D, w: number, h: number, margin: number, sy: number): void {
  seaWater(c, w, h);
  // A deeper ocean: a touch of sunlit teal under the surface, sinking to near-black navy at depth.
  const depth = c.createLinearGradient(0, 0, 0, h);
  depth.addColorStop(0, "rgba(46,150,205,0.16)");
  depth.addColorStop(0.3, "rgba(10,40,80,0)");
  depth.addColorStop(0.75, "rgba(2,10,28,0.32)");
  depth.addColorStop(1, "rgba(1,6,18,0.5)");
  c.fillStyle = depth;
  c.fillRect(0, 0, w, h);
  const floor = h - SAND_DEPTH * sy;
  // The far reef: soft dark mounds and fans in silhouette just above the sand, low enough to stay under the shooter line.
  c.fillStyle = "rgba(18,62,96,0.5)";
  c.beginPath();
  c.moveTo(0, floor + 2);
  for (let i = 0; i <= 12; i++) {
    const x = (i / 12) * w;
    const hump = (16 + ((i * 37) % 5) * 6) * sy;
    c.quadraticCurveTo(x - w / 24, floor - hump, x, floor - hump * 0.45);
  }
  c.lineTo(w, floor + 2);
  c.closePath();
  c.fill();
  // Margin rock: darker towards the screen edge, ending exactly at the wall line the bubbles bounce off.
  for (const [x0, x1] of [[0, margin], [w, w - margin]] as const) {
    const g = c.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, "rgba(2,10,22,0.45)");
    g.addColorStop(1, "rgba(2,10,22,0.12)");
    c.fillStyle = g;
    c.fillRect(Math.min(x0, x1), 0, margin, h);
    c.fillStyle = "rgba(150,200,235,0.16)";
    c.fillRect(x1 - (x1 > x0 ? 1 : 0), 0, 1, floor);
  }
  // The sandy floor: a lit wavy crest, warm sand darkening to the bottom edge, ripples, grains, pebbles, shells.
  const crest = (x: number) => floor + Math.sin(x / (w * 0.11)) * 2.2 * sy + Math.sin(x / (w * 0.031)) * 0.8 * sy;
  const sand = c.createLinearGradient(0, floor - 3 * sy, 0, h);
  sand.addColorStop(0, "#B89C6A");
  sand.addColorStop(0.35, "#9A8058");
  sand.addColorStop(1, BUB_SAND_FOOT);
  c.fillStyle = sand;
  c.beginPath();
  c.moveTo(0, h);
  for (let x = 0; x <= w + 4; x += 4) c.lineTo(x, crest(x));
  c.lineTo(w, h);
  c.closePath();
  c.fill();
  // A soft shadow under the crest's water side and a sunlit line along it.
  c.strokeStyle = "rgba(255,236,190,0.45)";
  c.lineWidth = Math.max(1, 1.2 * sy);
  c.beginPath();
  for (let x = 0; x <= w + 4; x += 4) (x ? c.lineTo(x, crest(x)) : c.moveTo(x, crest(x)));
  c.stroke();
  c.strokeStyle = "rgba(70,52,30,0.35)";
  c.lineWidth = Math.max(0.8, sy);
  for (let k = 0; k < 9; k++) {
    const y = floor + (6 + (k % 3) * 6) * sy;
    const x0 = ((k * 0.37) % 1) * w;
    const len = w * (0.12 + ((k * 7) % 5) * 0.02);
    c.beginPath();
    c.moveTo(x0, y);
    c.quadraticCurveTo(x0 + len / 2, y - 2.2 * sy, x0 + len, y);
    c.stroke();
  }
  for (let i = 0; i < 90; i++) {
    const x = ((i * 157) % 401) / 401 * w;
    const y = floor + 3 * sy + (((i * 71) % 97) / 97) * (h - floor - 3 * sy);
    c.fillStyle = i % 3 ? "rgba(230,210,160,0.35)" : "rgba(80,60,36,0.35)";
    c.fillRect(x, y, i % 7 ? 1 : 1.6, i % 7 ? 1 : 1.6);
  }
  // Pebbles and two small shells, clear of the gun and its magazine (x 160–300 of 390).
  for (const [fx, s] of [[0.07, 4], [0.33, 3], [0.81, 3.5], [0.95, 2.6]] as const) {
    const x = fx * w;
    const y = h - 8 * sy;
    c.fillStyle = "#4E4636";
    c.beginPath();
    c.ellipse(x, y, s * 1.5 * sy, s * sy, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "rgba(230,220,200,0.3)";
    c.beginPath();
    c.ellipse(x - s * 0.4 * sy, y - s * 0.4 * sy, s * 0.7 * sy, s * 0.3 * sy, 0, 0, Math.PI * 2);
    c.fill();
  }
  for (const [fx, flip] of [[0.22, 1], [0.88, -1]] as const) {
    const x = fx * w;
    const y = h - 12 * sy;
    const s = 5 * sy;
    c.save();
    c.translate(x, y);
    c.scale(flip, 1);
    c.fillStyle = "#F0C9B4";
    c.beginPath();
    c.moveTo(0, s * 0.6);
    c.arc(0, s * 0.1, s * 0.8, Math.PI * 1.05, Math.PI * 1.95);
    c.closePath();
    c.fill();
    c.strokeStyle = "rgba(150,90,70,0.6)";
    c.lineWidth = Math.max(0.6, 0.5 * sy);
    c.beginPath();
    for (const dx of [-0.4, 0, 0.4]) {
      c.moveTo(0, s * 0.55);
      c.lineTo(dx * s, -s * 0.5);
    }
    c.stroke();
    c.restore();
  }
  // Pink and coral-red reef on the sand either side of the gun, below the shooter line, plus the margin coral.
  seaCoral(c, w * 0.1, crest(w * 0.1) + 2 * sy, 30 * sy, "#F07FB0");
  seaCoral(c, w * 0.29, crest(w * 0.29) + 2 * sy, 20 * sy, "#E0705A");
  seaCoral(c, w * 0.86, crest(w * 0.86) + 2 * sy, 26 * sy, "#F59AC2");
  seaCoral(c, margin * 0.55, floor, margin * 0.8, "#E0705A");
  seaCoral(c, w - margin * 0.45, floor, margin * 0.7, "#E58FB4");
  // Brain coral domes: round pink mounds with a lit top and grooves.
  for (const [fx, rr] of [[0.18, 9], [0.95, 8]] as const) {
    const x = fx * w;
    const y = crest(x) + 3 * sy;
    const R = rr * sy;
    const dome = c.createRadialGradient(x - R * 0.3, y - R * 0.6, R * 0.1, x, y, R * 1.1);
    dome.addColorStop(0, "#FFB7CF");
    dome.addColorStop(0.6, "#D9668F");
    dome.addColorStop(1, "#8E3558");
    c.fillStyle = dome;
    c.beginPath();
    c.ellipse(x, y, R * 1.3, R, 0, Math.PI, 0);
    c.closePath();
    c.fill();
    c.strokeStyle = "rgba(110,30,60,0.45)";
    c.lineWidth = Math.max(0.6, 0.6 * sy);
    for (let k = 1; k <= 3; k++) {
      c.beginPath();
      c.ellipse(x, y, R * 1.3 * (k / 4), R * (k / 4), 0, Math.PI * 1.1, Math.PI * 1.9);
      c.stroke();
    }
  }
}

/** Light rays slanting down from the surface, brighter than the shared sea's (additive; none under reduced effects). */
function bubbleRays(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  if (arcadeReducedEffects()) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 5; i++) {
    const sway = Math.sin(t * 0.22 + i * 1.9) * w * 0.03;
    const x = w * (0.06 + i * 0.22) + sway;
    const spread = w * (0.1 + (i % 2) * 0.05);
    const ray = ctx.createLinearGradient(0, 0, 0, h * 0.85);
    ray.addColorStop(0, `rgba(170,225,255,${i % 2 ? 0.2 : 0.28})`);
    ray.addColorStop(0.6, "rgba(150,215,255,0.08)");
    ray.addColorStop(1, "rgba(150,215,255,0)");
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.035, 0);
    ctx.lineTo(x + w * 0.035, 0);
    ctx.lineTo(x + spread, h * 0.85);
    ctx.lineTo(x - spread * 0.3, h * 0.85);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Plankton specks drifting slowly through the water (presentation clock; none under reduced motion or effects). */
function bubbleDrift(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  if (reducedMotion() || arcadeReducedEffects()) return;
  for (let i = 0; i < 26; i++) {
    const vx = 4 + (i % 5) * 1.6;
    const x = (((i * 0.383) % 1) * w + t * vx * (i % 2 ? 1 : -1) + w * 4) % w;
    const y = (((i * 0.617) % 1) * h * 0.86 + Math.sin(t * 0.5 + i) * 6 + t * 2.5) % (h * 0.86);
    ctx.fillStyle = i % 4 === 0 ? "rgba(190,255,235,0.4)" : "rgba(210,235,255,0.28)";
    const d = i % 6 === 0 ? 2 : 1.2;
    ctx.fillRect(x, y, d, d);
  }
}

/**
 * Blits a cached bubble sprite at CSS-px centre with CSS-px radius. `heading`
 * (radians, screen space) is given only for a bubbleRev-4 Torpedo: its
 * one-arrow sprite is turned so the nose points that way (the circle, the
 * collision bound, is unchanged by the turn).
 */
function blitBubble(ctx: CanvasRenderingContext2D, value: number, x: number, y: number, radius: number, dpr: number, alpha = 1, heading?: number): void {
  const directional = heading !== undefined && value === BUB_LINE;
  const key = directional ? `bub-special4-${value}` : bubIsSpecial(value) ? `bub-special2-${value}` : `bub2-${value}${creatureArtReady() ? "-art" : ""}-v${strategyArtVersion()}`;
  const sprite = seaSprite(key, radius * 2 * dpr, directional ? paintSpecial(value, true) : paintBubble(value));
  if (!sprite) return;
  if (alpha !== 1) ctx.globalAlpha = alpha;
  if (directional) {
    // The sprite's nose points left (angle π).
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(heading - Math.PI);
    ctx.drawImage(sprite as CanvasImageSource, -radius, -radius, radius * 2, radius * 2);
    ctx.restore();
  } else ctx.drawImage(sprite as CanvasImageSource, x - radius, y - radius, radius * 2, radius * 2);
  if (alpha !== 1) ctx.globalAlpha = 1;
}

/** Torpedo heading for the art: up while loaded (bubbleRev 4 only; undefined otherwise). */
function loadedHeading(state: BubState, value: number): number | undefined {
  return state.lineRev !== undefined && value === BUB_LINE ? -Math.PI / 2 : undefined;
}

/** kind 0 pop, 1 drop; bubbleRev 2: 2 bomb blast, 3 torpedo row flash, 4 joker sparkle. */
interface Fx { kind: 0 | 1 | 2 | 3 | 4; value: number; x: number; y: number; born: number; seed: number; cells?: { x: number; y: number }[] }

/**
 * bubbleRev 11+ (display only, 15 Nov 2026): the mine pops only the `minePops` bubbles nearest where it lands, so its
 * blast rings those bubbles (world px centres) rather than a ring of cells. `grid` is the board before the mine landed.
 */
export function bubMineBlastCells(grid: readonly number[], cell: number, minePops: number, descents: number): { x: number; y: number }[] {
  return bubMineNearest(grid, cell, minePops).map((i) => {
    const row = Math.floor(i / BUB_COLS);
    return { x: bubCellX(row, i % BUB_COLS), y: bubCellY(row, descents) };
  });
}
interface Memo {
  tick: number;
  grid: number[];
  descents: number;
  fx: Fx[];
  specials: number;
  blast: Fx | null;
  cleared: number;
  rise: { born: number; seed: number } | null;
  /** bubbleRev 4: where the Torpedo in flight has been (world px), newest last; empty otherwise. */
  wake: { x: number; y: number }[];
  /** bubbleRev 8: floating words (a chest's "TREASURE", "BANK", "COMBO ×n") and the counters they follow. */
  notes: Note[];
  banks: number;
  combos: number;
}
/** bubbleRev 8: a floating word (world px), coloured gold for treasure, sea glass for bank and combo shots. */
interface Note { text: string; x: number; y: number; born: number; gold: boolean; held?: boolean }
const NOTE_CAP = 4;
const memos = new WeakMap<object, Memo>();
const FX_CAP = 4;

function memoFor(ctx: CanvasRenderingContext2D, state: BubState): Memo {
  let m = memos.get(ctx);
  if (!m || state.tick < m.tick) {
    m = { tick: state.tick, grid: [...state.grid], descents: state.descents, fx: [], specials: specialCount(state), blast: null, cleared: state.popped + state.dropped, rise: null, wake: [], notes: [], banks: state.banks ?? 0, combos: state.combos ?? 0 };
    memos.set(ctx, m);
  }
  return m;
}

function specialCount(state: BubState): number {
  return (state.jokers ?? 0) + (state.bombs ?? 0) + (state.lines ?? 0);
}

/** A shot that pops or drops at least this many bubbles at once sends a burst of bubbles up the screen. */
const BIG_HIT = 8;
/** The rising burst: how many bubbles, how long each takes bottom to top, and the most any one waits (seconds). */
const RISE_COUNT = 22;
const RISE_SECONDS = 1.1;
const RISE_STAGGER = 0.35;

function trackRemovals(m: Memo, state: BubState, colour: number): void {
  if (state.tick === m.tick) return;
  const now = seaNow();
  // Tuning B: a big hit (lots popped or dropped in one go) sends bubbles rising
  // from the bottom of the screen to the top. Presentation clock only.
  const cleared = state.popped + state.dropped;
  if (cleared - m.cleared >= BIG_HIT && !reducedMotion()) m.rise = { born: now, seed: state.tick };
  m.cleared = cleared;
  // bubbleRev 4: the Torpedo's wake follows its path; what it runs into pops as it goes.
  const drilling = state.lineRev !== undefined && state.flightColour === BUB_LINE;
  if (drilling) {
    m.wake.push({ x: state.x / 256, y: state.y / 256 });
    if (m.wake.length > WAKE_LEN) m.wake.shift();
  }
  // bubbleRev 2: a special went off since the last frame; what it cleared pops (no fall).
  const special = specialCount(state) > m.specials;
  if (special && state.lineRev !== undefined && state.lastSpecial === BUB_LINE) {
    // bubbleRev 4: the Torpedo bursts where it stopped (the sim's last position).
    m.blast = { kind: 3, value: BUB_LINE, x: state.x / 256, y: state.y / 256, born: now, seed: state.tick };
  } else if (special && (state.lastSpecialCell ?? -1) >= 0) {
    const cell = state.lastSpecialCell!;
    const row = Math.floor(cell / BUB_COLS);
    const kind = state.lastSpecial === BUB_BOMB ? 2 : state.lastSpecial === BUB_LINE ? 3 : 4;
    m.blast = { kind, value: state.lastSpecial ?? 0, x: bubCellX(row, cell % BUB_COLS), y: bubCellY(row, m.descents), born: now, seed: cell };
    if (kind === 2 && state.minePops) m.blast.cells = bubMineBlastCells(m.grid, cell, state.minePops, m.descents);
  }
  m.specials = specialCount(state);
  if (special || drilling) colour = -1;
  if (!drilling) m.wake = [];
  if (state.popped + state.dropped > 0 && state.grid !== m.grid) {
    for (let row = 0; row < bubRowsOf(state.grid); row++) {
      for (let col = 0; col < bubRowCols(row); col++) {
        const i = row * BUB_COLS + col;
        const was = m.grid[i]!;
        if (!was || state.grid[i]) continue;
        // bubbleRev 8: a chest that fell with a cluster pays (one destroyed by a mine or torpedo is in `fx` only).
        if (was === BUB_CHEST && state.reef && (state.chests ?? 0) > 0 && colour !== -1) note(m, "TREASURE", bubCellX(row, col), bubCellY(row, m.descents), now, true, state);
        if (m.fx.length >= FX_CAP) m.fx.shift();
        m.fx.push({
          kind: was === colour || colour === -1 ? 0 : 1,
          value: was,
          x: bubCellX(row, col),
          y: bubCellY(row, m.descents),
          born: now,
          seed: i * 7919,
        });
      }
    }
  }
  // bubbleRev 8: a bank shot and a combo shot each get a word where the shot finished.
  if (state.reef) {
    const at = m.fx[m.fx.length - 1];
    const x = at?.x ?? state.x / 256;
    const y = at?.y ?? state.y / 256;
    if ((state.banks ?? 0) > m.banks) note(m, "BANK", x, y + 18, now, false, state);
    if ((state.combos ?? 0) > m.combos && (state.streak ?? 0) >= 2) note(m, `COMBO ×${state.streak}`, x, y - 4, now, false, state);
    m.banks = state.banks ?? 0;
    m.combos = state.combos ?? 0;
  }
  m.tick = state.tick;
  m.grid = [...state.grid];
  m.descents = state.descents;
}

const LAGOON_SPEED_X = -109;

function note(m: Memo, text: string, x: number, y: number, born: number, gold: boolean, state?: BubState): void {
  if (m.notes.length >= NOTE_CAP) m.notes.shift();
  // The Strategy overhaul (bubbleRev 12, display only): words sit beside the gun, never over the reef: the shot's
  // words to its left, the treasure's to its right, one of each at a time.
  if (state?.fast) {
    const side = gold ? 1 : -1;
    m.notes = m.notes.filter((n) => n.gold !== gold);
    // The lagoon aim guide keeps the speed multiplier beside the launcher.
    // Hold shot feedback on a separate row even when the next drag starts immediately.
    const aboveSpeed = state.danger && !gold;
    m.notes.push({
      text,
      x: BUB_SHOOTER_X + (aboveSpeed ? LAGOON_SPEED_X : side * 104),
      y: bubShooterY(state) + (aboveSpeed ? -25 : 4),
      born, gold, held: true,
    });
    return;
  }
  m.notes.push({ text, x: Math.max(70, Math.min(BUB_WORLD_W - 70, x)), y, born, gold });
}

/** bubbleRev 8: a small chest for the HUD's tally (the chest bubble's own sprite, no bubble round it would read smaller). */
function drawChestTally(ctx: CanvasRenderingContext2D, state: BubState, right: number, top: number, h: number, rs: number, dpr: number): void {
  // 3 Nov 2026 polish (display only): a "Treasure n/6" HUD pill (gold once every chest is out), its chest bubble beside it.
  const got = state.chests ?? 0;
  const w = drawHudPill(ctx, right, top, "Treasure", `${got}/${BUB_V8_CHESTS}`, { h, align: "right", gold: got >= BUB_V8_CHESTS });
  // With the HUD in the arena's panel the pill is noted there, not drawn: its chest goes with it (P4, 28 Nov 2026).
  if (hudInWorld()) blitBubble(ctx, BUB_CHEST, right - w - 14 * rs, top + h / 2, 11 * rs, dpr);
}

let lastFlight = 0;
/** bubbleRev 4: wake points kept behind the Torpedo (one a tick). */
const WAKE_LEN = 18;

/** The game's drawing through the shared success layer (presentation only). */
// Only the outer rock and top bezel are outside this view. The full wall-to-wall
// trajectory is x 25..365, from the ceiling at 72 to the launcher at 622.
export const LAGOON_VIEW = {width:344,height:646,x:23,y:26};

export function lagoonScene(
  ctx: CanvasRenderingContext2D,
  view: import("./arenaScene.renderer").ArenaSceneView,
) {
  const w = view.right - view.left,
    h = view.bottom;
  ctx.save();
  ctx.translate(view.left, 0);
  paintReef(ctx, w, h, 5, 0.95);
  // Keep the foreground corals above a darker column of water.
  const depth = ctx.createLinearGradient(0, 0, 0, h);
  depth.addColorStop(0, "rgba(2,18,47,.55)");
  depth.addColorStop(0.58, "rgba(4,20,44,.30)");
  depth.addColorStop(0.83, "rgba(3,14,33,.34)");
  depth.addColorStop(0.94, "rgba(3,14,33,0)");
  ctx.fillStyle = depth;
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.globalAlpha = 0.32;
  bubbleRays(ctx, w, h, 0);
  ctx.restore();
  for (const side of [1, -1]) {
    ctx.save();
    if (side < 0) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    for (const [x, height] of [
      [11, 76],
      [17, 51],
      [w * 0.25, 42],
    ] as const) {
      seaKelp(ctx, x, h - 24, height, 2.6, x * 0.1);
    }
    ctx.restore();
  }
  ctx.restore();
}

// Behind the launcher, on the layer that actually contains the seabed. The
// animation is allowed to fade out past the world without a canvas seam.
export function lagoonCelebration(
  ctx: CanvasRenderingContext2D,
  view: import("./arenaScene.renderer").ArenaSceneView,
  ms: number,
  still: boolean,
) {
  const w = view.right - view.left,
    h = view.bottom;
  const u = still ? 1 : progress(ms / 950);
  ctx.save();
  ctx.translate(view.left, 0);
  function glow(x: number, y: number, r: number, hue: string, strength: number) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, `rgba(${hue},${strength})`);
    light.addColorStop(1, `rgba(${hue},0)`);
    ctx.fillStyle = light;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  const bloom = progress(u * 2);
  glow(w / 2, 178, Math.min(h, w * 1.5), "85,213,237", 0.27 * bloom);
  glow(w / 2, 178, w * 0.58, "255,210,111", 0.42 * bloom);
  const colours = ["255,97,160", "255,187,76", "87,234,210", "163,130,255", "255,223,108"];
  colours.forEach((colour, i) => {
    const x = (w * (i + 0.5)) / 5,
      k = progress((u - 0.18 - i * 0.095) * 3);
    glow(x, h - 19, w * 0.38, colour, 0.62 * k);
    glow(x, h - 22, 54, "255,248,197", 0.8 * k);
  });
  if (!still)
    for (let i = 0; i < 38; i++) {
      const age = ms / 1150 - (i % 11) * 0.051 - 0.18;
      if (age < 0 || age >= 1) continue;
      ctx.fillStyle = `rgba(255,236,171,${1 - age})`;
      ctx.beginPath();
      ctx.arc(
        (w * ((i * 37) % 101)) / 101 + 6 * Math.sin(i + age * 5),
        h - 24 - age * (94 + (i % 7) * 24),
        1 + (i % 3),
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  ctx.restore();
}

function greyCeiling(ctx: CanvasRenderingContext2D, ceiling: number) {
  const x = BUB_WALL,
    w = BUB_WORLD_W - x * 2;
  const stone = ctx.createLinearGradient(0, 26, 0, ceiling);
  stone.addColorStop(0, "#1C2028");
  stone.addColorStop(0.74, "#2A2F38");
  stone.addColorStop(1, "#3A414D");
  ctx.save();
  ctx.fillStyle = stone;
  ctx.fillRect(x, 0, w, ceiling);
  ctx.beginPath();
  ctx.rect(x, 0, w, ceiling);
  ctx.clip();
  // Strata move with the slab. The lit edge ends on the contact plane.
  for (let y = ceiling - 17; y > 0; y -= BUB_ROW_H) {
    ctx.fillStyle = "rgba(163,175,182,.05)";
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.ellipse(
        x + ((i * 83 + Math.round((ceiling - y) * 0.7)) % w),
        y + (i % 3) * 3,
        10 + (i % 4) * 4,
        2,
        0.08,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }
  const lip = ctx.createLinearGradient(0, ceiling - 12, 0, ceiling);
  lip.addColorStop(0, "rgba(98,130,162,0)");
  lip.addColorStop(1, "rgba(126,183,218,.38)");
  ctx.fillStyle = lip;
  ctx.fillRect(x, ceiling - 12, w, 12);
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = "rgba(183,218,240,.65)";
  ctx.beginPath();
  ctx.moveTo(x, ceiling - 1);
  for (let i = 0; i < BUB_COLS; i++)
    ctx.quadraticCurveTo(
      x + (i + 0.5) * BUB_R * 2,
      ceiling - (i % 2 ? 2.8 : 0.5),
      x + (i + 1) * BUB_R * 2,
      ceiling - 1,
    );
  ctx.stroke();
  ctx.restore();
}

export function lagoonTransform(size:CanvasSize) {
  const k=Math.min(size.width/LAGOON_VIEW.width,size.height/LAGOON_VIEW.height);
  return { k, x:(size.width-BUB_WORLD_W*k)/2, y:(size.height-LAGOON_VIEW.height*k)/2-LAGOON_VIEW.y*k };
}

function lagoonCamera(ctx:CanvasRenderingContext2D,size:CanvasSize) {
  const {k,x,y}=lagoonTransform(size);
  ctx.translate(x,y);ctx.scale(k,k);
}

export function drawBubbleArt(ctx: CanvasRenderingContext2D, state: BubState, size: CanvasSize, intro = false): void {
  // bubbleRev 16 (coral roots): the December 2026 look, its water and sand drawn here only where no arena is behind.
  if (state.roots) {
    if (intro || !ctx.canvas?.closest?.("[data-arcade-play]")) reefFill(ctx, { left: 0, right: size.width, bottom: size.height });
    else ctx.clearRect(0, 0, size.width, size.height);
    // Its own pops replace the shared layer's words and rings (no labels over the play).
    drawReefPlay(ctx, state, size);
    return;
  }
  if(state.danger && !state.cleared) lastReef.set(ctx,state);
  const lagoon=state.worldH===BUB_LAGOON_H;
  const world=lagoon?{width:BUB_WORLD_W,height:BUB_LAGOON_H}:size;
  if(lagoon){
    ctx.clearRect(0,0,size.width,size.height);
    if (intro) {
      // The intro has one canvas. Composite the arena layer before fitting the reef.
      const { k } = lagoonTransform(size);
      const w = size.width / k, h = size.height / k;
      ctx.save();
      ctx.scale(k, k);
      lagoonScene(ctx, { worldW: LAGOON_VIEW.width, worldH: LAGOON_VIEW.height,
        left: 0, right: w, top: 0, bottom: h, scale: k });
      ctx.restore();
    }
    ctx.save();lagoonCamera(ctx,size);
    if (!intro && !ctx.canvas?.closest?.("[data-arcade-play]")) paintReef(ctx,BUB_WORLD_W,BUB_LAGOON_H,BUB_WALL,1);
  }
  arcadeFx(ctx, bubbleFxFor(state), state, () => drawBubbleArtWorld(ctx, state, world), world);
  if(lagoon){
    ctx.restore();
    strategyStats(ctx,size.width,[["Bubbles",`${bubStdCleared(state)} / ${state.startCount}`],["Treasure",`${state.chests??0} / ${BUB_V8_CHESTS}`]],4);
  }
  if (bubbleShowsFinish(state)) drawBubbleFinish(ctx, state, size);
}

/** Stage 12 F5 (5 Dec 2026): a finished standard run (bubbleRev 11+) ends on the Strategy family's plaque. */
export const bubbleShowsFinish = (state: BubState): boolean => !!state.std && bubbleGame.isOver(state);

/**
 * The finish (the arcade finishes audit: "97 % of the reef, and nothing"): the share of the reef cleared counting up on
 * the family plaque (the reveal's "% of the reef", from the same count), the bubbles cleared and combos under it; a
 * cleared reef's REEF CLEARED! banner shows above it (display only; the stage holds FINISH_PLAQUE_MS).
 */
const lastReef=new WeakMap<CanvasRenderingContext2D,BubState>();
function drawBubbleFinish(ctx: CanvasRenderingContext2D, state: BubState, size: CanvasSize): void {
  const start = Math.max(1, state.startCount);
  const cleared = bubStdCleared(state);
  if (state.danger) {
    const ms = finishPlaqueAge(ctx, state.tick, "bubble");
    const k = reducedMotion() ? 1 : progress(ms / 1000);
    const before = lastReef.get(ctx);
    ctx.save();
    if(state.worldH===BUB_LAGOON_H) lagoonCamera(ctx,size);
    else ctx.scale(size.width / BUB_WORLD_W, size.height / bubWorldH(state));
    if (state.cleared) {
      if (before && k < 1) {
        before.grid.forEach((colour, i) => {
          if (!colour || colour === BUB_CHEST) return;
          const r = Math.floor(i / BUB_COLS),
            x = bubCellX(r, i % BUB_COLS),
            y = bubCellY(r, before.descents);
          const u = progress((k - 0.025 * (i % 12)) * 5);
          ctx.save();
          ctx.globalAlpha = 1 - u;
          blitBubble(ctx, colour, x, y, BUB_R, seaDeviceScale(ctx));
          ctx.strokeStyle = "#FFF4C4";
          ctx.beginPath();
          ctx.arc(x, y, 16 + 32 * u, 0, 7);
          ctx.stroke();
          ctx.restore();
        });
      }
      // Celebrate the last two treasures earned, even when the last shot freed neither.
      const count = Math.min(2, state.chests ?? 0);
      for (let j = 0; j < count; j++) {
        const x = 195 + (j - (count - 1) / 2) * 100,
          y = 95 + 100 * progress((k - 0.16) * 3) ** 2 + j * 34;
        openChest(ctx, x, y, 60, progress((k - 0.42) * 6), progress((k - 0.5) * 5));
        if (!reducedMotion())
          for (let i = 0; i < 9; i++) {
            const q = progress((k - 0.5 - i * 0.021) * 3.3);
            if (q === 1) continue;
            ctx.fillStyle = "#FFDA56";
            ctx.beginPath();
            ctx.arc(x + (292 - x) * q + Math.sin(i * 4) * 38 * Math.sin(q * Math.PI), y + (48 - y) * q, 5, 0, 7);
            ctx.fill();
          }
      }
    } else {
      state.grid.forEach((v, i) => {
        if (!v) return;
        const r = Math.floor(i / BUB_COLS),
          x = bubCellX(r, i % BUB_COLS),
          y = bubCellY(r, state.descents);
        const u = progress((k - (1 - y / state.danger!) * 0.78) * 5);
        if (!u) return;
        ctx.save();
        ctx.filter = `grayscale(${u}) brightness(${1 - 0.34 * u})`;
        blitBubble(ctx, v, x, y, BUB_R, seaDeviceScale(ctx));
        ctx.restore();
      });
    }
    if (state.dead && !state.cleared && k > 0.22) {
      ctx.font = "800 16px Archivo,sans-serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#341528";
      ctx.fillStyle = "#FF7891";
      ctx.strokeText("The reef reached the line", 195, state.danger + 6);
      ctx.fillText("The reef reached the line", 195, state.danger + 6);
    }
    ctx.restore();
    banked(
      ctx,
      size,
      ms,
      state.cleared,
      state.cleared ? "Reef cleared" : state.dead ? "The reef reached the line" : "Time up",
      `${cleared} / ${start} bubbles · ${state.chests ?? 0} treasures · ${state.roots ? `${state.shots} shots` : `${state.combos ?? 0} combos`}`,
    );
    return;
  }
  const pct = Math.max(0, Math.min(100, Math.round((100 * cleared) / start)));
  drawFinishPlaque(
    ctx,
    size.width,
    size.height,
    finishPlaqueAge(ctx, state.tick, "bubble"),
    {
      count: { value: pct, after: "%" },
      line: "OF THE REEF",
      chips: [
        { label: "Bubbles cleared", value: cleared, suffix: ` / ${start}` },
        { label: "Combos", value: state.combos ?? 0 },
      ],
      // The reef at the line is a loss: the plaque's frame in the loss red (Joe, 18 Dec 2026).
      loss: Boolean(state.dead),
    },
    { still: reducedMotion(), cy: size.height * 0.46 },
  );
}

function drawBubbleArtWorld(ctx: CanvasRenderingContext2D, state: BubState, size: CanvasSize): void {
  // bubbleRev 5: the deeper tank and its lower gun (the original 620 / 560 otherwise).
  const BUB_WORLD_H = bubWorldH(state);
  const BUB_SHOOTER_Y = bubShooterY(state);
  const sx = size.width / BUB_WORLD_W;
  const sy = size.height / BUB_WORLD_H;
  const rs = Math.min(sx, sy);
  const dpr = seaDeviceScale(ctx);
  const t = seaClock();
  const X = (x: number) => x * sx;
  const Y = (y: number) => y * sy;

  ctx.save();
  // Water, margin rock and coral are one cached layer; rays, drifting bubbles and kelp move over it.
  const margin = X(BUB_WALL);
  const floor = size.height;
  if(state.worldH!==BUB_LAGOON_H) seaLayer(ctx, "bubble-reef-a3", size.width, size.height, dpr, (c) => paintReef(c, size.width, size.height, margin, sy));
  if(state.worldH!==BUB_LAGOON_H) bubbleRays(ctx, size.width, size.height, t);
  bubbleDrift(ctx, size.width, size.height, t);

  // Rising background bubbles (margins and open water, behind everything).
  if (!reducedMotion()) {
    ctx.fillStyle = "rgba(220,240,255,0.22)";
    for (let i = 0; i < 10; i++) {
      const speed = 18 + (i * 37) % 23;
      const yy = size.height - ((t * speed + i * 97) % (size.height + 20));
      const xx = ((i * 131) % 100) / 100 * size.width + Math.sin(t + i) * 4;
      ctx.beginPath();
      ctx.arc(xx, yy, 1.2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Kelp in the side margins, and short fronds on the sand beside the gun (below the shooter line).
  seaKelp(ctx, margin * 0.45, floor, size.height * 0.42, Math.max(2, margin * 0.16), 0);
  seaKelp(ctx, size.width - margin * 0.5, floor, size.height * 0.34, Math.max(2, margin * 0.16), 2.1);
  const sand = floor - SAND_DEPTH * sy + 3 * sy;
  seaKelp(ctx, size.width * 0.04, sand, 52 * sy, Math.max(2, 3 * rs), 1.2);
  seaKelp(ctx, size.width * 0.93, sand, 44 * sy, Math.max(2, 2.6 * rs), 3.4);

  // Rock ledge from the top down to the sim ceiling line: shaded stone, a lit lip, pebbles and barnacles.
  const ceiling = Y(BUB_TOP + (state.danger && state.cleared ? 0 : state.descents * BUB_ROW_H));
  if(state.worldH===BUB_LAGOON_H){
    greyCeiling(ctx, ceiling);
  }else{
    const bumps = 14;
    const lip: [number, number][] = [];
    for (let i = bumps; i >= 0; i--) lip.push([(i / bumps) * size.width, ceiling - (((i * 53) % 7) / 7) * Y(5)]);
    const rock = ctx.createLinearGradient(0, 0, 0, ceiling);
    rock.addColorStop(0, "#1C2028");
    rock.addColorStop(0.75, "#2A2F38");
    rock.addColorStop(1, "#353B46");
    ctx.fillStyle = rock;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(size.width, 0);
    ctx.lineTo(size.width, ceiling);
    for (const [x, y] of lip) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#3B424D";
    for (let i = 0; i < 9; i++) {
      const x = ((i * 0.13 + 0.05) % 1) * size.width;
      const y = (((i * 41) % 10) / 10) * Math.max(2, ceiling - Y(10)) + Y(4);
      ctx.beginPath();
      ctx.ellipse(x, y, X(14), Y(5), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(120,140,160,0.18)";
    for (let i = 0; i < 9; i++) {
      const x = ((i * 0.13 + 0.05) % 1) * size.width;
      const y = (((i * 41) % 10) / 10) * Math.max(2, ceiling - Y(10)) + Y(4);
      ctx.beginPath();
      ctx.ellipse(x - X(3), y - Y(1.5), X(8), Y(2), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Barnacles hanging just above the lip (inside the rock, never below the ceiling).
    ctx.fillStyle = "#C9C2B0";
    for (let i = 0; i < 12; i++) {
      const x = ((i * 37 + 11) % 97) / 97 * size.width;
      const y = ceiling - Y(9) - ((i * 5) % 4) * Y(2);
      if (y < Y(4)) continue;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(1, 2.2 * rs), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Strata: a few darker seams across the stone.
    ctx.strokeStyle = "rgba(8,10,16,0.35)";
    ctx.lineWidth = Math.max(0.8, rs);
    for (let i = 0; i < 3; i++) {
      const y = ((i + 1) / 4) * Math.max(4, ceiling - Y(12));
      if (y < Y(3)) continue;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let k = 1; k <= 6; k++) ctx.lineTo((k / 6) * size.width, y + (((k * 29 + i * 13) % 7) - 3) * rs);
      ctx.stroke();
    }
    // Polish A3: the lip lit from below by the water's glow: a soft light band inside the rock, then a bright edge.
    const glowH = Y(12);
    const lit = ctx.createLinearGradient(0, ceiling - glowH, 0, ceiling);
    lit.addColorStop(0, "rgba(110,190,235,0)");
    lit.addColorStop(1, "rgba(110,190,235,0.28)");
    ctx.fillStyle = lit;
    ctx.beginPath();
    ctx.moveTo(0, ceiling - glowH);
    ctx.lineTo(size.width, ceiling - glowH);
    for (const [x, y] of lip) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(120,200,240,0.28)";
    ctx.lineWidth = Math.max(2, 3.5 * rs);
    ctx.beginPath();
    lip.forEach(([x, y], i) => (i ? ctx.lineTo(x, y - 1.5 * rs) : ctx.moveTo(x, y - 1.5 * rs)));
    ctx.stroke();
    ctx.strokeStyle = "rgba(210,240,255,0.7)";
    ctx.lineWidth = Math.max(1, 1.3 * rs);
    ctx.beginPath();
    lip.forEach(([x, y], i) => (i ? ctx.lineTo(x, y - 1) : ctx.moveTo(x, y - 1)));
    ctx.stroke();

  }
  // The Strategy overhaul, stage 2 (display only; the kit's variants): a shot that sticks without popping squashes for a
  // moment; the reef rumbles as it shifts down; the warning line flashes once the reef's lowest row is near it.
  const fxm = fxMemory(ctx, "bubble-strategy", state.tick, () => ({ tick: -1, grid: [] as number[], flight: 0, descents: state.descents, stuck: -1, stuckTick: -1000, rumbleTick: -1000 }));
  if (state.tick !== fxm.tick) {
    if (fxm.flight && !state.flightColour && fxm.grid.length) {
      const fresh = state.grid.findIndex((v, i) => v && !fxm.grid[i]);
      if (fresh >= 0) {
        fxm.stuck = fresh;
        fxm.stuckTick = state.tick;
      }
    }
    if (state.descents > fxm.descents) fxm.rumbleTick = state.tick;
    fxm.descents = state.descents;
    fxm.grid = state.grid.slice();
    fxm.flight = state.flightColour;
    fxm.tick = state.tick;
  }
  const rumble = fxAmount(strategyFx("drop"));
  const rumbleAge = state.tick - fxm.rumbleTick;
  const shakeX = state.worldH!==BUB_LAGOON_H && rumble && rumbleAge < 16 && !reducedMotion() ? Math.sin(rumbleAge * 2.4) * 1.5 * rumble * (1 - rumbleAge / 16) * rs : 0;
  const near = bubbleNearLine(state);
  const warnOn = near && (strategyFx("nearMiss") === "reduced" || Math.floor(state.tick / 15) % 2 === 0);

  if (state.danger) {
    const y=Y(state.danger);
    ctx.save();
    const band=ctx.createLinearGradient(0,y,0,y+26*rs);
    band.addColorStop(0,warnOn?"rgba(255,59,92,.46)":"rgba(255,59,92,.18)");
    band.addColorStop(1,"rgba(255,59,92,0)");
    ctx.fillStyle=band;ctx.fillRect(0,y,size.width,26*rs);
    ctx.strokeStyle=warnOn?"#FF8092":"#FF536A";ctx.lineWidth=(near?4:2.5)*rs;
    ctx.setLineDash([10*rs,7*rs]);ctx.lineDashOffset=reducedMotion()?0:-state.tick/4;
    ctx.beginPath();ctx.moveTo(14*rs,y);ctx.lineTo(size.width-14*rs,y);ctx.stroke();
    for(const x of (state.worldH===BUB_LAGOON_H?[30,360]:[7*rs,size.width-7*rs])){
      ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4);ctx.fillStyle="#FF3B5C";ctx.fillRect(-4,-4,8,8);ctx.restore();
    }
    ctx.restore();
  }else {
  // Shooter line, faint (red, flashing, while the reef is close).
  ctx.strokeStyle = warnOn ? "rgba(255,92,80,0.85)" : "rgba(245,197,66,0.28)";
  ctx.setLineDash([6 * rs, 6 * rs]);
  ctx.lineWidth = Math.max(1, 1.5 * rs);
  ctx.beginPath();
  // bubbleRev 8: the deeper reef's line sits just above the gun.
  ctx.moveTo(X(BUB_WALL), Y(bubDangerLine(state)));
  ctx.lineTo(X(BUB_WORLD_W - BUB_WALL), Y(bubDangerLine(state)));
  ctx.stroke();
  ctx.setLineDash([]);

  }
  // bubbleRev 16 (display only, plain until its look is built): each standing root, a coral stem from the ceiling to the bubble it holds.
  if (state.roots) for (const cell of state.roots) drawRoot(ctx, X(bubCellX(0, cell % BUB_COLS)), ceiling, rs);
  // Field.
  const radius = (state.danger ? BUB_R : BUB_R-1) * rs;
  const squash = fxAmount(strategyFx("drop"));
  for (let row = 0; row < bubRowsOf(state.grid); row++) {
    for (let col = 0; col < bubRowCols(row); col++) {
      const index = row * BUB_COLS + col;
      const value = state.grid[index]!;
      if (!value) continue;
      const age = state.tick - fxm.stuckTick;
      if (state.worldH!==BUB_LAGOON_H && index === fxm.stuck && squash && age < 10) {
        // Squashed flat against what it hit, springing back: at most 10 % wider (inside the arcade bounds rule).
        const k = 0.1 * squash * (1 - age / 10);
        const cx = X(bubCellX(row, col)) + shakeX, cy = Y(bubCellY(row, state.descents));
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1 + k, 1 - k);
        blitBubble(ctx, value, 0, 0, radius, dpr);
        ctx.restore();
        continue;
      }
      blitBubble(ctx, value, X(bubCellX(row, col)) + shakeX, Y(bubCellY(row, state.descents)), radius, dpr);
    }
  }
  if (state.roots) for (const cell of state.roots) drawRootCuff(ctx, X(bubCellX(0, cell % BUB_COLS)) + shakeX, Y(bubCellY(0, state.descents)), rs);

  // Pops and drops (presentation memory only).
  const m = memoFor(ctx, state);
  if (state.flightColour) lastFlight = state.flightColour;
  trackRemovals(m, state, lastFlight);
  const now = seaNow();
  const still = reducedMotion();
  m.fx = m.fx.filter((f) => now - f.born < (still ? 160 : 480));
  for (const f of m.fx) {
    const age = (now - f.born) / 1000;
    if (f.kind === 0) {
      const k = age / (still ? 0.16 : 0.48);
      // Symbol drifts up and fades; a stream of tiny bubbles.
      ctx.save();
      ctx.globalAlpha = 1 - k;
      drawCreature(ctx, 'fish', X(f.x), Y(f.y) - (still ? 0 : age * 60 * rs), radius * 0.3);
      ctx.fillStyle = "rgba(230,245,255,0.85)";
      if (!still) {
        for (let i = 0; i < 3; i++) {
          const a = ((f.seed + i * 1301) % 628) / 100;
          ctx.beginPath();
          ctx.arc(
            X(f.x) + Math.cos(a) * radius * (0.3 + k),
            Y(f.y) - age * (70 + i * 14) * rs,
            Math.max(0.8, (1.6 + (i % 2)) * rs),
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
      }
      ctx.restore();
    } else {
      const k = age / (still ? 0.16 : 0.48);
      blitBubble(ctx, f.value, X(f.x), Y(f.y) + (still ? 0 : age * age * 520 * rs), radius, dpr, 1 - k);
    }
  }

  // bubbleRev 2: the special's blast — a ring for the Bomb, a flash along the row for the Torpedo, a sparkle for the Joker.
  if (m.blast) {
    const f = m.blast;
    const age = (now - f.born) / 1000;
    const life = still ? 0.2 : 0.55;
    if (age >= life) m.blast = null;
    else {
      const k = age / life;
      ctx.save();
      ctx.globalAlpha = 1 - k;
      if (f.kind === 2) {
        ctx.strokeStyle = "#FFB347";
        ctx.lineWidth = Math.max(2, 5 * rs * (1 - k));
        if (f.cells) {
          // bubbleRev 11: a ring on each of the bubbles the mine pops (15 Nov 2026), not a ring of cells round it.
          for (const c of f.cells) {
            ctx.beginPath();
            ctx.arc(X(c.x), Y(c.y), (BUB_R + (still ? 2 : k * 6)) * rs, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else {
          ctx.beginPath();
          // bubbleRev 10: the ring reaches out over the mine's second ring (2.4 rows on one ring, 3.6 on two).
          const reach = state.minePops ? 1.2 : 1.2 * (bubBombRadius(state) + 1);
          ctx.arc(X(f.x), Y(f.y), (BUB_R + (still ? 2 : k * reach) * BUB_ROW_H) * rs, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = "rgba(255,240,200,0.5)";
        ctx.beginPath();
        ctx.arc(X(f.x), Y(f.y), BUB_R * rs * (1.2 - k * 0.6), 0, Math.PI * 2);
        ctx.fill();
      } else if (f.kind === 3 && state.lineRev !== undefined) {
        // bubbleRev 4: a burst where the Torpedo stopped (no row flash: it never clears a row).
        ctx.strokeStyle = "#7FE6F5";
        ctx.lineWidth = Math.max(2, 4 * rs * (1 - k));
        ctx.beginPath();
        ctx.arc(X(f.x), Y(f.y), (BUB_R + (still ? 2 : k * 22)) * rs, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "rgba(220,250,255,0.6)";
        ctx.beginPath();
        ctx.arc(X(f.x), Y(f.y), BUB_R * rs * (1 - k * 0.6), 0, Math.PI * 2);
        ctx.fill();
      } else if (f.kind === 3) {
        ctx.fillStyle = "rgba(200,250,255,0.75)";
        const h = BUB_R * 2 * sy * (1 - k * 0.7);
        ctx.fillRect(X(BUB_WALL), Y(f.y) - h / 2, X(BUB_WORLD_W - 2 * BUB_WALL), h);
      } else {
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = Math.max(1.5, 2.5 * rs);
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
          const d = (BUB_R + (still ? 4 : k * 26)) * rs;
          ctx.strokeStyle = BUB_PALETTE[i] ?? "#FFFFFF";
          ctx.beginPath();
          ctx.moveTo(X(f.x) + Math.cos(a) * d * 0.6, Y(f.y) + Math.sin(a) * d * 0.6);
          ctx.lineTo(X(f.x) + Math.cos(a) * d, Y(f.y) + Math.sin(a) * d);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  // Tuning B big-hit burst: see-through bubbles race from the bottom of the
  // screen to the top in about a second, drawn behind the gun and the loaded
  // bubble so the next shot is never covered.
  if (m.rise) {
    const age = (seaNow() - m.rise.born) / 1000;
    if (age > RISE_SECONDS + RISE_STAGGER || age < 0) m.rise = null;
    else {
      ctx.save();
      for (let i = 0; i < RISE_COUNT; i++) {
        const h = (m.rise.seed * 131 + i * 977) % 1000;
        const delay = ((h % 97) / 97) * RISE_STAGGER;
        const k = (age - delay) / RISE_SECONDS;
        if (k <= 0 || k >= 1) continue;
        const r = (3 + (h % 8)) * rs;
        const x = ((i + 0.5) / RISE_COUNT) * size.width + Math.sin(k * 9 + i) * 6 * rs;
        const y = size.height + r - k * (size.height + 2 * r);
        ctx.globalAlpha = 0.6 * Math.min(1, (1 - k) * 3);
        ctx.fillStyle = "rgba(200,236,255,0.14)";
        ctx.strokeStyle = "rgba(225,245,255,0.85)";
        ctx.lineWidth = Math.max(1, 1.4 * rs);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,0.9)";
        ctx.beginPath();
        ctx.arc(x - r * 0.35, y - r * 0.35, Math.max(0.8, r * 0.22), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // bubbleRev 8: floating words over the reef (held still, briefly, under reduced motion).
  if (state.reef && m.notes.length) {
    const life = still ? 0.5 : 0.9;
    m.notes = m.notes.filter((n) => now - n.born < life * 1000);
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `800 ${Math.round(16 * rs)}px Archivo, ui-sans-serif, sans-serif`;
    ctx.lineJoin = "round";
    for (const n of m.notes) {
      const k = (now - n.born) / (life * 1000);
      const y = Y(n.y) - (still || n.held ? 0 : k * 26 * rs);
      ctx.globalAlpha = Math.min(1, (1 - k) * 2.5);
      ctx.strokeStyle = "rgba(4,16,34,0.85)";
      ctx.lineWidth = Math.max(2, 4 * rs);
      ctx.strokeText(n.text, X(n.x), y);
      ctx.fillStyle = n.gold ? SEA_GOLD : "#BFF4FF";
      ctx.fillText(n.text, X(n.x), y);
    }
    ctx.restore();
  }

  // Diver's bubble gun: riveted brass base and the brass cradle ring.
  const gx = X(BUB_SHOOTER_X);
  const gy = Y(BUB_SHOOTER_Y);
  if (state.danger) {
    ctx.save();ctx.translate(gx,gy);ctx.scale(rs,rs);
    powerArc(ctx,state.flightColour?(state.boost??0)+1:0,0);
    ctx.fillStyle="rgba(4,16,28,.65)";ctx.beginPath();ctx.arc(71,12,15,0,7);ctx.fill();ctx.restore();
    const holding=bubNextColour(state,0), next=bubNextColour(state,1);
    if(holding)blitBubble(ctx,holding,gx,gy,radius,dpr,1,loadedHeading(state,holding));
    if(next)blitBubble(ctx,next,gx+71*rs,gy+12*rs,10.5*rs,dpr,1,loadedHeading(state,next));
    if(state.roots)drawSwapSign(ctx,gx+71*rs,gy+34*rs,rs);
  } else {
  ctx.fillStyle = SEA_BRASS_DARK;
  ctx.beginPath();
  ctx.roundRect(gx - 26 * rs, gy + 12 * sy, 52 * rs, 14 * sy, 5 * rs);
  ctx.fill();
  const brass = ctx.createLinearGradient(0, gy + 14 * sy, 0, gy + 23 * sy);
  brass.addColorStop(0, "#F0D58A");
  brass.addColorStop(0.45, SEA_BRASS);
  brass.addColorStop(1, "#9A7A30");
  ctx.fillStyle = brass;
  ctx.beginPath();
  ctx.roundRect(gx - 22 * rs, gy + 14 * sy, 44 * rs, 9 * sy, 4 * rs);
  ctx.fill();
  ctx.fillStyle = SEA_BRASS_DARK;
  for (const dx of [-17, -6, 6, 17]) {
    ctx.beginPath();
    ctx.arc(gx + dx * rs, gy + 18.5 * sy, Math.max(0.8, 1.3 * rs), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = SEA_BRASS_DARK;
  ctx.lineWidth = Math.max(2.5, 4.5 * rs);
  ctx.beginPath();
  ctx.arc(gx, gy, (BUB_R + 2) * rs, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.strokeStyle = SEA_BRASS;
  ctx.lineWidth = Math.max(1.5, 3 * rs);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,240,200,0.6)";
  ctx.lineWidth = Math.max(0.6, rs);
  ctx.beginPath();
  ctx.arc(gx, gy, (BUB_R + 1) * rs, Math.PI * 0.3, Math.PI * 0.7);
  ctx.stroke();
  const holding = bubNextColour(state, 0);
  if (holding) blitBubble(ctx, holding, gx, gy, radius, dpr, 1, loadedHeading(state, holding));

  // Loaded queue: the next three in a brass magazine beside the gun.
  const qy = gy + 19 * sy;
  ctx.fillStyle = "rgba(10,30,52,0.7)";
  ctx.beginPath();
  ctx.roundRect(gx + 30 * rs, qy - 9 * rs, 68 * rs, 18 * rs, 9 * rs);
  ctx.fill();
  ctx.strokeStyle = SEA_BRASS;
  ctx.lineWidth = Math.max(1, 1.5 * rs);
  ctx.stroke();
  ctx.fillStyle = "rgba(200,235,255,0.14)";
  ctx.beginPath();
  ctx.roundRect(gx + 34 * rs, qy - 7 * rs, 60 * rs, 5 * rs, 2.5 * rs);
  ctx.fill();
  for (let ahead = 1; ahead <= 3; ahead++) {
    const value = bubNextColour(state, ahead);
    if (value) blitBubble(ctx, value, gx + (30 + ahead * 20 - 6) * rs, qy, 8 * rs, dpr, 1, loadedHeading(state, value));
  }

  }
  // bubbleRev 4: the Torpedo's wake (a fading trail of fizz along the path it drilled), then the
  // Torpedo itself turned to the way it travels.
  const drillingNow = state.lineRev !== undefined && state.flightColour === BUB_LINE;
  if (drillingNow && m.wake.length > 1) {
    ctx.save();
    ctx.lineCap = "round";
    for (let i = 1; i < m.wake.length; i++) {
      const a = m.wake[i - 1]!;
      const b = m.wake[i]!;
      const k = i / m.wake.length;
      ctx.strokeStyle = `rgba(190,245,255,${(0.5 * k).toFixed(3)})`;
      ctx.lineWidth = Math.max(1, (3 + 7 * k) * rs);
      ctx.beginPath();
      ctx.moveTo(X(a.x), Y(a.y));
      ctx.lineTo(X(b.x), Y(b.y));
      ctx.stroke();
    }
    if (!still) {
      ctx.fillStyle = "rgba(230,250,255,0.7)";
      for (let i = 0; i < m.wake.length; i += 3) {
        const p = m.wake[i]!;
        const wob = (((i * 7919 + state.tick) % 9) - 4) * 0.8;
        ctx.beginPath();
        ctx.arc(X(p.x) + wob * rs, Y(p.y), Math.max(0.8, (1 + (i % 2)) * rs), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  if (state.flightColour) {
    // The Strategy overhaul, stage 2 (display only): a faint trail behind the shot in flight, from this canvas's own
    // memory of where the sim's shot has been (reset each shot), so a bank shot's bounce reads.
    if (!reducedMotion() && !arcadeReducedEffects()) {
      const key = ctx.canvas as object;
      let t = shotTrails.get(key);
      if (!t || t.shots !== state.shots || state.tick < t.tick) t = { shots: state.shots, tick: -1, pts: [] };
      if (state.tick !== t.tick) {
        t.pts.push({ x: state.x / 256, y: state.y / 256 });
        if (t.pts.length > 14) t.pts.shift();
        t.tick = state.tick;
      }
      shotTrails.set(key, t);
      ctx.save();
      ctx.fillStyle = "#FFFFFF";
      for (let i = 0; i < t.pts.length - 1; i++) {
        const p = t.pts[i]!;
        const k = (i + 1) / t.pts.length;
        ctx.globalAlpha = 0.22 * k;
        ctx.beginPath();
        ctx.arc(X(p.x), Y(p.y), Math.max(1, radius * 0.32 * k), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    const heading = drillingNow ? Math.atan2(state.vy * sy, state.vx * sx) : undefined;
    blitBubble(ctx, state.flightColour, X(state.x / 256), Y(state.y / 256), radius, dpr, 1, heading);
  }

  // HUD on the rock (3 Nov 2026 polish, display only): the shared pills, "Popped n" the main count top left; bubbleRev 8+
  // adds the treasure tally top right and, under "Popped", the pop streak once it is a combo (a gold pill).
  const pillH = 26 * rs;
  if(state.danger){
    if(state.worldH!==BUB_LAGOON_H) strategyStats(ctx,size.width,[["Bubbles",`${bubStdCleared(state)} / ${state.startCount}`],["Treasure",`${state.chests??0} / ${BUB_V8_CHESTS}`]]);
  }else{
  successHud(ctx,'bubble',state.tick,X(10),Y(6),()=>{drawHudPill(ctx, X(10), Y(6), "Popped", String(state.popped), { h: pillH });});
  if (state.reef) {
    drawChestTally(ctx, state, X(BUB_WORLD_W - 10), Y(6), pillH, rs, dpr);
    if ((state.streak ?? 0) >= 2) drawHudPill(ctx, X(10), Y(6) + pillH + HUD_PILL_GAP * rs, "Combo", `×${state.streak}`, { h: 22 * rs, gold: true });
  }
  }
  const pop=m.fx[m.fx.length-1];
  successFrame(ctx,{id:'bubble',tick:state.tick,count:state.popped,colour:SEA_GOLD,width:size.width,height:size.height,point:{x:X(pop?.x??BUB_SHOOTER_X),y:Y(pop?.y??BUB_TOP),shape:'fish'},hud:{x:X(14),y:Y(8),text:`Popped ${state.popped}`}});
  successFrame(ctx,{id:'bubble-drop',tick:state.tick,count:Math.floor(state.dropped/5),colour:SEA_TEXT,width:size.width,height:size.height,point:{x:X(pop?.x??BUB_SHOOTER_X),y:Y(pop?.y??BUB_TOP),shape:'bubble'}});
  ctx.fillStyle = SEA_TEXT;
  ctx.restore();
}

/** Faint dotted bubble trail for the current aim; same path maths the stage used. */
export function drawBubbleAimTrail(
  ctx: CanvasRenderingContext2D,
  size: CanvasSize,
  shot: { vx: number; vy: number; fast?: number } | null,
  state: BubState,
): void {
  if (state.roots) return drawReefAim(ctx, size, shot, state);
  if (!shot || state.flightColour !== 0) return;
  const lagoon=state.worldH===BUB_LAGOON_H;
  if (lagoon) {
    ctx.save();lagoonCamera(ctx,size);
    size={width:BUB_WORLD_W,height:BUB_LAGOON_H};
  }
  // bubbleRev 12: the fast-shot level (0–2) the drag would send, shown as chevrons over the gun and a warmer trail.
  const fast = Math.max(0, Math.min(2, shot.fast ?? 0));
  const BUB_WORLD_H = bubWorldH(state);
  const BUB_SHOOTER_Y = bubShooterY(state);
  const sx = size.width / BUB_WORLD_W;
  const sy = size.height / BUB_WORLD_H;
  const rs = Math.min(sx, sy);
  const left = BUB_WALL + BUB_R;
  const right = BUB_WORLD_W - BUB_WALL - BUB_R;
  let x = BUB_SHOOTER_X;
  let y = BUB_SHOOTER_Y;
  let vx = shot.vx / 64;
  const vy = shot.vy / 64;
  let travelled = 0;
  let next = 10;
  ctx.save();
  ctx.fillStyle = fast === 0 ? "rgba(225,242,255,0.5)" : fast === 1 ? "rgba(255,226,160,0.6)" : "rgba(255,196,110,0.72)";
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = Math.max(0.8, rs);
  const stepLen = Math.hypot(vx, vy);
  if(state.danger){
    ctx.save();ctx.translate(x*sx,y*sy);ctx.scale(rs,rs);
    powerArc(ctx,fast+1,.5);
    ctx.fillStyle=STEP_COL[fast]!;ctx.textAlign="center";ctx.font="800 16px Archivo,sans-serif";
    const speed = fast ? `Fast ×${fast + 1}` : "Normal";
    // Keep the small multiplier legible against foreground plants in the intro.
    ctx.lineJoin = "round";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(4,16,34,0.85)";
    ctx.strokeText(speed, LAGOON_SPEED_X, 5);
    ctx.fillText(speed, LAGOON_SPEED_X, 5);
    ctx.restore();
    const value=bubNextColour(state,0);
    if(value)blitBubble(ctx,value,x*sx,y*sy,BUB_R*rs,seaDeviceScale(ctx),1,loadedHeading(state,value));
  }else if (fast > 0) drawFastChevrons(ctx, BUB_SHOOTER_X * sx, (BUB_SHOOTER_Y - BUB_R - 12) * sy, rs, fast);
  // Levels (stage 3, display only): the trail's reach. Normal (no `trail`) draws it as before; Easy shows two bounces,
  // Hard one (each ends where the shot next meets a wall), Expert a short trail from the gun.
  const reach = state.trail;
  let bounces = 0;
  for (let i = 0; i < 160 && y > 0; i++) {
    x += vx;
    y += vy;
    if (x < left) {
      x = left + (left - x);
      vx = -vx;
      bounces++;
    } else if (x > right) {
      x = right - (x - right);
      vx = -vx;
      bounces++;
    }
    if (reach !== undefined && reach > 0 && bounces > reach) break;
    if (reach === 0 && travelled >= BUB_SHORT_TRAIL_PX) break;
    travelled += stepLen;
    if (lagoon && y <= bubCellY(0, state.descents)) break;
    if(state.danger && (y<BUB_TOP || travelled<32))continue;
    if (travelled >= next) {
      next += 11;
      const r = Math.max(1.2, (2.6 - i * 0.004) * rs);
      ctx.beginPath();
      ctx.arc(x * sx, y * sy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  if (state.roots) drawForecast(ctx, state, shot, sx, sy, rs);
  ctx.restore();
  if(lagoon)ctx.restore();
}

/** bubbleRev 16: a coral root in the rock, its foot on the ceiling line above the bubble it holds. */
function drawRoot(ctx: CanvasRenderingContext2D, x: number, ceiling: number, rs: number): void {
  ctx.save();
  ctx.lineCap = "round";
  for (const [colour, width] of [["#5A1F2E", 11], ["#FF8E7A", 6]] as const) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width * rs;
    ctx.beginPath();
    ctx.moveTo(x, ceiling - 3 * rs);
    ctx.lineTo(x, ceiling - 22 * rs);
    ctx.moveTo(x, ceiling - 10 * rs);
    ctx.lineTo(x - 10 * rs, ceiling - 19 * rs);
    ctx.moveTo(x, ceiling - 10 * rs);
    ctx.lineTo(x + 10 * rs, ceiling - 19 * rs);
    ctx.stroke();
  }
  ctx.restore();
}

/** bubbleRev 16: the root's grip on the bubble it holds, inside the bubble's own edge (the score chips cover the stem). */
function drawRootCuff(ctx: CanvasRenderingContext2D, x: number, y: number, rs: number): void {
  ctx.save();
  ctx.lineCap = "round";
  for (const [colour, width] of [["#5A1F2E", 7], ["#FF8E7A", 4]] as const) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width * rs;
    ctx.beginPath();
    ctx.arc(x, y, (BUB_R - 4) * rs, Math.PI * 1.02, Math.PI * 1.98);
    ctx.stroke();
  }
  ctx.restore();
}

/** bubbleRev 16: two arrows under the next bubble: tap to swap it with the loaded one. */
function drawSwapSign(ctx: CanvasRenderingContext2D, x: number, y: number, rs: number): void {
  ctx.save();
  ctx.strokeStyle = "#DCECF5";
  ctx.lineWidth = 2 * rs;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const side of [-1, 1]) {
    const at = y + side * 3.5 * rs;
    ctx.beginPath();
    ctx.moveTo(x - side * 9 * rs, at);
    ctx.lineTo(x + side * 9 * rs, at);
    ctx.lineTo(x + side * 5 * rs, at - 3.5 * rs);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * bubbleRev 16: when the aimed shot would pop, the bubbles that pop (a white ring) and the part of the reef that falls
 * with them (a gold ring), and the count beside the gun. The sim's own landing (bubV16Forecast), read only.
 */
function drawForecast(ctx: CanvasRenderingContext2D, state: BubState, shot: { vx: number; vy: number }, sx: number, sy: number, rs: number): void {
  const out = bubV16Forecast(state, shot.vx, shot.vy);
  if (!out || !out.popped.length) return;
  const ring = (cell: number, colour: string) => {
    const row = Math.floor(cell / BUB_COLS);
    ctx.strokeStyle = colour;
    ctx.beginPath();
    ctx.arc(bubCellX(row, cell % BUB_COLS) * sx, bubCellY(row, state.descents) * sy, (BUB_R - 2) * rs, 0, Math.PI * 2);
    ctx.stroke();
  };
  ctx.save();
  ctx.lineWidth = 2.5 * rs;
  for (const cell of out.fallen) ring(cell, "rgba(255,212,94,0.85)");
  for (const cell of out.popped) ring(cell, "rgba(255,255,255,0.9)");
  ctx.font = `800 ${Math.round(14 * rs)}px Archivo,sans-serif`;
  ctx.textAlign = "center";
  ctx.lineJoin = "round";
  ctx.lineWidth = 4 * rs;
  ctx.strokeStyle = "rgba(4,16,34,0.85)";
  ctx.fillStyle = "#FFFFFF";
  const words = `${out.popped.length} pop${out.fallen.length ? ` · ${out.fallen.length} fall` : ""}`;
  ctx.strokeText(words, (BUB_SHOOTER_X + LAGOON_SPEED_X) * sx, (bubShooterY(state) + 25) * sy);
  ctx.fillText(words, (BUB_SHOOTER_X + LAGOON_SPEED_X) * sx, (bubShooterY(state) + 25) * sy);
  ctx.restore();
}

/** bubbleRev 12: one champagne-gold chevron per fast-shot level, stacked over the gun (display only). */
function drawFastChevrons(ctx: CanvasRenderingContext2D, cx: number, cy: number, rs: number, level: number): void {
  ctx.save();
  ctx.strokeStyle = "#F2D48A";
  ctx.lineWidth = Math.max(2, 3 * rs);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let k = 0; k < level; k++) {
    const y = cy - k * 9 * rs;
    ctx.beginPath();
    ctx.moveTo(cx - 9 * rs, y + 5 * rs);
    ctx.lineTo(cx, y - 2 * rs);
    ctx.lineTo(cx + 9 * rs, y + 5 * rs);
    ctx.stroke();
  }
  ctx.restore();
}

export const bubbleArtGame = { ...bubbleGame, draw: drawBubbleArt };

  const STEP_COL = ["#22E4FF", "#E2C07A", "#FFD45E"];
function powerArc(ctx: CanvasRenderingContext2D, step: number, glow: number) {
  const GUN = { x: 0, y: 0 },
    D = 34,
    reduced = reducedMotion();
  ctx.save();
  const { x, y } = GUN,
    R = D * 1.48;
  /* the power arc: three steps over the barrel, filling as the drag lengthens */
  const a0 = Math.PI * 1.08,
    a1 = Math.PI * 1.92,
    gap = 0.06,
    span = (a1 - a0 - gap * 2) / 3;
  for (let i = 0; i < 3; i++) {
    const s = a0 + i * (span + gap),
      on = step > i;
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(4,16,28,0.75)";
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.arc(x, y, R, s, s + span);
    ctx.stroke();
    if (on) {
      ctx.save();
      if (i === 2 && !reduced) {
        ctx.shadowColor = STEP_COL[2]!;
        ctx.shadowBlur = 12 + 6 * glow;
      }
      ctx.strokeStyle = STEP_COL[i]!;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(x, y, R, s, s + span);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.strokeStyle = "rgba(180,210,230,0.28)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, R, s, s + span);
      ctx.stroke();
    }
  }
  /* step labels at the arc's ends and middle */
  ctx.font = "800 13px Archivo, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ["1×", "2×", "3×"].forEach((l, i) => {
    const a = a0 + i * (span + gap) + span / 2,
      lx = x + Math.cos(a) * (R + 17),
      ly = y + Math.sin(a) * (R + 17);
    ctx.fillStyle = step > i ? STEP_COL[i]! : "rgba(200,220,235,0.55)";
    ctx.fillText(l, lx, ly);
  });
  /* the launcher: a brass ring in a shell cradle */
  const sh = ctx.createRadialGradient(x - 6, y - 8, 2, x, y, D * 0.95);
  sh.addColorStop(0, "#f4d9a4");
  sh.addColorStop(0.6, "#b88a45");
  sh.addColorStop(1, "#5c3e18");
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.arc(x, y, D * 0.91, 0, 7);
  ctx.fill();
  ctx.fillStyle = "#0a2236";
  ctx.beginPath();
  ctx.arc(x, y, D * 0.62, 0, 7);
  ctx.fill();
  ctx.restore();
}
function openChest(ctx: CanvasRenderingContext2D, x: number, y: number, z: number, open: number, glow: number) {
  const w = z * 1.0,
    h = z * 0.58;
  ctx.save();
  ctx.translate(x, y);
  if (glow > 0) {
    // light pouring up out of the open chest
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const bm = ctx.createLinearGradient(0, -h * 0.2, 0, -z * 2.6);
    bm.addColorStop(0, `rgba(255,226,141,${0.74 * glow})`);
    bm.addColorStop(1, "rgba(255,220,120,0)");
    ctx.fillStyle = bm;
    ctx.beginPath();
    ctx.moveTo(-w * 0.42, -h * 0.15);
    ctx.lineTo(w * 0.42, -h * 0.15);
    ctx.lineTo(w * 0.95, -z * 2.6);
    ctx.lineTo(-w * 0.95, -z * 2.6);
    ctx.fill();
    ctx.restore();
  }
  /* the box */
  const wood = ctx.createLinearGradient(0, -h * 0.2, 0, h * 0.6);
  wood.addColorStop(0, "#9a5a2a");
  wood.addColorStop(1, "#5a2f14");
  ctx.fillStyle = wood;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h * 0.15, w, h * 0.75, 4);
  ctx.fill();
  if (open > 0) {
    const inner = ctx.createLinearGradient(0, -h * 0.2, 0, h * 0.1);
    inner.addColorStop(0, "#fff1b0");
    inner.addColorStop(1, "#e0a23a");
    ctx.fillStyle = inner;
    ctx.fillRect(-w * 0.44, -h * 0.17, w * 0.88, h * 0.16 * open + 2);
  }
  ctx.fillStyle = "#e8b54a";
  ctx.fillRect(-w / 2, h * 0.12, w, h * 0.09);
  ctx.fillRect(-w * 0.3, -h * 0.15, w * 0.08, h * 0.75);
  ctx.fillRect(w * 0.22, -h * 0.15, w * 0.08, h * 0.75);
  /* the lid, hinged at the back */
  if (open > 0) {
    // a heap of gold showing inside
    for (let i = 0; i < 7; i++) {
      const cx = -w * 0.33 + i * w * 0.11,
        cy = -h * 0.2 - Math.sin(i * 1.3) * 3 * open;
      const g2 = ctx.createRadialGradient(cx - 1, cy - 1, 0, cx, cy, 5);
      g2.addColorStop(0, "#fff4c4");
      g2.addColorStop(1, "#d79a26");
      ctx.fillStyle = g2;
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, 7);
      ctx.fill();
    }
  }
  ctx.save();
  ctx.translate(-w * 0.04 * open, -h * 0.15 - h * 0.5 * open);
  ctx.rotate(-0.38 * open);
  const lid = ctx.createLinearGradient(0, -h * 0.5, 0, 0);
  lid.addColorStop(0, "#b8723a");
  lid.addColorStop(1, "#6e3a18");
  ctx.fillStyle = lid;
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0);
  ctx.lineTo(-w / 2, -h * 0.28);
  ctx.quadraticCurveTo(0, -h * 0.62, w / 2, -h * 0.28);
  ctx.lineTo(w / 2, 0);
  ctx.fill();
  ctx.fillStyle = "#e8b54a";
  ctx.fillRect(-w * 0.3, -h * 0.5, w * 0.08, h * 0.5);
  ctx.fillRect(w * 0.22, -h * 0.5, w * 0.08, h * 0.5);
  ctx.restore();
  ctx.fillStyle = "#ffd76a";
  ctx.beginPath();
  ctx.roundRect(-w * 0.07, -h * 0.2, w * 0.14, h * 0.2, 2);
  ctx.fill();
  ctx.restore();
}
