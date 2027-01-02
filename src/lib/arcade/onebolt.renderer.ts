/**
 * One Bolt's picture (boltRev 1, 27 Dec 2026; display only), after the signed mockup (draft PR 1005; the models and how they
 * are baked: docs/design/new-games-dec27/). The hall, the robots, the domes and the posts are renders of the mockup's own
 * models, in steel grey and electric yellow (Joe, 27 Dec 2026: each new game its own colours), at the sim's own sizes; the bolt, its line and its light are drawn here from the state. It never writes to the sim.
 *
 * No marks inside a coloured piece; with Increase Contrast on, a robot still to wire wears a ring, a wired one a dot.
 */
import { prefersMoreContrast } from "@/lib/motion";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";
import type { RoundOutcome } from "@/lib/roundEnd/types";
import { actionImage, clamp01, preloadActionArt, ramp } from "./actionArt";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { withArcadeFx, type ArcadeFxSpec } from "./arcadeFx.renderer";
import { reducedMotion } from "./art.renderer";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import { hudInWorld, noteHud } from "./hudPlacement";
import { blast, boltPts, haloRing, lit, litGlow, litInk, litRand, neon, smokePuff, sparkle, tailLight } from "./litKit.renderer";
import { BOLT_REV, obAim, OB_BLOW_EVERY, OB_BOLT_R, OB_BOT_R, OB_CHARGE, OB_DOME_R, OB_EV, OB_H, OB_POST_R, OB_START_X, OB_START_Y, OB_W, obBotX, obHall, oneboltGameFor, obStriking, obSteelAt, type ObHall, type ObState } from "./onebolt";

type Ctx = CanvasRenderingContext2D;
export const ONEBOLT_BG = "#151617";
const FONT = "Archivo, system-ui, sans-serif";
/** Electric yellow: a wired robot and the line through them all. */
const LIVE = "#ffdf1a";
const GOLD = "#ffd45e";
const RED = "#ff2f4a";
const HAZARD = "#ffc400";
/** The hall's picture covers this much of the world and past it (px): x, y, w, h. */
const PLATE = [-100, -20, 590, 860] as const;
/** The kit's places: x, y, the cell's size, and its size in the world (px). */
const KIT = { bot: [0, 0, 168, 56], on: [168, 0, 168, 56], dome: [336, 0, 192, 64], ring: [528, 0, 192, 64], steel: [720, 0, 192, 64], post: [912, 0, 132, 44] } as const;

export const ONEBOLT_WIN_MS = 3400;
export const ONEBOLT_LOSS_MS = 2800;

function cell(c: Ctx, k: keyof typeof KIT, x: number, y: number, turn = 0, size = 1): boolean {
  const img = actionImage("onebolt/kit");
  if (!img) return false;
  const [sx, sy, s, w] = KIT[k];
  const z = w * size;
  if (!turn) {
    c.drawImage(img, sx, sy, s, s, x - z / 2, y - z / 2, z, z);
    return true;
  }
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.drawImage(img, sx, sy, s, s, -z / 2, -z / 2, z, z);
  c.restore();
  return true;
}

const disc = (c: Ctx, x: number, y: number, r: number, fill: string, edge: string) => {
  c.beginPath();
  c.arc(x, y, r, 0, 6.2832);
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = edge;
  c.lineWidth = 2;
  c.stroke();
};

/** The floor, in the world's px (`red`: 0 to 1, the lamps gone red). */
function floor(c: Ctx, red = 0): void {
  const img = actionImage("onebolt/hall");
  if (img) c.drawImage(img, ...PLATE);
  else {
    c.fillStyle = "#54585d";
    c.fillRect(6, 34, 378, 680);
    c.strokeStyle = "#ffd400";
    c.lineWidth = 2;
    c.strokeRect(5, 33, 380, 682);
  }
  if (red > 0.01) {
    const was = c.globalAlpha;
    const alt = actionImage("onebolt/hallred");
    c.globalAlpha = was * red;
    if (alt) c.drawImage(alt, ...PLATE);
    c.globalAlpha = was;
  }
}

/** The hall past the world's edges, out to the screen's (ArcadeArenaSlot's scene). */
export function oneboltScene(c: Ctx, view: ArenaSceneView): void {
  c.fillStyle = ONEBOLT_BG;
  c.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
  floor(c);
  // Past the picture (a computer's wide screen): its own dark.
  const [x, , w] = PLATE;
  for (const [edge, dir] of [[x, 1], [x + w, -1]] as const) {
    const g = c.createLinearGradient(edge, 0, edge + dir * 70, 0);
    g.addColorStop(0, ONEBOLT_BG);
    g.addColorStop(1, "rgba(21,22,23,0)");
    c.fillStyle = g;
    c.fillRect(Math.min(edge, edge + dir * 70), view.top, 70, view.bottom - view.top);
  }
}
/** The scene is painted again when its picture arrives. */
export const oneboltSceneKey = (): string => (actionImage("onebolt/hall") ? "1" : "0");

interface Look {
  t: number;
  low: boolean;
  still: boolean;
  /** The finish: how far, and which. */
  end: { p: number; win: boolean } | null;
}

/** A robot (whole px): red until it is wired, then yellow with sparks round it. */
function robot(c: Ctx, x: number, y: number, on: boolean, turn: number, at: Look, k: number): void {
  if (!cell(c, on ? "on" : "bot", x, y, turn)) disc(c, x, y, OB_BOT_R, on ? "#8a6a00" : "#8c1722", on ? "#fff3a0" : "#ff8a90");
  litGlow(c, x, y, on ? 52 : 38, on ? "#ffa800" : RED, on ? 0.72 : 0.4);
  if (on && !at.low) {
    const r = litRand(k * 31 + Math.trunc(at.t / 5));
    lit(c, () => {
      for (let q = 0; q < 2; q++) {
        const a = r() * 6.28;
        const d = 19 + r() * 7;
        neon(c, boltPts(r, x + Math.cos(a) * d, y + Math.sin(a) * d, x + Math.cos(a + 1.3) * d, y + Math.sin(a + 1.3) * d, 0.3, 3), 0.8, "#ffe94a", 0.85);
      }
    });
  }
}

function things(c: Ctx, s: ObState, hall: ObHall, at: Look, gone: (order: number) => boolean): void {
  const bx = s.x / 256;
  const by = s.y / 256;
  for (const p of hall.posts) {
    if (!cell(c, "post", p.x, p.y)) disc(c, p.x, p.y, OB_POST_R, "#1b1c1e", "#ffc400");
    litGlow(c, p.x, p.y, 32, HAZARD, 0.22);
  }
  hall.bots.forEach((b, i) => {
    const order = s.wired.indexOf(i);
    const on = order >= 0;
    if (on && gone(order)) return;
    const clock = on ? s.wiredAt[order]! : s.ht;
    const x = obBotX(b, clock) / 256;
    if (b.amp && !on) {
      // Its beat, in small floor lamps.
      c.fillStyle = "rgba(255,60,70,.6)";
      for (let q = -2; q <= 2; q++) c.fillRect(b.x + (q * b.amp) / 2 - 1.5, b.y + 24, 3, 3);
    }
    robot(c, x, b.y, on, Math.atan2(by - b.y, bx - x) + Math.PI / 2, at, i);
    if (b.dome) {
      if (on) cell(c, "ring", x, b.y);
      else {
        if (!cell(c, "dome", x, b.y)) disc(c, x, b.y, OB_DOME_R, "rgba(235,245,245,.2)", "#f4fbff");
        const steel = obSteelAt(b, s.ht);
        if (steel >= 0) {
          const a = (steel * 6.2832) / 65536;
          if (!cell(c, "steel", x, b.y, a)) {
            c.beginPath();
            c.arc(x, b.y, OB_DOME_R - 2, a - 1.5708, a + 1.5708);
            c.strokeStyle = "#e4e7ea";
            c.lineWidth = 7;
            c.stroke();
          }
          // The glass side, lit: where a strike gets in.
          lit(c, () => {
            c.beginPath();
            c.arc(x, b.y, OB_DOME_R, a + 1.72, a + 4.56);
            c.strokeStyle = litInk("#ffffff", 0.8);
            c.lineWidth = 2.4;
            c.stroke();
          });
        }
        litGlow(c, x, b.y, 40, "#eaf6ff", 0.2);
      }
    }
    if (prefersMoreContrast()) {
      c.beginPath();
      if (on) {
        c.arc(x, b.y, 5, 0, 6.2832);
        c.fillStyle = "#ffffff";
        c.fill();
      } else {
        c.arc(x, b.y, OB_BOT_R + 1, 0, 6.2832);
        c.strokeStyle = "#ffffff";
        c.lineWidth = 2;
        c.stroke();
      }
    }
  });
}

/** The line through every robot wired so far. */
function chain(c: Ctx, s: ObState, hall: ObHall, at: Look, width: number, k: number, from = 0): void {
  if (s.wired.length - from < 2) return;
  const r = litRand(Math.trunc(at.t / 6) + 5);
  const p = s.wired.map((i, q) => [obBotX(hall.bots[i]!, s.wiredAt[q]!) / 256, hall.bots[i]!.y] as const);
  lit(c, () => {
    for (let q = from + 1; q < p.length; q++) neon(c, boltPts(r, p[q - 1]![0], p[q - 1]![1], p[q]![0], p[q]![1], width > 2 ? 0.14 : 0.09, 5), width, LIVE, k, "#ffffff", at.low);
  });
}

/** The bolt's tail, its head and the charge round it. */
function bolt(c: Ctx, s: ObState, at: Look, dead: number): void {
  const x = s.x / 256;
  const y = s.y / 256;
  const live = 1 - dead;
  const pts: [number, number][] = [];
  for (let q = 0; q < s.tail.length; q += 2) pts.push([s.tail[q]!, s.tail[q + 1]!]);
  const r = litRand(Math.trunc(at.t / 3) + 11);
  if (pts.length > 3) {
    lit(c, () => {
      tailLight(c, pts, 24, dead ? "#77736a" : "#ffb300", dead ? 0.7 * live : 0.95, at.low);
      tailLight(c, pts, 11, dead ? "#b5b0a2" : "#fff07a", dead ? live : 1, at.low);
      if (dead || at.low) return;
      // Loose lightning along it, further out the older it is.
      for (let e = 0; e < 2; e++) {
        const j = pts.filter((_, k) => k % 7 === 0 || k === pts.length - 1).map((q, k, a): [number, number] => {
          const z = k === a.length - 1 ? 0 : 1 + (1 - k / a.length) * 2;
          return [q[0] + (r() - 0.5) * 12 * z, q[1] + (r() - 0.5) * 12 * z];
        });
        if (j.length > 1) neon(c, j, e ? 0.9 : 1.8, GOLD, e ? 0.5 : 0.85);
      }
    });
  }
  if (dead) return;
  const strike = obStriking(s);
  litGlow(c, x, y, 230, "#ffb000", 0.2);
  litGlow(c, x, y, strike ? 84 : 70, "#ffa800", 0.95);
  litGlow(c, x, y, 26, "#ffffff", 1, 1.5);
  lit(c, () => sparkle(c, r, x, y, at.low ? 8 : 26, strike ? 60 : 38, "#ffe6a0", 1.4));
  c.beginPath();
  c.arc(x, y, OB_BOLT_R, 0, 6.2832);
  c.fillStyle = "#ffffff";
  c.fill();
  const left = clamp01(s.charge / OB_CHARGE);
  c.lineCap = "round";
  c.beginPath();
  c.arc(x, y, 21, -1.571, -1.571 + 6.283 * Math.max(0.02, left));
  c.strokeStyle = "rgba(14,15,16,.6)";
  c.lineWidth = 4.2;
  c.stroke();
  c.strokeStyle = left < 0.3 ? "#ff7a86" : "#ffe9a8";
  c.lineWidth = 2.2;
  c.stroke();
}

/**
 * boltRev 2: the line still to fly, bright from the bolt to the fingertip, and the arrow a strike would leave its end on. The arrow
 * is the sim's own aim (obAim), so what it points at is what a lift hits.
 */
function drawnLine(c: Ctx, s: ObState, at: Look): void {
  const way = s.way!;
  const x = s.x / 256;
  const y = s.y / 256;
  if (way.length) {
    c.save();
    c.lineCap = "round";
    c.lineJoin = "round";
    const trace = () => {
      c.beginPath();
      c.moveTo(x, y);
      for (let q = 0; q < way.length; q += 2) c.lineTo(way[q]!, way[q + 1]!);
      c.stroke();
    };
    c.strokeStyle = "rgba(12,13,14,.55)";
    c.lineWidth = 9;
    trace();
    lit(c, () => {
      c.strokeStyle = litInk("#ffb300", 0.45);
      c.lineWidth = 8;
      trace();
    });
    c.strokeStyle = "#fff6c4";
    c.lineWidth = 3.2;
    trace();
    c.restore();
  }
  const ex = way.length ? way[way.length - 2]! : x;
  const ey = way.length ? way[way.length - 1]! : y;
  if (s.held) {
    // The fingertip covers the end of a short stroke. Keep a sight around
    // the actual queued tip, including when the bolt has caught up.
    c.save();
    c.translate(ex, ey);
    c.beginPath();
    for (let i = 0; i < 4; i++) {
      c.moveTo(25, -6);
      c.lineTo(25, 6);
      c.rotate(Math.PI / 2);
    }
    c.lineCap = "round";
    c.lineWidth = 5;
    c.strokeStyle = "#241A10";
    c.stroke();
    c.lineWidth = 2.5;
    c.strokeStyle = "#FFF6C4";
    c.stroke();
    c.restore();
  }
  if (!s.held && !way.length) return;
  const a = (obAim(s, ex, ey) * 6.2832) / 65536;
  const reach = Math.max(74, s.lv.aim);
  c.save();
  c.translate(ex, ey);
  c.rotate(a);
  c.lineCap = "round";
  c.lineWidth = 2.8;
  c.setLineDash([3, 9]);
  c.strokeStyle = "rgba(255,240,196,.85)";
  c.beginPath();
  c.moveTo(24, 0);
  c.lineTo(reach - 10, 0);
  c.stroke();
  c.setLineDash([]);
  c.beginPath();
  c.moveTo(reach - 11, -6);
  c.lineTo(reach, 0);
  c.lineTo(reach - 11, 6);
  c.stroke();
  c.restore();
}

/** Stuck beside a dome it has bounced off without a strike: how glass breaks. */
function glassHint(c: Ctx, s: ObState): void {
  if (s.domes) return;
  const e = s.ev.filter((q) => q.k === OB_EV.glass).at(-1);
  if (!e || s.tick - e.t > 110) return;
  c.save();
  c.font = `800 16px ${FONT}`;
  c.textAlign = "center";
  c.lineJoin = "round";
  c.lineWidth = 5;
  c.strokeStyle = "rgba(10,10,11,.85)";
  c.fillStyle = "#ffffff";
  c.globalAlpha *= Math.min(1, (110 - (s.tick - e.t)) / 20);
  const x = Math.max(92, Math.min(OB_W - 92, e.x));
  const y = e.y < 130 ? e.y + 62 : e.y - 48;
  c.strokeText("Let go to break glass", x, y);
  c.fillText("Let go to break glass", x, y);
  c.restore();
}

/** Where a strike would go now (Easy and Normal). */
function aimLine(c: Ctx, s: ObState): void {
  if (!s.lv.aim || !s.go || !s.held) return;
  const a = (s.a * 6.2832) / 65536;
  const x = s.x / 256;
  const y = s.y / 256;
  c.save();
  c.setLineDash([2, 9]);
  c.lineCap = "round";
  c.lineWidth = 2.6;
  const g = c.createLinearGradient(x, y, x + Math.cos(a) * s.lv.aim, y + Math.sin(a) * s.lv.aim);
  g.addColorStop(0, "rgba(255,240,196,.9)");
  g.addColorStop(1, "rgba(255,240,196,0)");
  c.strokeStyle = g;
  c.beginPath();
  c.moveTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26);
  c.lineTo(x + Math.cos(a) * s.lv.aim, y + Math.sin(a) * s.lv.aim);
  c.stroke();
  c.restore();
}

/** The bolt waiting at the foot of the hall. */
function waiting(c: Ctx, s: ObState, at: Look): void {
  const x = OB_START_X;
  const y = OB_START_Y;
  const beat = at.still ? 0.5 : 0.5 + 0.5 * Math.sin(at.t / 9);
  const r = litRand(Math.trunc(at.t / 5) + 2);
  litGlow(c, x, y, 66 + beat * 10, "#ffb52e", 0.75);
  litGlow(c, x, y, 24, "#ffffff", 1, 1.5);
  lit(c, () => {
    sparkle(c, r, x, y, at.low ? 5 : 12, 30, "#ffe6a0", 1.3);
    haloRing(c, x, y, 19 + beat * 7, 1.1, GOLD, 0.8 - beat * 0.4);
  });
  disc(c, x, y, OB_BOLT_R, "#ffffff", GOLD);
  if (s.way && !s.acted) {
    // Keep the launch clear. The cue leaves on the first stroke.
    c.save();
    c.font = `800 15px ${FONT}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#171617";
    c.beginPath();
    c.roundRect(54, y - 107, 282, 34, 9);
    c.fill();
    c.fillStyle = "#FFF6C4";
    c.fillText("Drag through red bots. Lift at glass.", x, y - 90);
    c.restore();
  }
  // Which way it goes when you touch the screen.
  c.save();
  c.lineCap = "round";
  c.lineWidth = 3.4;
  for (let q = 0; q < 3; q++) {
    const yy = y - 36 - q * 13 - (at.still ? 0 : ((at.t / 3) % 13) * 0.5);
    c.strokeStyle = litInk(GOLD, 0.85 - q * 0.24);
    c.beginPath();
    c.moveTo(x - 8, yy + 6);
    c.lineTo(x, yy);
    c.lineTo(x + 8, yy + 6);
    c.stroke();
  }
  c.restore();
}

/** What just happened, from the sim's own list. */
function moments(c: Ctx, s: ObState, at: Look): void {
  for (const e of s.ev) {
    const age = s.tick - e.t;
    if (age < 0) continue;
    const r = litRand(e.t * 7 + e.k);
    if ((e.k === OB_EV.zap || e.k === OB_EV.crack) && age < 26) {
      const p = age / 26;
      const front = Math.sqrt(p);
      const fall = 29 * p * p;
      lit(c, () => {
        haloRing(c, e.x, e.y, 16 + 44 * front, 2.4 * (1 - p), "#ffe94a", 1 - p);
        if (!at.low) sparkle(c, r, e.x, e.y, 18, 14 + 58 * front, "#fff6b8", 1.65, 1 - p);
      });
      if (e.k === OB_EV.crack) {
        // The glass, thrown.
        for (let q = 0; q < (at.low ? 6 : 14); q++) {
          const a = r() * 6.28;
          const d = 19 + p * (1.55 - 0.55 * p) * (30 + r() * 50);
          const z = 3 + r() * 6;
          const x = e.x + Math.cos(a) * d;
          const y = e.y + Math.sin(a) * d + fall;
          c.fillStyle = litInk(q % 3 ? "#e3f0f2" : "#ffffff", 0.75 * (1 - p));
          c.beginPath();
          c.moveTo(x + Math.cos(a + p * 6) * z, y + Math.sin(a + p * 6) * z);
          c.lineTo(x + Math.cos(a + p * 6 + 2.2) * z, y + Math.sin(a + p * 6 + 2.2) * z);
          c.lineTo(x + Math.cos(a + p * 6 + 3.9) * z * 0.8, y + Math.sin(a + p * 6 + 3.9) * z * 0.8);
          c.fill();
        }
      }
    }
    if ((e.k === OB_EV.wall || e.k === OB_EV.post || e.k === OB_EV.glass || e.k === OB_EV.steel) && age < 20) {
      const p = age / 20;
      const tint = e.k === OB_EV.post ? "#ffc400" : e.k === OB_EV.steel ? "#ff9a50" : e.k === OB_EV.glass ? "#f0faff" : "#ffe680";
      lit(c, () => {
        haloRing(c, e.x, e.y, 6 + 26 * Math.sqrt(p), 1.8 * (1 - p), tint, 1 - p);
        sparkle(c, r, e.x, e.y, at.low ? 5 : 14, 12 + 40 * Math.sqrt(p), tint, 1.5, 1 - p);
      });
    }
    if (e.k === OB_EV.strike && age < 14) lit(c, () => haloRing(c, e.x, e.y, 8 + age * 3, 1.6, "#ffffff", 0.8 * (1 - age / 14)));
    if (e.k === OB_EV.fizzle && age < 60) fizzle(c, e.x, e.y, age / 60, at);
    if (e.k === OB_EV.blow && age < 48) blast(c, e.x, e.y, 27 + ((e.n * 7) % 13), at.still ? 0.3 : (age + 1) / 48, e.n + 2, at.low);
  }
}

/** A bolt run out: the last pale light, then smoke. */
function fizzle(c: Ctx, x: number, y: number, p: number, at: Look): void {
  const r = litRand(Math.trunc(at.t / 4) + 3);
  smokePuff(c, litRand(9), x, y - p * 16, 26 + p * 22, 0.7 * (1 - clamp01((p - 0.5) * 2)), at.low ? 3 : 8);
  const k = 1 - p;
  litGlow(c, x, y, 54, "#cfc49a", 0.75 * k);
  lit(c, () => {
    sparkle(c, r, x, y, at.low ? 8 : 28, 30 + 44 * Math.sqrt(p), "#f3ecd0", 1.3, k);
    if (p < 0.5) for (let q = 0; q < 5; q++) {
      const a = r() * 6.28;
      neon(c, boltPts(r, x, y, x + Math.cos(a) * 34, y + Math.sin(a) * 34, 0.35, 3), 0.7, "#e6d9a0", 0.8 * (1 - p * 2));
    }
  });
}

/** The row over the hall: the charge, the bolts to spare, the robots wired. */
function readout(c: Ctx, s: ObState, done: boolean, dead: boolean): void {
  const hall = obHall(s);
  const n = done ? hall.bots.length : s.wired.length;
  noteHud({ label: "Robots", value: `${n} of ${hall.bots.length}`, main: true });
  noteHud({ label: "Hall", value: `${Math.min(s.hall + 1, s.halls.length)} of ${s.halls.length}` });
  noteHud({ label: "Spare bolts", value: String(s.spare) });
  noteHud({ label: "Charge", value: `${Math.round((s.charge * 100) / OB_CHARGE)}%`, bar: s.charge / OB_CHARGE });
  if (!hudInWorld()) return;
  const y = 18;
  const left = dead ? 0 : done || s.blast ? 1 : clamp01(s.charge / OB_CHARGE);
  const tint = left < 0.3 ? "#ff7a86" : GOLD;
  const pill = (x: number, w: number, h: number, fill: string) => {
    c.beginPath();
    c.roundRect(x, y - h / 2, w, h, h / 2);
    c.fillStyle = fill;
    c.fill();
  };
  pill(14, 124, 11, "rgba(14,15,16,.8)");
  if (left > 0) {
    litGlow(c, 16 + 120 * left, y, 15, tint, 0.65);
    pill(16, Math.max(7, 120 * left), 7, tint);
  }
  for (let k = 0; k < s.lv.spare; k++) {
    const x = 158 + k * 17;
    c.beginPath();
    for (const [i, [dx, dy]] of ([[2, -8], [-5, 1], [-1, 1], [-3, 8], [5, -2], [1, -2]] as const).entries()) if (i) c.lineTo(x + dx, y + dy);
    else c.moveTo(x + dx, y + dy);
    c.closePath();
    c.fillStyle = k < s.spare ? GOLD : "rgba(20,21,22,.62)";
    c.fill();
  }
  const m = hall.bots.length;
  for (let k = 0; k < m; k++) {
    const x = 376 - (m - 1 - k) * 11;
    if (k < n) litGlow(c, x, y, 10, LIVE, 0.6);
    c.beginPath();
    c.arc(x, y, 3.5, 0, 6.2832);
    c.fillStyle = k < n ? LIVE : "rgba(20,21,22,.66)";
    c.fill();
  }
}

/** The halls cleared, said once as the next one opens. */
function hallCard(c: Ctx, s: ObState, at: Look): void {
  const e = s.ev.find((q) => q.k === OB_EV.hall);
  const age = e ? s.tick - e.t : 1e9;
  if (!s.go && s.ht < 90 && (age < 90 || s.tick < 90) && !s.tries && !s.wait) {
    const p = s.ht / 90;
    const k = at.still ? 1 : Math.min(1, p * 6) * (1 - ramp(0.7, 1, p));
    c.save();
    c.globalAlpha *= k;
    c.font = `900 30px ${FONT}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineJoin = "round";
    c.strokeStyle = "rgba(10,10,11,.8)";
    c.lineWidth = 6;
    const words = `Hall ${s.hall + 1} of ${s.halls.length}`;
    c.strokeText(words, 195, 374);
    c.fillStyle = "#ffffff";
    c.fillText(words, 195, 374);
    c.restore();
  }
}

/** The last hall goes up again, robot by robot, on the thick line; then one shock ring. */
function winFinish(c: Ctx, s: ObState, hall: ObHall, at: Look, p: number): void {
  const t = p * (ONEBOLT_WIN_MS / 1000);
  const n = s.wired.length || 1;
  const every = Math.min(0.12, 1.05 / n);
  const pts = s.wired.map((i, q) => [obBotX(hall.bots[i]!, s.wiredAt[q]!) / 256, hall.bots[i]!.y] as const);
  const lineK = 1 - ramp(2.2, 3.2, t);
  const r = litRand(Math.trunc(at.t / 4) + 5);
  if (lineK > 0) {
    lit(c, () => {
      for (let q = 1; q < pts.length; q++) {
        const [ax, ay] = pts[q - 1]!;
        const [bx, by] = pts[q]!;
        neon(c, boltPts(r, ax, ay, bx, by, 0.15, 5), 2.6, "#fff07a", lineK, "#ffffff", at.low);
        if (!at.low) neon(c, boltPts(r, ax, ay, bx, by, 0.1, 5), 2.2, LIVE, lineK);
      }
    });
  }
  pts.forEach(([x, y], k) => {
    const from = 0.12 + k * every;
    const q = at.still ? 0.3 : (t - from) / 2.5;
    if (q > 0) blast(c, x, y, 30 + ((k * 7) % 15), q, k + 2, at.low);
    else {
      robot(c, x, y, true, 0, at, k);
    }
  });
  const last = pts[pts.length - 1];
  if (last) {
    const q = at.still ? 0.35 : clamp01((t - 0.2 - n * every) / 1.2);
    if (q > 0 && q < 1) lit(c, () => {
      haloRing(c, last[0], last[1], 30 + 330 * Math.sqrt(q), 3 * (1 - q * 0.6), "#ffe94a", 1 - q);
      sparkle(c, litRand(4), last[0], last[1], at.low ? 14 : 60, 49 + 231 * Math.sqrt(q), "#fff6b8", 1.7, 1 - q);
    });
  }
}

/** One frame of the world (OB_W by OB_H) on a canvas of `size`. */
export function drawOnebolt(c: Ctx, s: ObState, size: CanvasSize, outcome: { p: number; outcome: RoundOutcome } | null = null): void {
  preloadActionArt("onebolt");
  const k = size.width / OB_W;
  const still = reducedMotion();
  const at: Look = { t: still ? 0 : outcome ? performance.now() / 16.667 : s.tick, low: arcadeReducedEffects(), still, end: outcome ? { p: outcome.p, win: outcome.outcome.result === "win" } : null };
  const done = s.hall >= s.halls.length;
  const hall = obHall(s);
  const loss = at.end && !at.end.win;
  c.save();
  c.scale(k, size.height / OB_H);
  c.beginPath();
  c.rect(0, 0, OB_W, OB_H);
  c.clip();
  // The hit's shake, small and short.
  const crash = s.ev.find((e) => e.k === OB_EV.blow && s.tick - e.t < 7);
  if (crash && !still && !at.low) c.translate(((s.tick * 7) % 5) - 2, ((s.tick * 11) % 5) - 2);
  floor(c, loss ? ramp(0, s.hall === s.halls.length - 1 ? 0.56 : 0.3, at.end!.p) : 0);
  if (at.end?.win) {
    for (const p of hall.posts) cell(c, "post", p.x, p.y);
    winFinish(c, s, hall, at, at.end.p);
    const dusk = ramp(0.86, 1, at.end.p) * 0.35;
    if (dusk > 0) {
      c.fillStyle = `rgba(10,10,11,${dusk})`;
      c.fillRect(0, 0, OB_W, OB_H);
    }
  } else {
    const flown = s.blast ? Math.trunc((s.blast - 1) / OB_BLOW_EVERY) : 0;
    const gone = (order: number) => done || order < flown;
    if (!done) things(c, s, hall, at, gone);
    if (s.blast) chain(c, s, hall, at, 2.4, 1 - clamp01((s.blast - s.wired.length * OB_BLOW_EVERY) / 26), Math.max(0, flown - 1));
    else chain(c, s, hall, at, 1.15, s.wait ? 0.45 : 0.7);
    if (loss) {
      bolt(c, s, at, 0.35 + 0.5 * ramp(0.5, 1, at.end!.p));
      fizzle(c, s.x / 256, s.y / 256, still ? 0.35 : Math.min(0.96, at.end!.p), at);
      c.fillStyle = `rgba(40,2,10,${(0.28 * ramp(0, 0.4, at.end!.p)).toFixed(3)})`;
      c.fillRect(0, 0, OB_W, OB_H);
    } else if (!done && !s.blast) {
      if (s.wait || (s.ended && s.charge <= 0)) bolt(c, s, at, s.ended ? 0.5 : clamp01(1 - s.wait / 34) * 0.9 + 0.1);
      else if (!s.go) waiting(c, s, at);
      else {
        if (s.way) drawnLine(c, s, at);
        else aimLine(c, s);
        bolt(c, s, at, 0);
        if (s.way) glassHint(c, s);
      }
    }
    moments(c, s, at);
    hallCard(c, s, at);
  }
  // The mockup's own vignette, light.
  const v = vignette();
  if (v) c.drawImage(v, 0, 0, OB_W, OB_H);
  readout(c, s, done || Boolean(at.end?.win), Boolean(loss) || s.ended === 2);
  c.restore();
}

let shade: HTMLCanvasElement | null | undefined;
function vignette(): HTMLCanvasElement | null {
  if (shade !== undefined) return shade;
  shade = null;
  if (typeof document === "undefined") return shade;
  const m = document.createElement("canvas");
  m.width = 98;
  m.height = 180;
  const x = m.getContext("2d");
  if (!x) return shade;
  const g = x.createRadialGradient(49, 86, 54, 49, 90, 130);
  g.addColorStop(0, "rgba(8,8,9,0)");
  g.addColorStop(1, "rgba(8,8,9,.42)");
  x.fillStyle = g;
  x.fillRect(0, 0, 98, 180);
  shade = m;
  return shade;
}

/** Its place among the arcade effects: the picture draws its own, so none are added. */
// A bolt that dies is the miss: the last one ends the run with none left to spend.
export const ONEBOLT_FX: ArcadeFxSpec<ObState> = { game: "onebolt", world: "space", width: OB_W, height: OB_H, shake: false, edgeGlow: false, events: [], misses: [{ count: (s) => (s.ended === 2 ? 1 : 0) - s.spare, at: (s, before) => ({ x: (before ?? s).x / 256, y: (before ?? s).y / 256 }) }] };

const games = new Map<string, ArcadeGame<ObState, ArcadeInputEvent | null>>();
/** The game with its picture (one object a level, so a stage's memo holds). */
export function oneboltArtGame(level?: unknown, rev: number = BOLT_REV): ArcadeGame<ObState, ArcadeInputEvent | null> {
  const key = `${rev}:${String(level ?? "")}`;
  let g = games.get(key);
  if (!g) {
    g = {
      ...oneboltGameFor(level, rev),
      draw: withArcadeFx(ONEBOLT_FX, (ctx, s, size) => {
        const end = s.ended ? roundEndNow("onebolt") : null;
        drawOnebolt(ctx, s, size, end ? { p: end.phase === "finish" ? roundEndProgress(end, performance.now()) : 1, outcome: end.outcome } : null);
      }),
    };
    games.set(key, g);
  }
  return g;
}

/** How long an ended run is drawn on where no finish is armed (a demo, a followed player). */
export const oneboltEndHoldMs = (s: ObState): number => (s.ended === 1 ? 700 : 900);
