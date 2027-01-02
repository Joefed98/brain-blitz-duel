/**
 * Wavefront's signed December 2026 look for wavRev 19 (docs/design/signed-dec-2026/wavefront): the strike fleet on a
 * 2 px pixel grid over a smooth sky that changes with every wave, and the finishes' light over it.
 *
 * Display only: everything is read from the state. Ships stay within 2 px of the boxes the sim hits, and the marks the
 * rules page names (a leader's letter, the volley's lines, the barricade's red bar, the "!" over a diver, the saucer's
 * S or +, the green generators) are all here.
 */
import { livesOnCanvas, livesSlot } from "@/lib/gameFrame/placement";
import { noteHud } from "./hudPlacement";
import type { FinishLengths, RoundOutcome } from "@/lib/roundEnd/types";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { reducedMotion } from "./art.renderer";
import { artCanvas, artContext, deviceLayer, type ArtCanvas } from "./cache.renderer";
import { label, clock } from "./retroOrbit.renderer";
import { fillShape, halo, inkAt, inkMix, pixelStage, wash, type PixelPass, type Point } from "./pixelStage.renderer";
import { ease, fireball, from, neon, ring, star } from "./signedNeon.renderer";
import { bankedSign, boxDim, signedEnd, type SignedEnd } from "./signedEnd.renderer";
import { wavDiverCentre, wavLivesOf, WAV_BOSS_Y, type WavState } from "./wavefront";
import {
  ATK_BARRICADE,
  ATK_VOLLEY,
  fleetBody,
  fleetBossH,
  fleetBossW,
  fleetGift,
  fleetHalf,
  fleetPartOpen,
  FLEET_RUN_TICKS,
  FLEET_SHIP_Y,
  FLEET_WORLD_H,
  GIFT_SPREAD,
  LEAD_ARMOUR,
  LEAD_SHIELD,
  PART_CORE,
  PART_GENERATOR,
  type FleetPart,
  fleetWaveOf,
  WAV_REV_BUILD,
} from "./wavefrontFleet";
import { FLEET_TUNING as T } from "./wavefrontFleetTuning";
import { fleetCamera } from "./wavefrontRetro.renderer";
import { FLEET_ART, SKIES, SKY_COLS, SKY_LETTERS, SKY_ROWS } from "./wavefrontSigned.data";

type Ctx = CanvasRenderingContext2D;

export const WAVEFRONT_FINISH_MS: FinishLengths = { win: 3_200, loss: { line: 3_200, ship: 3_200, clock: 3_000 } };

/** Won when the mothership falls; else lost to a breached line, the last life, or the clock. */
export function wavefrontOutcome(s: WavState): RoundOutcome {
  if (s.bossKilled) return { result: "win" };
  if (s.fleet?.breached) return { result: "loss", cause: "line" };
  return { result: "loss", cause: s.lives <= 0 ? "ship" : "clock" };
}

const W = 390;
const TAU = Math.PI * 2;
const CYAN = "#3CE8FF";
const GOLD = "#FFD23C";
const RED = "#FF3A5C";
const PINK = "#FF4FA8";
/** The line the formation must not reach: the top of the ship. */
const lineY = (s: WavState): number => FLEET_SHIP_Y - fleetBody(s.rev).shipH / 2;
/** wavRev 20's signed sizes, or wavRev 19's. */
const signedSize = (s: WavState): boolean => fleetBody(s.rev).shipW > 52;

/* ------------------------------------------------------------------ the sky */

const skies = new Map<number, ArtCanvas | null>();
const SKY_SCALE = 6;
/** A wave's nebula, its small grid of colours grown smoothly. */
function nebula(wave: number): ArtCanvas | null {
  let made = skies.get(wave);
  if (made !== undefined) return made;
  const data = SKIES[wave - 2];
  const w = SKY_COLS * SKY_SCALE;
  const h = SKY_ROWS * SKY_SCALE;
  const canvas = data ? artCanvas(w, h) : null;
  const c = canvas ? (artContext(canvas) as Ctx | null) : null;
  made = null;
  if (data && c && typeof c.createImageData === "function" && typeof c.putImageData === "function") {
    const cell = Float32Array.from({ length: SKY_COLS * SKY_ROWS * 3 }, (_, i) => (SKY_LETTERS.indexOf(data[i]!) / 63) ** 2 * 200);
    const at = (x: number, y: number, k: number) => cell[(Math.max(0, Math.min(SKY_ROWS - 1, y)) * SKY_COLS + Math.max(0, Math.min(SKY_COLS - 1, x))) * 3 + k]!;
    // A smooth curve through the cells (cubic B-spline), so none of them shows.
    const basis = (f: number) => [(1 - f) ** 3 / 6, (3 * f ** 3 - 6 * f * f + 4) / 6, (-3 * f ** 3 + 3 * f * f + 3 * f + 1) / 6, f ** 3 / 6];
    const img = c.createImageData(w, h);
    if (img?.data) {
      for (let y = 0; y < h; y++) {
        const gy = (y + 0.5) / SKY_SCALE - 0.5;
        const by = basis(gy - Math.floor(gy));
        for (let x = 0; x < w; x++) {
          const gx = (x + 0.5) / SKY_SCALE - 0.5;
          const bx = basis(gx - Math.floor(gx));
          for (let k = 0; k < 3; k++) {
            let v = 0;
            for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) v += by[j]! * bx[i]! * at(Math.floor(gx) - 1 + i, Math.floor(gy) - 1 + j, k);
            // A little grain keeps the dark blends from banding.
            img.data[(y * w + x) * 4 + k] = v + (((x * 7 + y * 13 + k * 5) % 8) / 8) * 1.4;
          }
          img.data[(y * w + x) * 4 + 3] = 255;
        }
      }
      c.putImageData(img, 0, 0);
      made = canvas;
    }
  }
  skies.set(wave, made);
  return made;
}
/** The sky each stage of the run has: the gunship keeps the third wave's, the mothership the fifth's. */
const skyOf = (stage: number) => (stage < 0 ? 1 : stage < 3 ? stage + 1 : stage === 3 ? 3 : stage === 4 ? 4 : 5);
const STARS = (() => {
  let n = 12;
  const rand = () => ((n = (Math.imul(n, 1103515245) + 12345) & 0x7fffffff) >>> 8) / 0x7fffff;
  return Array.from({ length: 150 }, (_, i) => ({ x: rand() * W, y: rand(), a: 0.3 + rand() * 0.6, near: i >= 118 }));
})();
/** The few that shine, from the second wave on. */
const GLINTS: readonly Point[] = [[0.72, 0.28], [0.56, 0.51], [0.565, 0.86], [0.06, 0.95], [0.18, 0.71], [0.045, 0.985]];

// A single backing plate per logical height. Moving stars and wave fades stay live.
function paintSky(c: Ctx, h: number): void {
  c.fillStyle = wash(c, 0, 0, 0, h, [[0, "#07051E"], [0.56, "#100C29"], [1, "#03081A"]]);
  c.fillRect(0, 0, W, h);
  halo(c, 312, h * 0.19, 275, "#493A96", 0.14);
  halo(c, 365, h * 0.54, 175, "#AB296B", 0.19);
  halo(c, 24, h * 0.8, 153, "#5146C7", 0.23);
  halo(c, 306, h, 125, "#137BBC", 0.26);
}

function sky(c: Ctx, h: number, stage: number, enter: number, t: number): void {
  deviceLayer(c, `wavefront-sky-${h}`, (ctx) => paintSky(ctx, h));
  const now = skyOf(stage);
  const was = skyOf(stage - 1);
  const k = now === was ? 1 : 1 - enter / T.enterTicks;
  const lay = (wave: number, alpha: number) => {
    const made = wave > 1 && alpha > 0 ? nebula(wave) : null;
    if (!made) return;
    c.save();
    c.globalAlpha = alpha;
    c.imageSmoothingEnabled = true;
    c.drawImage(made as CanvasImageSource, 0, 0, W, h);
    c.restore();
  };
  if (k < 1) lay(was, 1);
  lay(now, k);
  for (const s of STARS) {
    c.globalAlpha = s.a;
    c.fillStyle = s.near ? "#D5F6FF" : "#969CC9";
    const d = s.near ? 1.6 : 1;
    c.fillRect(s.x, (s.y * h + t * (s.near ? 0.02 : 0.006)) % h, d, d);
  }
  c.globalAlpha = 1;
  if (now > 1 || was > 1)
    for (const [x, y] of GLINTS) {
      halo(c, x * W, y * h, 7, "#B8D8FF", 0.5);
      c.fillStyle = "#FFFFFF";
      c.fillRect(x * W - 1, y * h - 1, 2, 2);
    }
}

/* ------------------------------------------------------------------ the ships */

type Art = keyof typeof FLEET_ART;
const arts = new Map<string, ArtCanvas | null>();
const rowsOf = (id: Art) => FLEET_ART[id].rows.split("|");
/** Paints a ship's squares, one unit each; `ink` replaces them all (a hit's flash). */
function squares(c: Ctx, id: Art, ink?: string): void {
  const inks = FLEET_ART[id].inks.split(" ");
  rowsOf(id).forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === ".") continue;
      c.fillStyle = ink ?? `#${inks[row.charCodeAt(x) - 97]}`;
      c.fillRect(x, y, 1, 1);
    }
  });
}
/** A ship with its middle at x, y; `tall` below 1 where a short phone closes the rows up. */
function ship(c: Ctx, g: number, id: Art, x: number, y: number, opt: { turn?: number; tall?: number; ink?: string; px?: number } = {}): void {
  const rows = rowsOf(id);
  const [w, h] = [rows[0]!.length, rows.length];
  const key = `${id}${opt.ink ?? ""}`;
  let art = arts.get(key);
  if (art === undefined) {
    const canvas = artCanvas(w, h);
    const k = canvas ? artContext(canvas) : null;
    if (k) squares(k as Ctx, id, opt.ink);
    arts.set(key, (art = k ? canvas : null));
  }
  const px = opt.px ?? 2;
  const [dw, dh] = [w * px, h * px * (opt.tall ?? 1)];
  c.save();
  if (opt.turn) {
    c.translate(x, y);
    c.rotate(opt.turn);
  } else c.translate(Math.round((x - dw / 2) / g) * g + dw / 2, Math.round((y - dh / 2) / g) * g + dh / 2);
  if (art) {
    c.imageSmoothingEnabled = false;
    c.drawImage(art as CanvasImageSource, -dw / 2, -dh / 2, dw, dh);
  } else {
    c.scale(px, px * (opt.tall ?? 1));
    c.translate(-w / 2, -h / 2);
    squares(c, id, opt.ink);
  }
  c.restore();
}
const box = (c: Ctx, x: number, y: number, w: number, h: number, ink: string | CanvasGradient) => {
  c.fillStyle = ink;
  c.fillRect(x, y, w, h);
};
const disc = (c: Ctx, x: number, y: number, r: number, ink: string | CanvasGradient) => {
  c.fillStyle = ink;
  c.beginPath();
  c.arc(x, y, Math.max(0.5, r), 0, TAU);
  c.fill();
};
/** A tapered flame from its root at x, y, `len` long (up where it is negative). */
function flame(c: Ctx, x: number, y: number, w: number, len: number, inks: readonly [string, string, string]): void {
  const up = Math.sign(len);
  for (const [k, ink] of [[1, inks[0]], [0.66, inks[1]], [0.34, inks[2]]] as const)
    fillShape(c, [[x - (w / 2) * k, y], [x + (w / 2) * k, y], [x + (w / 2) * k * 0.7, y + len * k * 0.5], [x, y + len * k], [x - (w / 2) * k * 0.7, y + len * k * 0.5]], up ? ink : inks[0]);
}

function hero(c: Ctx, g: number, s: WavState, x: number, y: number, t: number): void {
  const still = reducedMotion();
  // Under protection after a hit it blinks.
  if (s.invuln > 0 && !s.ended && s.lives > 0) c.globalAlpha = still ? 0.6 : Math.floor(s.tick / 5) % 2 ? 0.35 : 1;
  const beat = still ? 0 : Math.sin(t / 45) * 3;
  // Signed 66 × 50 on the 64 × 48 hull since wavRev 20; 54 × 42 on 52 × 40 before. Allow one pixel for grid snapping.
  const full = signedSize(s);
  halo(c, x, y + (full ? 26 : 21), full ? 38 : 32, "#FF8A2C", 0.52);
  flame(c, x, y + (full ? 23 : 18), full ? 15 : 13, (full ? 32 : 26) + beat, ["#E8702A", "#FFB03C", "#FFF6CC"]);
  for (const d of [-1, 1]) flame(c, x + d * (full ? 28 : 23), y + (full ? 12 : 9), full ? 6 : 5, 12 + beat * 0.6, ["#2A7CB8", "#5CE0FF", "#D8FFFF"]);
  ship(c, g, full ? "heroBig" : "hero", x, y);
  c.globalAlpha = 1;
  if (s.spread && !s.ended) for (const d of [-1, 1]) box(c, x + d * 15 - 1, y - 14, 2, 8, CYAN);
}

const LEAD_INK = ["#36E2F5", "#C9CEDA", "#FFD45A", "#FF8A3D"] as const;
const LEAD_MARK = ["O", "A", "V", "F"] as const;

/* ------------------------------------------------------------------ the bosses */

const mirror = (pts: readonly Point[]): Point[] => pts.map(([x, y]) => [-x, y] as const);
const STEEL = { rim: "#141226", dark: "#3C3A66", mid: "#5C5C8C", light: "#8E8EC0", pale: "#C4C2EA", violet: "#8A4CC8" } as const;
function plate(c: Ctx, pts: readonly Point[], fill: string | CanvasGradient, rim = 0): void {
  if (rim) {
    c.strokeStyle = STEEL.rim;
    c.lineWidth = rim * 2;
    c.lineJoin = "round";
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.stroke();
  }
  fillShape(c, pts, fill);
}
/** The mothership's hull; 0, 0 is the middle of its keel, `k` its height against the picture's. */
function motherHull(c: Ctx, k: number, t: number): void {
  const p = (pts: readonly Point[]) => pts.map(([x, y]): Point => [x, y * k]);
  const both = (pts: readonly Point[], fill: string | CanvasGradient, rim = 0) => {
    plate(c, p(pts), fill, rim);
    plate(c, p(mirror(pts)), fill, rim);
  };
  const beat = reducedMotion() ? 0 : Math.sin(t / 60) * 4;
  for (const x of [30, 86, 134]) for (const d of [-1, 1]) flame(c, x * d, (x === 30 ? -160 : x === 86 ? -152 : -146) * k, 16, -(24 + beat) * k, ["#6A2CB0", "#B45CFF", "#FFE8FF"]);
  // The pods under the wings, each over a weapon.
  both([[126, -62], [160, -70], [166, -36], [143, -2], [128, -24]], wash(c, 0, -70 * k, 0, 0, [[0, "#6A3A9C"], [1, "#3C2468"]]), 3);
  // The generators' nacelles.
  both([[54, -60], [58, -8], [71, -1], [84, -8], [90, -60]], wash(c, 0, -60 * k, 0, 0, [[0, STEEL.mid], [1, "#34325C"]]), 3);
  // Wings.
  both([[62, -148], [116, -158], [161, -130], [166, -84], [138, -64], [100, -44], [58, -44], [50, -90]], wash(c, 0, -158 * k, 0, -44 * k, [[0, STEEL.light], [0.45, STEEL.mid], [1, STEEL.dark]]), 3);
  both([[64, -146], [116, -156], [160, -128], [160, -112], [116, -134], [68, -124]], STEEL.pale);
  both([[52, -116], [114, -132], [152, -96], [134, -62], [94, -52], [56, -62]], wash(c, 0, -132 * k, 0, -52 * k, [[0, "#6E6C9E"], [1, "#4A4878"]]));
  // The hull.
  const hull: Point[] = [[0, -150], [30, -162], [63, -146], [66, -120], [60, -30], [50, -30], [33, 0], [16, -24], [0, 0]];
  both(hull, wash(c, 0, -162 * k, 0, 0, [[0, STEEL.light], [0.5, STEEL.mid], [1, "#46446E"]]), 3);
  const core: Point[] = [[0, -146], [28, -142], [36, -100], [33, -60], [24, -30], [0, -2]];
  plate(c, p(core), wash(c, 0, -146 * k, 36, 0, [[0, "#7A789E"], [1, "#55537F"]]));
  plate(c, p(mirror(core)), wash(c, -36, -146 * k, 0, 0, [[0, "#A6A4CC"], [0.6, STEEL.pale], [1, "#8E8CB8"]]));
  c.fillStyle = "rgba(20,18,38,0.6)";
  for (const d of [-1, 1]) {
    for (const x of [72, 94, 118, 140]) c.fillRect(d * x - 1, -112 * k, 2, 50 * k);
    c.fillRect(d > 0 ? 56 : -150, -86 * k, 94, 2);
    for (const [i, x] of [66, 80, 104, 126].entries()) {
      c.fillStyle = i % 2 ? PINK : "#FFC86A";
      c.fillRect(d * x - 4, -78 * k, 8, 3);
      c.fillStyle = "rgba(20,18,38,0.6)";
    }
  }
  // Light along the wings' tops, and the eye.
  c.strokeStyle = "#E89CFF";
  c.lineWidth = 2;
  for (const d of [-1, 1]) {
    c.beginPath();
    c.moveTo(d * 64, -148 * k);
    c.lineTo(d * 116, -158 * k);
    c.lineTo(d * 161, -130 * k);
    c.stroke();
  }
  plate(c, p([[-22, -128], [0, -140], [22, -128], [22, -110], [0, -102], [-22, -110]]), "#2A1430");
  plate(c, p([[-17, -126], [0, -135], [17, -126], [17, -112], [0, -106], [-17, -112]]), PINK);
  plate(c, p([[-14, -124], [-2, -131], [-6, -122], [-14, -116]]), "#FFD0E8");
}

/** Fire where a part has gone. */
function burnt(c: Ctx, x: number, y: number, r: number, t: number, i: number): void {
  disc(c, x, y, r, "#1A0E20");
  halo(c, x, y, r * 2.6, "#FF7A2C", 0.55);
  const b = reducedMotion() ? 0 : Math.sin(t / 60 + i * 2) * 2;
  disc(c, x, y, r * 0.86, "#C83420");
  flame(c, x, y + r * 0.6, r * 1.3, -(r * 2.1 + b), ["#FF6A24", "#FFB83C", "#FFF8C8"]);
}
interface Hurt {
  tick: number;
}
function part(c: Ctx, p: FleetPart, i: number, x: number, foot: number, k: number, open: boolean, hurt: number, t: number): void {
  const still = reducedMotion();
  const beat = still ? 0.5 : 0.5 + 0.5 * Math.sin(t / 110 + i);
  const w = p.w;
  const core = p.k === PART_CORE;
  const y = core ? foot - 50 * k : foot - 17 * k;
  if (p.hp <= 0) return burnt(c, x, y, core ? 16 : 9, t, i);
  const ink = core ? GOLD : p.k === PART_GENERATOR ? "#4CFF8A" : RED;
  const flash = Math.max(0, 1 - hurt / 8);
  if (open) halo(c, x, y, (core ? 56 : 32) + beat * 6, ink, 0.55 + flash * 0.4);
  if (core) {
    // The reactor, and the channel it opens down the keel.
    const r = Math.min(w / 2, 17);
    box(c, x - w / 2 + 6, y, w - 12, foot - y - 4, open ? wash(c, 0, y, 0, foot, [[0, "#FFF6C0"], [1, "#FFB02C"]]) : "#2A2448");
    disc(c, x, y, r + 1, "#1C1830");
    disc(c, x, y, r - 1, open ? "#FFC23C" : "#5C5480");
    for (let n = 0; n < 8; n++) {
      const a = (n / 8) * TAU + (still ? 0 : t / 900);
      box(c, x + Math.cos(a) * (r - 2) - 1, y + Math.sin(a) * (r - 2) - 1, 3, 3, open ? "#FFF2B0" : "#8A82B0");
    }
    disc(c, x, y, r - 5, open ? "#FFF0A0" : "#38305C");
    if (open) disc(c, x, y, r - 8 + beat * 2, "#FFFFFF");
    else box(c, x - r + 5, y - 1, r * 2 - 10, 3, "#8A82B0");
  } else {
    const h = 22 * k;
    box(c, x - w / 2, foot - h - 2, w, h, STEEL.rim);
    box(c, x - w / 2 + 2, foot - h, w - 4, h - 4, open ? inkMix(ink, "#FFFFFF", flash) : inkMix(ink, "#1A1630", 0.68));
    if (p.k === PART_GENERATOR) {
      disc(c, x, foot - h / 2 - 2, 7, open ? "#D8FFE4" : "#2A5C44");
      disc(c, x, foot - h / 2 - 2, 4, open ? "#FFFFFF" : "#1C3C30");
    } else {
      box(c, x - 5, foot - 8, 10, 8, "#241C34");
      box(c, x - 3, foot - 6, 6, 6, open ? "#FFD0D8" : "#5C2438");
    }
  }
  if (flash > 0) disc(c, x, y, 10 * flash, "#FFFFFF");
  // What it has left.
  const bw = w - 6;
  const by = core ? y - 24 : foot - 22 * k - 7;
  box(c, x - bw / 2 - 1, by - 1, bw + 2, 4, "rgba(10,8,24,0.85)");
  box(c, x - bw / 2, by, (bw * p.hp) / p.max, 2, open ? "#FFFFFF" : inkMix(ink, "#FFFFFF", 0.3));
}

function boss(c: Ctx, s: WavState, y: (v: number) => number, memo: Memo, t: number, alpha: number): void {
  const b = s.boss;
  if (!b || alpha <= 0) return;
  const f = s.fleet!;
  const big = !!b.flagship;
  const w = fleetBossW(f.stage, s.rev);
  const drop = (s.fy - s.fyTarget!) * (s.enter ? 1 : 0);
  const foot = y(WAV_BOSS_Y + fleetBossH(f.stage, s.rev));
  const mid = b.x + w / 2;
  c.save();
  c.globalAlpha = alpha;
  c.translate(0, drop);
  // The field that closes the gaps along its foot, where a bolt stops.
  const struck = memo.wall > 0 ? Math.max(0, 1 - (s.tick - memo.wall) / 10) : 0;
  const deep = big ? 34 : 14;
  if (!s.bossKilled) box(c, b.x + 4, foot - deep, w - 8, deep, wash(c, 0, foot - deep, 0, foot, [[0, "rgba(140,90,255,0)"], [1, `rgba(170,110,255,${(0.3 + struck * 0.35).toFixed(2)})`]]));
  if (!s.bossKilled) box(c, b.x + 4, foot - 2, w - 8, 2, inkAt("#C89CFF", 0.7 + struck * 0.3));
  c.save();
  c.translate(mid, foot);
  let k = 1;
  if (big) {
    // From under the lives to its foot.
    const wide = w / 334;
    k = Math.min(0.95 * wide, (foot - 36) / 184);
    c.scale(wide, 1);
    motherHull(c, k, t);
  } else {
    const beat = reducedMotion() ? 0 : Math.sin(t / 50) * 2;
    for (const d of [-1, 1]) flame(c, d * 20, -46, 9, -(12 + beat), ["#6A2CB0", "#B45CFF", "#FFE8FF"]);
    for (const [d, fill] of [[1, STEEL.mid], [-1, STEEL.light]] as const) {
      const side = (pts: readonly Point[]) => (d > 0 ? [...pts] : mirror(pts));
      plate(c, side([[0, -48], [18, -46], [30, -38], [48, -30], [48, -8], [44, 0], [26, 0], [20, -10], [0, 0]]), wash(c, 0, -48, 0, 0, [[0, fill], [1, STEEL.dark]]), 2);
      plate(c, side([[18, -44], [30, -36], [46, -28], [46, -20], [28, -26], [16, -34]]), d > 0 ? STEEL.light : STEEL.pale);
    }
    plate(c, [[-14, -48], [14, -48], [18, -20], [0, -2], [-18, -20]], wash(c, -16, 0, 16, 0, [[0, STEEL.pale], [0.5, STEEL.light], [1, STEEL.mid]]));
  }
  c.restore();
  if (big) {
    // Live generators keep the core shut in green light.
    c.strokeStyle = inkAt("#4CFF8A", 0.5);
    c.lineWidth = 2;
    for (const g of f.parts) {
      if (g.k !== PART_GENERATOR || g.hp <= 0) continue;
      c.beginPath();
      c.moveTo(b.x + g.x, foot - 26 * k);
      c.lineTo(b.x + (g.x + w / 2) / 2, foot - (46 + (reducedMotion() ? 0 : 5 * Math.sin(t / 70 + g.x))) * k);
      c.lineTo(mid, foot - 50 * k);
      c.stroke();
    }
  }
  f.parts.forEach((p, i) => part(c, p, i, b.x + p.x, foot, big ? k : 0.8, fleetPartOpen(s, i) || (s.ended !== 0 && !!s.bossKilled), s.tick - (memo.parts.get(i)?.tick ?? -99), t));
  c.restore();
}

/* ------------------------------------------------------------------ what a frame remembers (on this canvas) */

interface Memo {
  tick: number;
  stage: number;
  hp: number[];
  parts: Map<number, Hurt>;
  /** When a bolt last stopped on a boss without hurting it. */
  wall: number;
  /** Heavy blasts: where each flew, and when it was last seen. */
  heavy: { x: number; top: number; tick: number; from: number }[];
  bolts: number;
}
const memos = new WeakMap<object, Memo>();
function remember(ctx: object, s: WavState): Memo {
  const f = s.fleet!;
  let m = memos.get(ctx);
  if (!m || s.tick < m.tick || s.tick - m.tick > 90) memos.set(ctx, (m = { tick: s.tick, stage: f.stage, hp: f.parts.map((p) => p.hp), parts: new Map(), wall: 0, heavy: [], bolts: s.bolts.length }));
  if (m.tick === s.tick) return m;
  if (m.stage !== f.stage) Object.assign(m, { stage: f.stage, hp: f.parts.map((p) => p.hp), parts: new Map() });
  // Keep previous-frame health in the renderer, never on the fleet.
  for (let i = 0; i < f.parts.length; i++) {
    const hp = f.parts[i]!.hp;
    if (hp < (m.hp[i] ?? 0)) m.parts.set(i, { tick: s.tick });
    m.hp[i] = hp;
  }
  m.hp.length = f.parts.length;
  if (s.boss) {
    const foot = WAV_BOSS_Y + fleetBossH(f.stage, s.rev);
    if (s.bolts.some((b) => b.y / 256 < foot + 22 && b.y / 256 > foot && Math.abs(b.x / 256 - s.boss!.x - fleetBossW(f.stage, s.rev) / 2) < fleetBossW(f.stage, s.rev) / 2)) m.wall = s.tick;
  }
  for (const b of s.bolts) {
    if (!b.hv) continue;
    const top = b.y / 256;
    const was = m.heavy.find((h) => h.x === b.x && top <= h.top && s.tick - h.tick <= 8);
    if (was) Object.assign(was, { top, tick: s.tick });
    else m.heavy.push({ x: b.x, top, tick: s.tick, from: s.tick });
  }
  let keep = 0;
  for (const h of m.heavy) if (s.tick - h.tick < 16) m.heavy[keep++] = h;
  m.heavy.length = keep;
  m.tick = s.tick;
  m.bolts = s.bolts.length;
  return m;
}

/* ------------------------------------------------------------------ play */

const HEART = [".XX.XX.", "XXXXXXX", "XXXXXXX", ".XXXXX.", "..XXX..", "...X..."];
function hud(c: Ctx, g: number, s: WavState, unit: number): void {
  const at = (n: number) => Math.round(n / g) * g;
  const of = livesOnCanvas(s.lives) ? Math.max(s.lives, wavLivesOf(s)) : 0;
  for (let i = 0; i < of; i++) {
    const on = i < s.lives;
    const slot = livesSlot(i, { unit, size: (7 * g) / unit, gap: 4 / unit });
    const [x, y] = [at(slot.x - slot.size / 2), at(slot.y - slot.size / 2)];
    if (on) halo(c, slot.x, slot.y - 1, 16, "#FF3C8C", 0.35);
    HEART.forEach((row, r) => {
      for (let k = 0; k < 7; k++) {
        if (row[k] !== "X") continue;
        c.fillStyle = !on ? "#2C3154" : r === 1 && k === 1 ? "#FFE4F0" : r + k > 7 ? "#F03070" : "#FF62A4";
        c.fillRect(x + k * g, y + r * g, g + 0.05, g + 0.05);
      }
    });
  }
  const reached = s.bossKilled ? 5 : skyOf(s.fleet!.stage);
  for (let i = 0; i < 5; i++) {
    const x = 318 + i * 14;
    if (i < reached) {
      halo(c, x, 18, 11, "#28E0FF", 0.5);
      disc(c, x, 18, 4, "#2CD8F0");
      disc(c, x - 0.6, 17.4, 2.2, "#C8FFFF");
    } else {
      disc(c, x, 18, 4, "#262C50");
      disc(c, x, 18, 2.4, "#12142E");
    }
  }
}
function heavy(c: Ctx, m: Memo, s: WavState, y: (v: number) => number): void {
  for (const h of m.heavy) {
    const age = s.tick - h.tick;
    const a = 1 - age / 16;
    const x = h.x / 256;
    const top = y(h.top);
    // Its light reaches back to the ship, thinning as it leaves.
    const foot = y(lineY(s) - 2);
    const long = Math.max(0, 1 - (s.tick - h.from) / 62);
    const tail = Math.min(foot, top + 150 + 480 * Math.max(long, 0.2));
    if (tail <= top) continue;
    c.globalAlpha = a;
    for (const [w, ink, k] of [[24, "#18B8E8", 0.22], [16, "#28D8F8", 0.5], [10, "#7CF4FF", 0.95], [5, "#FFFFFF", 1]] as const)
      box(c, x - w / 2, top, w, tail - top, wash(c, 0, top, 0, tail, [[0, inkAt(ink, k)], [0.55, inkAt(ink, k * 0.8)], [1, inkAt(ink, tail >= foot - 1 ? k * 0.5 : 0)]]));
    halo(c, x, top + 4, 30, "#7CF4FF", 0.8);
    disc(c, x, top + 4, 6, "#FFFFFF");
    c.globalAlpha = 1;
  }
}

/** Where the formation stands, and what it is told to do. */
function fleet(c: Ctx, g: number, s: WavState, y: (v: number) => number, t: number, marks: Mark[]): void {
  const f = s.fleet!;
  const still = reducedMotion();
  const full = signedSize(s);
  const divers = new Map((s.divers ?? []).map((d) => [d.cell, d]));
  const at = (i: number) => ({ x: s.fx + f.slots[i]![0] + 14, y: s.fy + f.slots[i]![1] + 14 });
  // A leader's links: beads of light running out to its ships.
  for (const group of f.groups) {
    if (!s.shapes[group.slot] || divers.has(group.slot)) continue;
    const a = at(group.slot);
    const ink = LEAD_INK[group.kind]!;
    for (const m of group.members) {
      if (!s.shapes[m] || divers.has(m)) continue;
      const b = at(m);
      const [ax, ay, bx, by] = [a.x, y(a.y), b.x, y(b.y)];
      const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 4));
      const run = still ? 0 : (s.tick / 4) % 6;
      for (let i = 4; i < n - 3; i++) {
        c.fillStyle = inkAt(ink, Math.floor(i - run + 600) % 6 === 0 ? 1 : 0.42);
        c.fillRect(ax + ((bx - ax) * i) / n - 1, ay + ((by - ay) * i) / n - 1, 2, 2);
      }
    }
  }
  s.shapes.forEach((code, i) => {
    if (!code) return;
    const d = divers.get(i);
    const p = d ? wavDiverCentre(d) : at(i);
    const [hw, hh] = fleetHalf(s, i, !!d);
    const top = y(p.y - hh);
    const tall = Math.min(1, (y(p.y + hh) - top) / (2 * hh));
    const cy = top + hh * tall;
    const lead = f.groups.find((q) => q.slot === i);
    if (lead) {
      halo(c, p.x, cy, hw + 18, "#FFB82C", 0.3);
      ship(c, g, full ? "leadBig" : "lead", p.x, cy, { tall });
      if (!d) marks.push({ text: LEAD_MARK[lead.kind]!, x: p.x, y: cy + 1, ink: LEAD_INK[lead.kind]!, plate: true });
    } else if (f.plate[i]) {
      halo(c, p.x, cy, hw + 10, "#7C5CFF", 0.28);
      ship(c, g, full ? "platedBig" : "plated", p.x, cy, { tall });
    } else if (d) {
      // Peeled off: a dart, nose along the way it flies.
      let turn = 0;
      if (d.t <= T.diveTicks) {
        const vx = (d.tx - d.x0) / T.diveTicks + ((d.sway * 256 * Math.PI) / T.diveTicks) * Math.cos((Math.PI * d.t) / T.diveTicks);
        turn = Math.atan2(-vx, ((FLEET_WORLD_H + 28) * 256 - d.y0) / T.diveTicks);
      }
      halo(c, p.x, cy, 32, "#FF8A2C", 0.4);
      c.save();
      c.translate(p.x, cy);
      c.rotate(turn);
      flame(c, 0, full ? -22 : -16, full ? 10 : 8, -(20 + (still ? 0 : 3 * Math.sin(t / 50 + i))), ["#D8481C", "#FF9A2E", "#FFE9A0"]);
      c.restore();
      ship(c, g, "dart", p.x, cy, { turn, px: full ? 2.5 : 2 });
    } else {
      halo(c, p.x, cy, 30, "#FF3C9C", 0.17);
      ship(c, g, "strike", p.x, cy + 1, { tall });
    }
    if (fleetGift(s, i) === LEAD_SHIELD) {
      c.strokeStyle = inkAt(LEAD_INK[LEAD_SHIELD], 0.55 + (still ? 0 : 0.2 * Math.sin(t / 160 + i)));
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(p.x, cy, hw + 1, (hh + 1) * tall, 0, 0, TAU);
      c.stroke();
    } else if (fleetGift(s, i) === LEAD_ARMOUR && f.plate[i]) box(c, p.x - 12, cy + 20 * tall, 24, 2, LEAD_INK[LEAD_ARMOUR]);
  });
  const w = f.warn;
  if (!w) return;
  const lit = still || Math.trunc((s.tick - w.from) / 6) % 2 === 0;
  const low = s.boss ? WAV_BOSS_Y + fleetBossH(f.stage, s.rev) : Math.max(...w.cells.map((i) => at(i).y + 14), 0);
  if (w.k === ATK_BARRICADE) {
    const gap = f.lv.gapPx / 2;
    for (const [x0, x1] of [[0, w.x - gap], [w.x + gap, W]] as const) {
      if (x1 <= x0) continue;
      box(c, x0, y(low) - 6, x1 - x0, 12, inkAt(RED, lit ? 0.3 : 0.14));
      box(c, x0, y(low) - 2, x1 - x0, 4, inkAt("#FF5A74", lit ? 1 : 0.5));
    }
  }
  const from = [...w.cells.filter((i) => s.shapes[i] && !divers.has(i)).map((i) => ({ x: at(i).x, y: at(i).y + 14 })), ...(s.boss ? w.parts.map((i) => ({ x: s.boss!.x + f.parts[i]!.x, y: low })) : [])];
  for (const m of from) {
    halo(c, m.x, y(m.y), 24, RED, lit ? 0.7 : 0.35);
    if (w.k === ATK_VOLLEY)
      for (const v of [-1, 0, 1])
        for (let n = 1; n < 12; n++) {
          c.fillStyle = inkAt("#FF6A80", 0.85 * (1 - n / 13));
          c.fillRect(m.x + (v * T.volleyFanFp * n * 8) / f.lv.boltFp - 1, y(m.y + n * 8), 2, 4);
        }
    if (w.k !== ATK_BARRICADE) marks.push({ text: "!", x: m.x, y: y(m.y) + 10, ink: lit ? "#FFFFFF" : "#FF4F6E" });
  }
}
interface Mark {
  text: string;
  x: number;
  y: number;
  ink: string;
  /** On a dark plate. */
  plate?: boolean;
}

/** The line, only where a ship is close to it. */
function redLine(c: Ctx, s: WavState, y: (v: number) => number): void {
  const f = s.fleet!;
  const ly = y(lineY(s));
  const divers = new Map((s.divers ?? []).map((d) => [d.cell, d]));
  s.shapes.forEach((code, i) => {
    if (!code) return;
    const d = divers.get(i);
    const p = d ? wavDiverCentre(d) : { x: s.fx + f.slots[i]![0] + 14, y: s.fy + f.slots[i]![1] + 14 };
    const [, hh] = fleetHalf(s, i, !!d);
    const gap = lineY(s) - p.y - hh;
    const near = gap > 0 ? 1 - gap / 90 : 1 + (gap + 2 * hh) / 60;
    const k = Math.min(1, near);
    if (k <= 0 || gap < -110) return;
    const half = 78;
    for (const [th, a] of [[14, 0.16], [8, 0.3], [4, 0.85]] as const)
      box(c, p.x - half, ly - th / 2, half * 2, th, wash(c, p.x - half, 0, p.x + half, 0, [[0, inkAt(RED, 0)], [0.5, inkAt(RED, a * k)], [1, inkAt(RED, 0)]]));
    box(c, p.x - 34, ly - 1, 68, 2, wash(c, p.x - 34, 0, p.x + 34, 0, [[0, inkAt("#FFC0C8", 0)], [0.5, inkAt("#FFE0E4", k)], [1, inkAt("#FFC0C8", 0)]]));
  });
}

function bolts(c: Ctx, s: WavState, y: (v: number) => number): void {
  for (const b of s.reds) {
    const x = b.x / 256;
    const top = y(b.y / 256);
    const lean = ((b.v ?? 0) / (b.vy ?? s.redSpeed)) * 40;
    for (let n = 0; n < 5; n++) box(c, x - (n < 2 ? 2 : 1) - lean * ((n + 1) / 5), top - (n + 1) * 8, n < 2 ? 4 : 2, 8, inkAt("#FF3048", 0.62 - n * 0.12));
    halo(c, x, top + 6, 13, "#FF2C50", 0.75);
    // A pale leading edge points down even where the flare crosses a burst.
    box(c, x - 3, top - 1, 6, 14, "#520E2C");
    box(c, x - 2, top, 4, 12, "#FF3250");
    box(c, x - 1, top + 2, 2, 8, "#FFD1C0");
    box(c, x - 2, top + 9, 4, 3, "#FFF4DA");
  }
  for (const b of s.bolts) {
    if (b.hv) continue;
    const x = b.x / 256;
    const top = y(b.y / 256);
    const ink = b.df ? GOLD : CYAN;
    halo(c, x, top + 8, 14, ink, 0.55);
    box(c, x - 2, top, 4, 12, inkMix(ink, "#FFFFFF", 0.25));
    box(c, x - 1, top + 1, 2, 10, "#F0FFFF");
    if (s.rev === WAV_REV_BUILD) {
      // The signed bolt is one bright bar: the box that hits, and the light it leaves right behind it.
      box(c, x - 2, top + 12, 4, 11, inkAt(ink, 0.85));
      box(c, x - 1, top + 12, 2, 9, inkAt("#F0FFFF", 0.7));
      box(c, x - 1, top + 23, 2, 2, inkAt(ink, 0.6));
      continue;
    }
    box(c, x - 2, top + 12, 4, 4, inkAt(ink, 0.6));
    box(c, x - 1, top + 16, 2, 8, inkAt(ink, 0.45));
  }
}

function bursts(c: Ctx, s: WavState, y: (v: number) => number): void {
  const still = reducedMotion();
  for (const e of s.bursts) {
    const k = (s.tick - e.t) / 24;
    if (k >= 1 || k < 0) continue;
    const [x, cy] = [e.x, y(e.y)];
    const big = e.c === 4 ? 3.4 : 1;
    halo(c, x, cy, 48 * big, "#FF9A2C", 0.75 * (1 - k));
    fireball(c, x, cy, (still ? 22 : 13 + 15 * ease(k * 2)) * big, 1 - k ** 2, e.t);
    halo(c, x, cy, 24 * big, "#FFE65A", 0.9 * (1 - k));
    if (k > 0.45) disc(c, x, cy, (6 * k + 2) * big, inkAt("#FF9A2E", 1 - k));
    if (still) continue;
    // A cut plate has more inertia than the small pieces of hot metal.
    const travel = ease(k);
    const fall = k * k * big;
    for (const d of [-1, 1]) {
      const [dx, dy] = [d * (12 + 26 * travel) * big, (-8 - 15 * k) * big + 33 * fall];
      c.save();
      c.globalAlpha = 1 - k ** 3;
      c.translate(x + dx, cy + dy);
      c.rotate(d * (0.4 + travel * 2));
      fillShape(c, [[-13, -6], [10, -9], [14, 2], [3, 10], [-10, 5]], e.c === 3 ? "#D8D8F4" : "#FFA8D4");
      fillShape(c, [[-10, -4], [8, -7], [11, 1], [2, 7], [-8, 3]], e.c === 3 ? "#8E8EC0" : "#FF3C96");
      fillShape(c, [[-10, -4], [8, -7], [3, -2]], e.c === 3 ? "#D8D8F4" : "#FFD0E8");
      c.restore();
    }
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + e.t;
      const r = (10 + (i % 2 ? 28 : 38) * travel) * big;
      box(c, x + Math.cos(a) * r - 1, cy + Math.sin(a) * r + 15 * fall - 1, 3, 3, i % 2 ? "#FFF0A0" : "#FF9A2C");
    }
  }
}

/* ------------------------------------------------------------------ the finishes */

const line = (c: Ctx, ink: string, alpha: number, w: number, pts: readonly Point[], k = 1) => {
  if (k <= 0) return;
  neon(c, ink, alpha, w, () => {
    let left = pts.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - pts[i]![0], p[1] - pts[i]![1]), 0) * k;
    c.moveTo(pts[0]![0], pts[0]![1]);
    for (let i = 1; i < pts.length && left > 0; i++) {
      const [a, b] = [pts[i - 1]!, pts[i]!];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const part = Math.min(1, left / Math.max(0.01, d));
      c.lineTo(a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part);
      left -= d;
    }
  });
};
/** A pillar of light from a to b, `wa` and `wb` wide at its ends. */
function pillar(c: Ctx, a: Point, b: Point, wa: number, wb: number, ink: string, alpha: number, fade = 0): void {
  if (alpha <= 0) return;
  const d = Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1]));
  const [nx, ny] = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d];
  c.save();
  c.globalCompositeOperation = "lighter";
  for (const [k, al] of [[1.5, 0.18], [1, 0.42], [0.6, 0.35]] as const) {
    const [p, q] = [(wa / 2) * k, (wb / 2) * k];
    fillShape(c, [[a[0] + nx * p, a[1] + ny * p], [b[0] + nx * q, b[1] + ny * q], [b[0] - nx * q, b[1] - ny * q], [a[0] - nx * p, a[1] - ny * p]], wash(c, a[0], a[1], b[0], b[1], [[0, inkAt(ink, al * alpha)], [1, inkAt(ink, al * alpha * fade)]]));
  }
  c.restore();
}

/** The fighter drawn large and smooth, its middle at x, y. */
function flagship(c: Ctx, x: number, y: number, k: number, thrust: number): void {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  if (thrust > 0) {
    halo(c, 0, 30, 60, "#FFC24A", 0.5);
    for (const [w, len, ink, a] of [[18, 190, "#2C9CFF", 0.7], [13, 165, "#5CE8FF", 0.9], [9, 130, "#FFFFFF", 1]] as const)
      fillShape(c, [[-w, 24], [w, 24], [w * 0.55, 24 + len * thrust * 0.6], [0, 24 + len * thrust], [-w * 0.55, 24 + len * thrust * 0.6]], wash(c, 0, 24, 0, 24 + len * thrust, [[0, w === 13 ? "#FFE69C" : inkAt(ink, a)], [0.3, inkAt(ink, a)], [1, inkAt(ink, 0)]]));
  }
  const outline = "#3C6CA8";
  for (const d of [-1, 1]) {
    const s = (pts: readonly Point[]) => pts.map(([px, py]): Point => [px * d, py]);
    fillShape(c, s([[33, 14], [38, 14], [35.5, 26]]), "#58D8FF");
    fillShape(c, s([[9, -10], [22, -7], [30, -4], [30, 9], [10, 20]]), d < 0 ? "#FFFFFF" : "#D4DCEC");
    fillShape(c, s([[9, 10], [30, 5], [30, 9], [10, 20]]), "#F0B848");
    fillShape(c, s([[17, -16], [21, -16], [21, -4], [17, -4]]), "#44609C");
    fillShape(c, s([[30, -13], [38, -13], [38, 10], [30, 10]]), "#FFE27C");
    fillShape(c, s([[34, -13], [38, -13], [38, 10], [34, 10]]), d < 0 ? "#FFFFFF" : "#E8B038");
  }
  fillShape(c, [[-9, -18], [-6, -24], [6, -24], [9, -18], [9, 14], [5, 20], [-5, 20], [-9, 14]], outline);
  fillShape(c, [[-7, -18], [-4, -22], [4, -22], [7, -18], [7, 13], [4, 18], [-4, 18], [-7, 13]], wash(c, -7, 0, 7, 0, [[0, "#D8FCFF"], [0.5, "#7CDCFF"], [1, "#3C88E0"]]));
  fillShape(c, [[-5, -17], [-1, -17], [-1, -4], [-5, -4]], "#F0FFFF");
  fillShape(c, [[-5, -25], [0, -39], [5, -25]], "#FFFFFF");
  fillShape(c, [[-6, 19], [6, 19], [6, 25], [-6, 25]], "#FFD87C");
  c.restore();
}

/** The mothership's pieces where they come to rest: the middle and shape of each, view units on the tall phone. */
const WRECKS: readonly { at: Point; shape: readonly Point[]; light: readonly Point[]; gem?: readonly Point[]; violet?: boolean }[] = [
  { at: [68, 320], shape: [[-24, -52], [10, -68], [34, -48], [37, -14], [80, 32], [50, 44], [0, 66], [-38, 12], [-30, -36]], light: [[-24, -52], [10, -68], [34, -48], [-10, -34], [-28, 26], [-38, 12]] },
  { at: [320, 285], shape: [[8, -65], [40, -48], [50, 10], [20, 62], [-4, 40], [-60, 20], [-56, -14], [-14, -34]], light: [[8, -65], [40, -48], [50, 10], [36, 0], [24, -40], [2, -44]] },
  { at: [62, 474], shape: [[-46, 34], [-34, -10], [2, -32], [30, -28], [14, -8], [46, 16], [6, 42], [-24, 10], [-38, 14]], light: [[-34, -10], [2, -32], [10, -28], [-24, 0]], violet: true },
  { at: [334, 468], shape: [[-46, 8], [6, -34], [40, -10], [46, 32], [22, -2], [-12, 28]], light: [[6, -34], [40, -10], [46, 32], [38, 4], [8, -22]], violet: true },
  { at: [126, 612], shape: [[-60, -10], [-18, -28], [-6, -56], [6, -40], [46, -30], [62, -4], [38, 10], [38, 46], [4, 34], [-26, 46]], light: [[-18, -28], [-6, -56], [6, -40], [-6, -30], [-22, -18]], gem: [[38, 6], [28, 20], [38, 32]] },
  { at: [282, 624], shape: [[-58, 16], [-44, -20], [-6, -32], [8, -52], [40, -32], [56, 12], [38, 46], [-46, 36]], light: [[-44, -20], [-6, -32], [8, -52], [2, -30], [-38, -12]], gem: [[-46, 30], [-40, 20], [-26, 18], [-18, 26], [-28, 36], [-40, 34]] },
  { at: [58, 716], shape: [[-62, 0], [-16, -34], [30, -34], [64, -42], [34, 20], [10, 36], [-60, 38], [-44, 26]], light: [[34, 20], [10, 36], [-60, 38], [-36, 22]] },
  { at: [194, 748], shape: [[-64, 32], [-10, -26], [16, -46], [54, -44], [64, 0], [46, 26], [20, 20], [-10, 46], [-26, 16]], light: [[-10, -26], [16, -46], [54, -44], [30, -36], [0, -18]] },
];
function wreck(c: Ctx, i: number, x: number, y: number, turn: number, alpha: number): void {
  if (alpha <= 0) return;
  const w = WRECKS[i]!;
  c.save();
  c.globalAlpha = alpha;
  c.translate(x, y);
  c.rotate(turn);
  c.lineJoin = "round";
  const path = () => {
    c.beginPath();
    w.shape.forEach(([a, b], n) => (n ? c.lineTo(a, b) : c.moveTo(a, b)));
    c.closePath();
  };
  c.strokeStyle = "#0E0C20";
  c.lineWidth = 7;
  path();
  c.stroke();
  fillShape(c, w.shape, wash(c, 0, -60, 0, 60, [[0, "#8486B0"], [1, "#444670"]]));
  fillShape(c, w.light, "#C8CAE6");
  if (w.violet) fillShape(c, [[-18, 6], [14, -8], [40, 14], [6, 34]], "#6A2C9C");
  if (w.gem) fillShape(c, w.gem, PINK);
  c.save();
  path();
  c.clip();
  fillShape(c, [[-70, 30], [0, -6], [70, 26], [70, 80], [-70, 80]], "rgba(28,26,56,0.4)");
  c.strokeStyle = "rgba(16,14,34,0.75)";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-34, 14);
  c.lineTo(-6, -4);
  c.moveTo(20, -20);
  c.lineTo(36, 14);
  c.stroke();
  c.restore();
  // The torn edges still glow.
  const torn = w.shape.slice(Math.ceil(w.shape.length / 3) - 1);
  c.restore();
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  neon(c, "#FFAA48", alpha * 0.8, 1.5, () => torn.forEach(([a, b], n) => (n ? c.lineTo(a, b) : c.moveTo(a, b))));
  c.restore();
}

interface Scene {
  s: WavState;
  h: number;
  y: (v: number) => number;
  /** The ship, and the boss's middle. */
  sx: number;
  sy: number;
  bx: number;
  by: number;
}
/** The fighter's flight up through the break: where it is, and how large. */
function flight(n: Scene, t: number): { x: number; y: number; k: number } {
  const k = from(t, 180, 620) ** 2;
  return { x: n.sx + (W / 2 - n.sx) * k, y: n.sy + (n.h * 0.152 - n.sy) * k, k: 0.76 };
}
/** How much of the ship's own blast is up. */
const blast = (t: number) => from(t, 40, 480) * (1 - from(t, 1300, 1800));
/** The finishes' wide light, painted in the pixels under the crisp lines: it costs little there. */
function glow(c: Ctx, n: Scene, e: SignedEnd): void {
  const t = e.ms;
  const { bx, by, sx, sy, h } = n;
  if (e.won) {
    const glare = from(t, 120, 620) * (1 - from(t, 1650, 2300));
    const wide = from(t, 800, 1200);
    halo(c, bx, by, 118 + 92 * wide, "#FFB02C", 0.95 * glare);
    if (glare > 0) disc(c, bx, by, 178 * ease(from(t, 60, 620)), inkAt("#FF7A5C", 0.16 * glare));
    halo(c, bx, by, 80 + 40 * wide, "#FFF0A0", 0.8 * glare);
    // Tongues of red light stand up out of the break.
    for (const [i, dx] of [-68, -34, 0, 34, 68].entries()) {
      const tall = (150 - Math.abs(dx) * 0.7) * glare;
      fillShape(c, [[bx + dx * 0.5 - 14, by], [bx + dx * 1.3, by - tall], [bx + dx * 0.5 + 14, by]], wash(c, 0, by, 0, by - tall, [[0, "rgba(255,150,60,0.7)"], [1, i % 2 ? "rgba(255,70,50,0.06)" : "rgba(255,90,60,0.2)"]]));
    }
    const f = flight(n, t);
    halo(c, bx, by, 96 + 74 * wide, "#FFD860", 0.95 * from(t, 420, 900) * (1 - from(t, 1450, 2150)));
    halo(c, f.x, f.y, 90, "#FFF4B0", 0.9 * from(t, 700, 1200) * (1 - from(t, 1600, 2300)));
    halo(c, W / 2, h * 0.7, 130, "#D04CC0", 0.3 * from(t, 900, 1700));
  } else if (e.cause === "ship") {
    const wreckage = from(t, 420, 800);
    halo(c, sx, sy, 96, "#FF4CB4", wreckage);
    halo(c, sx, sy - 6, 78, "#FF5AA4", 0.9 * wreckage);
    halo(c, sx + 2, sy - 6, 58, "#FFB82C", wreckage);
    const blow = blast(t);
    if (blow <= 0) return;
    const r = 158 * ease(from(t, 40, 520));
    disc(c, sx, sy, r, inkAt("#B070FF", 0.16 * blow));
    disc(c, sx, sy, r * 0.62, inkAt("#FF6A9C", 0.22 * blow));
    halo(c, sx, sy, 175, "#FF8A2C", 0.95 * blow);
    halo(c, sx, sy, 110, "#FFD84A", 0.8 * blow);
    halo(c, sx, sy, 84, "#FFE24C", blow * from(t, 420, 1000));
  }
}
function winNeon(c: Ctx, n: Scene, e: SignedEnd): void {
  const t = e.ms;
  const { bx, by, h } = n;
  // Pieces of the hull fall away below.
  WRECKS.forEach((w, i) => {
    const on = from(t, 700 + i * 60, 1250 + i * 60);
    const k = ease(from(t, 600, 2600));
    const y = w.at[1] * (h / 792);
    wreck(c, i, bx + (w.at[0] - bx) * (0.72 + 0.28 * k), by + (y - by) * (0.7 + 0.3 * k), (i % 2 ? -1 : 1) * 0.5 * (1 - k), on);
  });
  const f = flight(n, t);
  const beams = from(t, 420, 1000) * (1 - from(t, 2620, 3180));
  for (const d of [-1, 1]) pillar(c, [W / 2 + d * 6, h * 0.152 + 34], [W / 2 + d * (W * 0.47), h + 10], 18, 40, "#54CCFF", beams * 1.15, 0.45);
  pillar(c, [W / 2, h * 0.152 + 40], [W / 2, h], 14, 46, "#7C6CFF", from(t, 420, 1000) * 0.75, 0.1);
  // The core goes, then the rest of it, one after another.
  const glare = from(t, 120, 620) * (1 - from(t, 1650, 2300));
  const wide = from(t, 800, 1200);
  ring(c, "#FFC8A0", 0.8 * glare, 1.8, bx, by, 178 * ease(from(t, 60, 620)));
  const blasts: readonly (readonly [number, number, number, number])[] = [[0, 10, 62, 120], [-112, -8, 36, 60], [112, -10, 38, 240], [-66, 26, 30, 420], [66, 20, 26, 560], [-20, -22, 40, 760], [128, 30, 24, 900], [-130, 32, 24, 980], [48, 2, 34, 1100]];
  for (const [i, [dx, dy, r, at]] of blasts.entries()) {
    const k = from(t, at, at + 1250);
    if (k <= 0 || k >= 1) continue;
    const a = Math.min(1, (1 - k) * 1.8);
    halo(c, bx + dx, by + dy, r * 2.6, "#FFD23C", 0.8 * a);
    for (let q = 0; q < 14; q++) {
      const an = (q / 14) * TAU + i;
      const len = r * (1.5 + ((q * 5 + i) % 4) * 0.4) * ease(k * 2.4);
      c.globalAlpha = 0.75 * a;
      fillShape(c, [[bx + dx + Math.cos(an - 0.05) * 8, by + dy + Math.sin(an - 0.05) * 8], [bx + dx + Math.cos(an) * len, by + dy + Math.sin(an) * len], [bx + dx + Math.cos(an + 0.05) * 8, by + dy + Math.sin(an + 0.05) * 8]], "#FFF0A8");
    }
    c.globalAlpha = 1;
    fireball(c, bx + dx, by + dy, r * ease(k * 3), a, i);
    ring(c, GOLD, 0.85 * a, 1.8, bx + dx, by + dy, r * (0.9 + 1.2 * ease(k)));
    ring(c, "#FFF2B0", 0.6 * a, 1.2, bx + dx, by + dy, r * (0.6 + 0.8 * ease(k)));
  }
  // Long spokes and a white heart while it all goes.
  const spokes = from(t, 420, 1000) * (1 - from(t, 1500, 2200));
  if (spokes > 0) {
    for (let i = 0; i < 44; i++) {
      const an = (i / 44) * TAU + 0.05;
      const len = (96 + ((i * 29) % 90)) * ease(spokes);
      c.globalAlpha = spokes * (i % 3 ? 0.34 : 0.6);
      fillShape(c, [[bx + Math.cos(an - 0.04) * 22, by + Math.sin(an - 0.04) * 22], [bx + Math.cos(an) * len, by + Math.sin(an) * len * 0.8], [bx + Math.cos(an + 0.04) * 22, by + Math.sin(an + 0.04) * 22]], i % 3 ? "#FFD860" : "#FFF6C8");
    }
    c.globalAlpha = 1;
    halo(c, bx, by, 96, "#FFFFFF", 0.7 * spokes);
  }
  // Rings leave the break at one speed, one behind another.
  for (const [i, at] of [640, 880, 1120, 1360].entries()) {
    const d = 0.15 * (t - at);
    if (d > 0 && d < 215) ring(c, i % 2 ? GOLD : "#48E4FF", Math.min(1, d / 20) * (1 - from(d, 130, 215)), 2, bx, by + 30, d, d * 1.42);
  }
  // The hull's middle burns white, with long spokes, and the ship comes up out of it.
  const hot = from(t, 420, 900) * (1 - from(t, 1450, 2150));
  if (hot > 0) {
    for (let q = 0; q < 30; q++) {
      const an = (q / 30) * TAU + 0.08;
      const len = (84 + ((q * 37) % 90)) * ease(from(t, 420, 1100));
      c.globalAlpha = 0.6 * hot;
      fillShape(c, [[bx + Math.cos(an - 0.05) * 14, by + Math.sin(an - 0.05) * 14], [bx + Math.cos(an) * len, by + Math.sin(an) * len], [bx + Math.cos(an + 0.05) * 14, by + Math.sin(an + 0.05) * 14]], q % 3 ? "#FFE48A" : "#FFFFFF");
    }
    c.globalAlpha = 1;
  }
  // The ship goes in through the break, and stands out of the light above it.
  const seen = Math.max(1 - from(t, 480, 620), from(t, 980, 1400));
  if (seen > 0) {
    c.save();
    c.globalAlpha = seen;
    flagship(c, f.x, f.y, f.k, from(t, 180, 500));
    c.restore();
  }
  if (hot <= 0) return;
  c.save();
  c.globalCompositeOperation = "lighter";
  halo(c, f.x, f.y + 34, 80 + 50 * wide, "#FFB43C", 0.6 * hot);
  for (let q = 0; q < 26; q++) {
    const an = (q / 26) * TAU + 0.12;
    const len = 70 + ((q * 41) % 96);
    c.globalAlpha = 0.45 * hot;
    fillShape(c, [[f.x + Math.cos(an - 0.09) * 20, f.y + 26 + Math.sin(an - 0.09) * 20], [f.x + Math.cos(an) * len, f.y + 26 + Math.sin(an) * len * 0.8], [f.x + Math.cos(an + 0.09) * 20, f.y + 26 + Math.sin(an + 0.09) * 20]], q % 2 ? "#FFD860" : "#FFF6C8");
  }
  c.globalAlpha = 1;
  halo(c, f.x, f.y + 34, 92, "#FFF6C8", 0.5 * hot);
  halo(c, f.x, f.y + 34, 66, "#FFFFFF", 0.7 * hot);
  halo(c, f.x, f.y + 30, 44, "#FFFFFF", 0.8 * hot);
  c.restore();
}

const CRACKS: readonly (readonly Point[])[] = [
  [[-10, -34], [-28, -60], [-12, -104], [-34, -140], [-24, -196], [-46, -236], [-38, -270]],
  [[8, -40], [20, -84], [4, -120], [14, -150], [2, -186], [10, -214]],
  [[34, -30], [64, -72], [86, -132], [104, -166], [150, -196], [156, -256], [140, -300]],
  [[52, -20], [110, -56], [150, -108], [200, -110], [246, -146], [320, -168]],
  [[60, -6], [120, -30], [180, -28], [214, -44], [250, -20], [330, -34]],
  [[-40, -14], [-84, -40], [-130, -46], [-190, -90]],
  [[-56, -4], [-120, -16], [-220, -8]],
];
function lineNeon(c: Ctx, n: Scene, e: SignedEnd): void {
  const t = e.ms;
  const { s, y } = n;
  const f = s.fleet!;
  // The ship that got through: the lowest one, at its real place on the line.
  let x = W / 2;
  let low = -1;
  s.shapes.forEach((code, i) => {
    if (code && !(s.divers ?? []).some((d) => d.cell === i) && f.slots[i]![1] > low) {
      low = f.slots[i]![1];
      x = s.fx + f.slots[i]![0] + 14;
    }
  });
  const ly = y(lineY(s));
  const run = ease(from(t, 120, 760));
  const [x0, x1] = [x - x * run, x + (W - x) * run];
  // Light stands up along the line.
  const rise = from(t, 860, 1800), dim = 1 - from(t, 2650, 3180);
  for (let i = 0; i < 14; i++) {
    const px = 12 + i * 28;
    const tall = (90 + ((i * 53) % 7) * 26) * ease(rise) * (n.h / 792);
    if (tall > 4 && dim > 0) fillShape(c, [[px - 6, ly], [px, ly - tall], [px + 6, ly]], wash(c, 0, ly, 0, ly - tall, [[0, inkAt("#FF5CF0", 0.85 * dim)], [1, inkAt("#FF5CF0", 0.05 * dim)]]));
  }
  for (const [i, steps] of CRACKS.entries()) line(c, "#FF4868", 0.95, i < 4 ? 2 : 1.6, [[x, ly], ...steps.map(([dx, dy]): Point => [x + (x > W / 2 ? -dx : dx), ly + dy * (n.h / 792)])], from(t, 760 + i * 120, 1900 + i * 110));
  fillShape(c, [[x0, ly - 14], [x1, ly - 14], [x1, ly + 14], [x0, ly + 14]], wash(c, 0, ly - 14, 0, ly + 14, [[0, inkAt("#FF3C8C", 0)], [0.5, inkAt("#FF3C8C", 0.55)], [1, inkAt("#FF3C8C", 0)]]));
  line(c, "#FF3C74", 1, 4, [[x0, ly], [x1, ly]]);
  // Sparks thrown up the field.
  for (let i = 0; i < 7; i++) {
    const k = from(t, 420 + i * 130, 1700 + i * 170);
    if (k <= 0 || k >= 1) continue;
    const a = 0.12 + i * 0.13;
    const d = x > W / 2 ? -1 : 1;
    const [px, py] = [x + d * Math.cos(a) * 380 * ease(k), ly - Math.sin(a) * 300 * ease(k)];
    line(c, "#D050FF", 0.4 * (1 - k), 1.4, [[x, ly], [px, py]]);
    star(c, px, py, 20, "#FF80F0", Math.min(1, (1 - k) * 3));
  }
  const pop = from(t, 60, 360);
  halo(c, x, ly, 96, "#FF3CA0", 0.95 * pop);
  halo(c, x, ly, 40, "#FFC0E8", 0.8 * pop);
  ring(c, "#FF7098", 0.9 * pop, 2, x, ly, 42 * ease(pop));
  neon(c, "#FF7098", 0.55 * pop, 1.2, () => {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      c.moveTo(x + Math.cos(a) * 14, ly + Math.sin(a) * 14);
      c.lineTo(x + Math.cos(a) * 42 * pop, ly + Math.sin(a) * 42 * pop);
    }
  });
  star(c, x, ly, 62 + 30 * (1 - from(t, 300, 900)), "#FF9CC0", pop);
  disc(c, x, ly, 12 * pop, "#FFFFFF");
}

/** The formation's six columns across the field, each from under its lowest ship (from under the boss, if it is up). */
function columns({ s, y, h, by }: Scene): Point[] {
  const f = s.fleet!;
  const feet = s.shapes.flatMap((code, k) => (code && !(s.divers ?? []).some((d) => d.cell === k) ? [y(s.fy + f.slots[k]![1] + 34)] : []));
  const top = s.boss ? by + 46 : Math.min(h * 0.55, feet.length ? Math.max(...feet) : y(210));
  return Array.from({ length: 6 }, (_, i): Point => [35 + i * 64, top]);
}
function shipNeon(c: Ctx, n: Scene, e: SignedEnd): void {
  const t = e.ms;
  const { s, sx, sy, h } = n;
  // The formation's guns still burn down on the place.
  const guns = from(t, 280, 900) * (1 - from(t, 2500, 3180));
  for (const [x, y0] of columns(n)) if (y0 < sy - 40) pillar(c, [x, y0], [x, Math.min(sy - 20, y0 + 380 * (h / 792))], 6, 5, "#FF3C78", guns * 1.15, 0.05);
  // What is left of the ship.
  const settle = ease(from(t, 500, 1700));
  const wreckage = from(t, 420, 800);
  if (wreckage > 0) {
    c.save();
    c.globalAlpha = wreckage;
    const piece = (x: number, y: number, turn: number, shapes: readonly (readonly [string, readonly Point[]])[]) => {
      c.save();
      c.translate(sx + x * settle, sy + y * settle);
      c.rotate(turn * settle);
      c.scale(1.25, 1.25);
      for (const [ink, pts] of shapes) fillShape(c, pts, ink);
      c.restore();
    };
    for (const d of [-1, 1]) {
      const m = (pts: readonly Point[]): Point[] => pts.map(([a, b]) => [a * d, b]);
      piece(d * 48, d < 0 ? 16 : 6, d * 0.5, [["#1A1430", m([[-14, -12], [16, -10], [18, 14], [-10, 14]])], ["#F0E4D0", m([[-12, -9], [10, -8], [12, 5], [-14, 4]])], ["#E0A040", m([[-14, 3], [12, 4], [10, 9], [-6, 11]])], ["#FFD45A", m([[10, -10], [16, -10], [16, 13], [10, 13]])]]);
    }
    piece(18, -40, 0.7, [["#241A34", [[-8, 8], [-6, -8], [0, -20], [7, -8], [8, 8]]], ["#FFFFFF", [[-5, 6], [-4, -6], [0, -15], [3, -6], [3, 6]]]]);
    const b = e.still ? 0 : Math.sin(performance.now() / 90) * 3;

    fireball(c, sx + 2, sy + 1, 30, 0.6, 1.1);
    halo(c, sx + 3, sy + 1, 30, "#FFE66A", 1);
    flame(c, sx - 5, sy + 14, 24, -(50 + b), ["#FFB02C", "#FFE24C", "#FFFFF0"]);
    flame(c, sx + 11, sy + 12, 18, -(40 - b), ["#FFB02C", "#FFE24C", "#FFFFF0"]);
    piece(-14, 24, -0.45, [["#5C3420", [[-13, -14], [13, -14], [10, 13], [-10, 13]]], ["#E4DCF4", [[-9, -11], [8, -11], [6, 8], [-6, 8]]], ["#FFC848", [[-8, 7], [8, 7], [7, 13], [-7, 13]]]]);
    c.restore();
  }
  // The blast, inside its bubble.
  const blow = blast(t);
  if (blow > 0) {
    const r = 158 * ease(from(t, 40, 520));
    ring(c, "#FFD8E8", 0.75 * blow, 2, sx, sy, r);
    c.save();
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU + 0.05;
      const len = (120 + ((i * 41) % 13) * 7) * ease(blow);
      const at = (d: number, o: number): Point => [sx + Math.cos(a + o) * d, sy + Math.sin(a + o) * d];
      c.globalAlpha = (i % 3 ? 0.5 : 0.85) * blow;
      fillShape(c, [at(30, -0.05), at(len * 0.55, -0.045), at(len, 0), at(len * 0.55, 0.045), at(30, 0.05)], i % 2 ? "#FF9A4C" : "#FF6A8C");
    }
    c.restore();
    for (const [q, at] of [[0.52, 160], [0.78, 420]] as const) ring(c, "#FF9A4C", 0.8 * blow * from(t, at, at + 300), 2, sx, sy, r * q);
    fireball(c, sx, sy, 66 * ease(blow), blow, 0.4);
    // The heart of it turns white gold.
    const heart = blow * from(t, 420, 1000);
    halo(c, sx, sy, 40, "#FFFFE0", heart);
    star(c, sx, sy, 58, "#FFE65A", heart);
  }
  for (const at of [320, 620, 920, 1220]) {
    const k = from(t, at, at + 1750);
    if (k > 0 && k < 1) ring(c, "#FF9A4C", Math.min(1, (1 - k) * 2), 2.2, sx, sy, 40 + 210 * k, 40 + 500 * k * (h / 792));
  }
  ring(c, "#FF9C80", 0.9 * from(t, 1300, 1900), 2.2, sx, sy, 51);
}

function clockNeon(c: Ctx, n: Scene, e: SignedEnd): void {
  const t = e.ms;
  const { h } = n;
  const cols = columns(n);
  const xs = cols.map(([x]) => x);
  const top = cols[0]![1];
  const stop = h * 0.731;
  // Light comes down from every column to the line where the clock stops the field, the left one first.
  const smooth = (k: number) => k * k * (3 - 2 * k);
  const lit = from(t, 260, 800);
  const last = 1 - from(t, 2450, 2980);
  const row = xs.map((x, i): Point => {
    const late = (400 * i) / Math.max(1, xs.length - 1);
    return [x, top + 40 + (stop - top - 40) * smooth(from(t, 250 + late, 1950 + late * 1.25))];
  });
  for (const [x, at] of row) {
    pillar(c, [x, top], [x, at], 14, 28, "#A868FF", lit * last * 1.15, 0.2);
    halo(c, x, at, 58, "#40C8FF", 0.6 * lit * last);
  }
  line(c, "#6CDCFF", 0.5 * lit * last, 1.6, [[0, row[0]![1] * 1.5 - row[1]![1] * 0.5], ...row, [W, row.at(-1)![1] * 1.5 - row.at(-2)![1] * 0.5]]);
  for (const [x, at] of row) star(c, x, at, 30, "#A0F0FF", lit * last);
  const close = from(t, 440, 1720);
  for (const d of [0, 1]) {
    const x = d ? W - (W / 2) * close : (W / 2) * close;
    const from0 = d ? W : 0;
    fillShape(c, [[from0, stop - 12], [x, stop - 12], [x, stop + 12], [from0, stop + 12]], wash(c, 0, stop - 12, 0, stop + 12, [[0, "rgba(40,170,255,0)"], [0.5, "rgba(40,170,255,0.5)"], [1, "rgba(40,170,255,0)"]]));
    line(c, "#38C8FF", 1, 3.4, [[from0, stop], [x, stop]]);
    if (close > 0 && close < 1) star(c, x, stop, 28, "#90ECFF", 1);
  }
}

/* ------------------------------------------------------------------ the frame */

/** Wavefront's whole field for wavRev 19, in the arena's box (CSS px). */
export function drawSignedFleet(ctx: Ctx, s: WavState, size: { width: number; height: number }): void {
  const scale = size.width / W;
  const h = size.height / scale;
  const f = s.fleet!;
  const t = clock(s.tick);
  const y = fleetCamera(s, h);
  const memo = remember(ctx, s);
  const ended = s.ended !== 0 || s.tick >= FLEET_RUN_TICKS;
  const end = signedEnd(ctx, "wavefront", ended, s.tick, () => wavefrontOutcome(s), WAVEFRONT_FINISH_MS);
  const big = !!s.boss?.flagship;
  const n: Scene = { s, h, y, sx: s.shipX, sy: y(FLEET_SHIP_Y), bx: s.boss ? s.boss.x + fleetBossW(f.stage, s.rev) / 2 : W / 2, by: y(WAV_BOSS_Y + fleetBossH(f.stage, s.rev)) - (big ? 78 : 24) };
  const ms = end?.ms ?? 0;
  const marks: Mark[] = [];
  const wave = fleetWaveOf(f.stage);
  noteHud({ label: "Wave", value: wave < 0 ? (big ? "Mothership" : "Gunship") : `${wave + 1} of 5`, main: true });
  ctx.save();
  ctx.scale(scale, scale);
  sky(ctx, h, f.stage, s.enter ?? 0, t);
  pixelStage(ctx, "wavefront-fleet", W, h, 0.26, (pass) => {
    const { c, grid } = pass;
    if (!end) redLine(c, s, y);
    if (end?.cause === "ship") box(c, 0, y(lineY(s)) - 1, W, 2, inkAt("#FF5C8C", 0.6 * from(ms, 300, 900)));
    if (!end?.won || ms <= 300) boss(c, s, y, memo, t, 1);
    else if (ms < 1250) {
      // The hull tears down the middle and its halves part.
      const tear = ease(from(ms, 300, 950));
      for (const d of [-1, 1]) {
        c.save();
        c.translate(n.bx + d * 40 * tear, n.by + 14 * tear);
        c.rotate(d * 0.2 * tear);
        c.translate(-n.bx, -n.by);
        c.beginPath();
        c.rect(d < 0 ? -60 : n.bx, -200, n.bx + 60, h + 200);
        c.clip();
        boss(c, s, y, memo, t, 1 - from(ms, 850, 1250));
        c.restore();
      }
    }
    if (!end?.won) fleet(c, grid.g, s, y, t, marks);
    if (end) glow(c, n, end);
    if (s.saucerDir) {
      const x = s.saucerX / 256;
      halo(c, x, y(62), 34, "#9C4CFF", 0.5);
      ship(c, grid.g, "saucer", x, y(62));
      marks.push({ text: f.gift === GIFT_SPREAD ? "S" : "+", x, y: y(62) + 16, ink: "#FFFFFF" });
    }
    for (const p of s.pickups ?? []) {
      const [x, py] = [p.x / 256, y(p.y / 256)];
      halo(c, x, py, 24, CYAN, 0.7);
      box(c, x - 8, py - 8, 16, 16, "#C8FFFF");
      box(c, x - 6, py - 6, 12, 12, "#0C2A4C");
      marks.push({ text: p.k === GIFT_SPREAD ? "S" : "+", x, y: py, ink: "#7CF4FF" });
    }
    // The shots of the last tick go out as the mothership does.
    const left = end?.won ? 1 - from(ms, 0, 300) : 1;
    if (left > 0) {
      c.globalAlpha = left;
      bolts(c, s, y);
      heavy(c, memo, s, y);
      if (!end?.won) bursts(c, s, y);
      c.globalAlpha = 1;
    }
    const gone = end?.cause === "ship" ? ms > 180 : end?.won ? ms > 260 : false;
    if (!gone) hero(c, grid.g, s, n.sx, n.sy, t);
    if (!end) {
      const { shield } = s;
      /** Rings stand as far off the signed ship as off the smaller one. */
      const more = signedSize(s) ? 7 : 0;
      if (shield) {
        halo(c, n.sx, n.sy, 44, CYAN, 0.3);
        c.strokeStyle = inkAt("#7CF4FF", 0.75);
        c.lineWidth = 2;
        c.beginPath();
        c.arc(n.sx, n.sy, 34 + more, 0, TAU);
        c.stroke();
      }
      if (s.chargeAt) {
        // The hold: a ring that fills round the ship, gold when the blast is ready.
        const k = Math.min(1, (s.tick - s.chargeAt) / T.chargeTicks);
        const ink = k === 1 ? GOLD : CYAN;
        halo(c, n.sx, n.sy - 22 - more, 10 + 16 * k, ink, 0.4 + 0.5 * k);
        disc(c, n.sx, n.sy - 24 - more, 1 + 4 * k, "#FFFFFF");
        c.lineWidth = 3;
        c.strokeStyle = "rgba(40,50,90,0.7)";
        c.beginPath();
        c.arc(n.sx, n.sy, 40 + more, 0, TAU);
        c.stroke();
        c.strokeStyle = ink;
        c.beginPath();
        c.arc(n.sx, n.sy, 40 + more, -Math.PI / 2, -Math.PI / 2 + TAU * k);
        c.stroke();
      }
      if (f.pulse > 0) {
        // The pulse, exactly as far as it turns bolts back.
        const top = y(lineY(s) - T.deflectPx);
        const foot = Math.min(y(FLEET_SHIP_Y + fleetBody(s.rev).shipH / 2 + T.deflectPx), h);
        const half = fleetBody(s.rev).shipW / 2 + T.deflectPx;
        const k = f.pulse / T.deflectTicks;
        box(c, n.sx - half, top, half * 2, foot - top, inkAt(GOLD, 0.22 * k));
        c.strokeStyle = inkAt("#FFE27C", 0.4 + 0.6 * k);
        c.lineWidth = 3;
        c.strokeRect(n.sx - half, top, half * 2, foot - top);
      }
      const hit = s.tick - f.hitTick;
      if (hit >= 0 && hit < 20) {
        halo(c, n.sx, n.sy, 90, RED, 0.9 * (1 - hit / 20));
        fireball(c, n.sx, n.sy, 26 * (1 - hit / 24), 1 - hit / 20, hit * 0.05);
      }
    }
    hud(c, grid.g, s, 1 / scale);
  });
  if (!end || !end.box)
    for (const m of marks) {
      if (m.plate) {
        ctx.fillStyle = "rgba(14,10,34,0.82)";
        ctx.fillRect(m.x - 8, m.y - 8, 16, 16);
      }
      label(ctx, m.text, m.x + 0.5, m.y + 1, m.ink, "center", 12);
    }
  if (end) {
    if (end.won) winNeon(ctx, n, end);
    else if (end.cause === "line") lineNeon(ctx, n, end);
    else if (end.cause === "ship") shipNeon(ctx, n, end);
    else clockNeon(ctx, n, end);
    boxDim(ctx, end, W, h);
    bankedSign(ctx, end, W, h, end.won ? 0.663 : 0.697);
  }
  ctx.restore();
}
