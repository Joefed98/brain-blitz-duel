/**
 * Outpost's painted army (display only; December 2026 look): the pictures in public/outpost/army/, made ready to stand in
 * for the code-shaded solids of outpostArmy.ts. Each is asked for the first time the valley is drawn. Until it has come,
 * for good if it never comes, and wherever there is no `Image` (a check in Bun, a worker), `paintOf` answers null and the
 * renderer draws the solid instead, so nothing recorded before these pictures changes.
 *
 * A picture shows a piece from one side only. Bikes, cars, helicopters and the Bolt's guns are turned on the ground
 * (`drawPaint`); soldiers, the Frost and the Mortar stand upright and only face left or right. A tower's picture has a
 * base painted in, with its ring always full: the gun alone is cut from it, and the game's own base, whose ring fills as
 * the special charges, stays under it. The set's core.webp is not used: the signed core is the building outpostArmy.ts
 * already models, and the picture is of another.
 */
import { SEE_Y } from "./outpostSolid";

type Ctx = CanvasRenderingContext2D;
type Poly = readonly (readonly [number, number])[];
export type PaintName =
  | "infantry" | "bike" | "car" | "carrier" | "heli"
  | "bolt" | "arc" | "lance" | "frost" | "glacier" | "shatter" | "mortar" | "cluster" | "skyburst";

export interface Paint {
  /** The piece as the valley draws it (a tower without its base). */
  img: CanvasImageSource;
  /** With the power off. */
  off: CanvasImageSource;
  /** Its outline in black, small, so it lies soft on the grass. */
  shade: CanvasImageSource;
  /** The whole picture as painted (the tray, the wave strip). */
  whole: HTMLImageElement;
  w: number;
  h: number;
}
interface Piece {
  /** The point (picture px) that stands on the game's own point, and units to a picture px. */
  at: readonly [number, number];
  k: number;
  /** The way it faces in the picture, degrees on the ground (absent: it stands upright and is only mirrored). */
  yaw?: number;
  /** A tower: what is gun and not base; and where its shot leaves (picture px). */
  gun?: Poly;
  mouth?: readonly [number, number];
}
export const PIECES: Record<PaintName, Piece> = {
  infantry: { at: [46, 81.5], k: 0.4 },
  bike: { at: [90, 66], k: 0.314, yaw: 212.4 },
  car: { at: [56.5, 78], k: 0.55, yaw: 235.6 },
  carrier: { at: [53.5, 83.5], k: 0.384 },
  heli: { at: [59, 46], k: 0.554, yaw: 211.9 },
  bolt: {
    at: [80, 66], k: 0.227, yaw: -45.8,
    gun: [[0, 0], [183, 0], [183, 60], [147, 60], [146, 80], [141, 81], [150, 94], [168, 112], [177, 117], [180, 126], [176, 135], [168, 139], [161, 134], [156, 126], [126, 98], [120, 98], [152, 125], [159, 134], [158, 143], [151, 152], [144, 151], [136, 145], [133, 138], [107, 114], [97, 108], [90, 99], [88, 117], [77, 122], [62, 122], [57, 116], [40, 106], [36, 98], [37, 84], [30, 80], [22, 70], [0, 70]],
  },
  arc: {
    at: [74, 62], k: 0.255, yaw: -45.2,
    gun: [[0, 0], [167, 0], [167, 55], [148, 55], [147, 78], [144, 81], [150, 87], [149, 96], [143, 103], [150, 112], [149, 122], [142, 129], [133, 130], [127, 124], [123, 127], [118, 131], [110, 130], [102, 118], [97, 113], [92, 121], [79, 121], [72, 115], [70, 111], [60, 111], [48, 104], [37, 98], [36, 88], [28, 86], [19, 78], [19, 60], [0, 60]],
  },
  lance: {
    at: [72, 62], k: 0.196, yaw: -46.2,
    gun: [[0, 0], [140, 0], [140, 100], [144, 107], [173, 135], [181, 140], [211, 162], [212, 174], [202, 188], [189, 189], [178, 174], [167, 161], [157, 155], [137, 135], [127, 125], [117, 121], [111, 115], [104, 106], [99, 104], [98, 119], [92, 122], [71, 113], [70, 105], [51, 103], [32, 93], [31, 79], [17, 70], [0, 60]],
  },
  frost: {
    at: [77, 115], k: 0.235, mouth: [78, 24],
    gun: [[0, 0], [161, 0], [161, 60], [146, 66], [146, 86], [140, 93], [133, 95], [140, 104], [155, 116], [158, 127], [153, 139], [142, 146], [131, 143], [122, 132], [108, 124], [103, 119], [96, 123], [88, 125], [78, 120], [66, 110], [62, 116], [52, 120], [42, 117], [30, 106], [16, 92], [9, 82], [8, 70], [0, 60]],
  },
  glacier: {
    at: [62, 124], k: 0.235, mouth: [75, 10],
    gun: [[0, 0], [137, 0], [137, 90], [125, 96], [125, 110], [121, 118], [118, 122], [119, 130], [128, 138], [133, 147], [131, 156], [124, 163], [115, 161], [107, 153], [101, 144], [97, 148], [90, 148], [70, 139], [56, 132], [52, 131], [44, 134], [34, 130], [22, 118], [12, 104], [9, 94], [10, 86], [0, 80]],
  },
  shatter: {
    at: [66, 122], k: 0.235, mouth: [80, 30],
    gun: [[0, 0], [146, 0], [146, 70], [120, 78], [130, 98], [130, 110], [122, 117], [119, 121], [127, 129], [139, 141], [138, 150], [127, 161], [119, 159], [110, 142], [101, 136], [101, 146], [91, 147], [83, 139], [58, 124], [47, 131], [35, 127], [33, 113], [17, 99], [9, 95], [8, 84], [20, 78], [0, 60]],
  },
  mortar: {
    at: [75, 120], k: 0.27, mouth: [102, 22],
    gun: [[0, 0], [145, 0], [145, 60], [112, 72], [106, 80], [114, 92], [119, 104], [119, 128], [92, 144], [84, 142], [80, 131], [63, 123], [56, 131], [40, 127], [40, 110], [33, 104], [24, 113], [19, 110], [20, 98], [22, 90], [21, 60], [0, 50]],
  },
  cluster: {
    at: [75, 120], k: 0.262, mouth: [98, 22],
    gun: [[0, 0], [151, 0], [151, 60], [132, 70], [126, 82], [133, 92], [134, 104], [126, 110], [124, 128], [94, 144], [86, 142], [82, 131], [66, 123], [62, 130], [56, 131], [43, 127], [45, 109], [30, 105], [27, 96], [26, 88], [19, 84], [19, 60], [0, 40]],
  },
  skyburst: {
    at: [66, 122], k: 0.28, mouth: [128, 18],
    gun: [[0, 0], [146, 0], [146, 84], [112, 84], [94, 88], [106, 94], [113, 106], [115, 134], [88, 149], [81, 148], [77, 137], [69, 131], [66, 136], [62, 141], [45, 135], [46, 122], [40, 112], [37, 106], [26, 122], [20, 122], [22, 100], [35, 92], [32, 86], [38, 72], [0, 60]],
  },
};
/** The towers' pictures: by kind, then no upgrade, the first path, the second. */
export const TOWER_PAINT: readonly (readonly PaintName[])[] = [["bolt", "arc", "lance"], ["frost", "glacier", "shatter"], ["mortar", "cluster", "skyburst"]];
/** The raiders' pictures, by kind. A carrier whose shield is broken has none: it goes back to its solid. */
export const RAIDER_PAINT: readonly PaintName[] = ["infantry", "bike", "car", "heli", "carrier"];

/** Changes with the files, so a phone that kept an older picture asks again. */
const FILES = "41f49068";
const held = new Map<PaintName, Paint | "coming" | null>();
const waiting = new Set<(name: PaintName) => void>();

function sheet(w: number, h: number): { el: HTMLCanvasElement; c: Ctx } | null {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  const c = el.getContext("2d");
  return c ? { el, c } : null;
}
function shape(c: Ctx, p: Poly): void {
  c.beginPath();
  p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
}
/** Takes off the pale crumbs the cut-out left round a picture's edge. */
function trim(d: ImageData): void {
  const { width: w, height: h, data: q } = d;
  const pale = (i: number) => Math.min(q[i]!, q[i + 1]!, q[i + 2]!) > 150 && Math.max(q[i]!, q[i + 1]!, q[i + 2]!) - Math.min(q[i]!, q[i + 1]!, q[i + 2]!) < 34;
  for (let pass = 0; pass < 4; pass++) {
    const out: number[] = [];
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = (y * w + x) * 4;
        if (q[i + 3] && pale(i) && !(q[i - 1] && q[i + 7] && q[i + 3 - w * 4] && q[i + 3 + w * 4])) out.push(i + 3);
      }
    if (!out.length) return;
    for (const i of out) q[i] = 0;
  }
}
function made(name: PaintName, img: HTMLImageElement): Paint | null {
  const w = img.naturalWidth, h = img.naturalHeight, main = sheet(w, h), off = sheet(w, h), shade = sheet(Math.ceil(w / 4), Math.ceil(h / 4));
  if (!main || !off || !shade) return null;
  const { c } = main, gun = PIECES[name].gun;
  c.save();
  if (gun) {
    shape(c, gun);
    c.clip();
  }
  c.drawImage(img, 0, 0);
  c.restore();
  if (name === "heli") {
    // Its still blades come off: the game's own rotor spins over it.
    c.globalCompositeOperation = "destination-out";
    for (const p of [[[0, 6], [14, 4], [52, 38], [43, 45], [0, 22]], [[62, 42], [92, 4], [110, 0], [110, 14], [71, 43]], [[95, 70], [122, 86], [114, 98], [98, 90], [90, 80]]] as const) {
      shape(c, p);
      c.fill();
    }
    c.globalCompositeOperation = "source-atop";
    for (const [p, col] of [[[[65, 52], [72, 52], [98, 72], [92, 81]], "#B5201A"], [[[48, 58], [56, 56], [57, 60], [47, 70]], "#A81C18"], [[[49, 58], [50, 68], [14, 100], [2, 98]], "#18242F"]] as const) { // design-lint-ignore: game art
      shape(c, p);
      c.fillStyle = col;
      c.fill();
    }
    c.globalCompositeOperation = "source-over";
  }
  if (name === "car") {
    // Its aerials come off too: they stand straight up whichever way it drives, so the renderer draws them.
    c.clearRect(50, 0, 10, 27);
    c.globalCompositeOperation = "destination-out";
    shape(c, [[90, 22], [100, 22], [97, 40], [93, 47], [88, 47]]);
    c.fill();
    c.globalCompositeOperation = "source-over";
  }
  const d = c.getImageData(0, 0, w, h);
  if (!gun) {
    trim(d);
    c.putImageData(d, 0, 0);
  }
  for (let i = 0; i < d.data.length; i += 4) {
    const y = (0.3 * d.data[i]! + 0.55 * d.data[i + 1]! + 0.15 * d.data[i + 2]!) * 0.42;
    d.data[i] = d.data[i]! * 0.1 + (y * 1.08 + 8) * 0.9;
    d.data[i + 1] = d.data[i + 1]! * 0.1 + (y + 7) * 0.9;
    d.data[i + 2] = d.data[i + 2]! * 0.1 + (y * 0.98 + 9) * 0.9;
  }
  off.c.putImageData(d, 0, 0);
  shade.c.drawImage(main.el, 0, 0, shade.el.width, shade.el.height);
  shade.c.globalCompositeOperation = "source-in";
  shade.c.fillStyle = "#0E1A12"; // design-lint-ignore: game art
  shade.c.fillRect(0, 0, w, h);
  return { img: main.el, off: off.el, shade: shade.el, whole: img, w, h };
}

/** A picture once it has come, else null (and it is sent for). */
export function paintOf(name: PaintName): Paint | null {
  const got = held.get(name);
  if (got !== undefined) return got === "coming" ? null : got;
  if (typeof Image === "undefined" || typeof document === "undefined") {
    held.set(name, null);
    return null;
  }
  held.set(name, "coming");
  const img = new Image();
  img.decoding = "async";
  const done = (p: Paint | null) => {
    held.set(name, p);
    for (const f of [...waiting]) f(name);
  };
  img.onload = () => {
    let p: Paint | null = null;
    try {
      p = made(name, img);
    } catch {
      p = null;
    }
    done(p);
  };
  img.onerror = () => done(null);
  img.src = `/outpost/army/${name}.webp?v=${FILES}`;
  return null;
}
/** Whether a picture has come or may still come (so its solids need no painting ahead). */
export const paintLikely = (name: PaintName): boolean => paintOf(name) !== null || held.get(name) === "coming";
/** Sends for the whole army at once. */
export function loadOutpostPaint(): void {
  for (const n of Object.keys(PIECES) as PaintName[]) paintOf(n);
}
/** Calls back each time a picture comes; returns how to stop. */
export function onOutpostPaint(f: (name: PaintName) => void): () => void {
  waiting.add(f);
  return () => void waiting.delete(f);
}

/** Whether a piece facing `step` (ground degrees) shows its picture mirrored; `was` keeps it from flickering near the turn. */
export function mirrored(name: PaintName, deg: number, was?: boolean): boolean {
  const own = PIECES[name].yaw ?? (PIECES[name].gun ? -45 : 225), side = Math.cos((deg * Math.PI) / 180) * Math.sign(Math.cos((own * Math.PI) / 180));
  return was === undefined ? side < 0 : was ? side < 0.14 : side < -0.14;
}
/** The car's aerials, where they stand on it (picture px). */
export const CAR_AERIALS: Poly = [[55, 33], [89, 51]];
/** Where a picture's own point falls when it is drawn as `drawPaint` draws it. */
export function paintSpot(name: PaintName, at: readonly [number, number], x: number, y: number, s: number, deg: number, mir: boolean): [number, number] {
  const q = PIECES[name], k = q.k * s, [px, py] = [(at[0] - q.at[0]) * (mir ? -k : k), (at[1] - q.at[1]) * k];
  if (q.yaw === undefined) return [x + px, y + py];
  const t = ((deg - (mir ? 180 - q.yaw : q.yaw)) * Math.PI) / 180, [co, si] = [Math.cos(t), Math.sin(t)];
  return [x + co * px + (si / SEE_Y) * py, y - SEE_Y * si * px + co * py];
}
/** Draws a picture with its own point at (x, y), `s` px to a unit, facing `deg` on the ground (upright pieces only mirror). */
export function drawPaint(c: Ctx, name: PaintName, img: CanvasImageSource, x: number, y: number, s: number, deg: number, mir: boolean, w: number, h: number): void {
  const q = PIECES[name], k = q.k * s;
  c.save();
  c.translate(x, y);
  if (q.yaw !== undefined) {
    // A turn on the ground, seen from the valley's camera.
    const t = ((deg - (mir ? 180 - q.yaw : q.yaw)) * Math.PI) / 180, [co, si] = [Math.cos(t), Math.sin(t)];
    c.transform(co, -SEE_Y * si, si / SEE_Y, co, 0, 0);
  }
  c.scale(mir ? -k : k, k);
  c.drawImage(img, -q.at[0], -q.at[1], w, h);
  c.restore();
}
