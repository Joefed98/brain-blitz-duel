/**
 * Hover's courses for hoverRev 17 (docs/arcade-standard/hover.md "hoverRev 17"): one course from the round's seed, the same for
 * every player. A launch, then sections drawn and ordered by the seed, each with its own heights, widths and gaps, then a run in to
 * the line. Where a section has more than one way, the short one is low or narrow and the long one high and open; which is which,
 * and what stands in each, is drawn too. Whole px, y down, the flight 0 to HK_HIGH. No fractions: every size is an integer.
 */
import { rngBelow } from "./engine";
import type { HoverSkimLevel } from "./retroLevels";

export const HK_HIGH = 930;
/** Where the ship waits for the lights (px). */
export const HK_COURSE_START = 60;

/** A brick block. `lit`: which faces glow and can be skipped off (1 its top, 2 its underside). `hue`: 0 pink, 1 orange, 2 cyan. */
export interface HkSolid {
  x: number;
  y: number;
  w: number;
  h: number;
  lit: number;
  hue: number;
}
/** One way through a section, the quickest first: where a ship flies it (px). Read by the computer players and the maps only. */
export interface HkWay {
  name: string;
  pts: [number, number][];
}
export interface HkPart {
  name: string;
  x0: number;
  x1: number;
  ways: HkWay[];
}
export interface HkCourse {
  len: number;
  solids: HkSolid[];
  parts: HkPart[];
  /** The solids near each 128 px of course, 20 px either side. */
  bins: HkSolid[][];
}

const TOP = 1;
const UNDER = 2;
const FOOT = HK_HIGH + 60;

export const HK_SECTIONS = ["steps", "stones", "fork", "swap", "three", "slalom", "drop", "braid", "well", "isles"] as const;
export type HkSection = (typeof HK_SECTIONS)[number];
const NAMES: Record<HkSection, string> = {
  steps: "The steps", stones: "Stepping stones", fork: "The fork", swap: "High and low", three: "Three ways", slalom: "The slalom", drop: "The drop", braid: "The braid",
  well: "The well", isles: "The islands",
};

export function hoverSkimCourse(seed: number, lv: HoverSkimLevel): HkCourse {
  let rng = (seed ^ 0x17_5c1) | 0;
  const below = (n: number): number => {
    const r = rngBelow(rng, n);
    rng = r.state;
    return r.value;
  };
  const from = (a: number, b: number): number => a + below(b - a + 1);
  const solids: HkSolid[] = [];
  const parts: HkPart[] = [];
  let x = 420;
  let hue = below(3);
  const add = (at: number, y: number, w: number, h: number, lit: number, c = hue): void => {
    if (h > 0 && w > 0) solids.push({ x: x + at, y, w, h, lit, hue: c });
  };
  /** Distances along the course stretch with the level's pace. */
  const pack = lv.pack ?? 100;
  const far = (v: number): number => Math.trunc((v * lv.base * pack) / 20_500);
  const gate = (at: number, mid: number, open: number, c = hue, w = 40): void => {
    const a = mid - (open >> 1);
    add(at, -60, w, a + 60, UNDER, c);
    add(at, a + open, w, FOOT - a - open, TOP, c);
  };
  const ledge = (at: number, y: number, w: number, c = hue): void => add(at, y, w, FOOT - y, TOP, c);
  const part = (name: string, len: number, ways: { name: string; pts: [number, number][] }[]): void => {
    parts.push({ name, x0: x, x1: x + len, ways: ways.map((w) => ({ name: w.name, pts: w.pts.map(([a, b]): [number, number] => [x + a, b]) })) });
    x += len;
    hue = (hue + 1 + below(2)) % 3;
  };
  const { open, tunnel, blocks } = lv;
  /** A height moved by the level's swing, kept where an opening fits. */
  const swing = (y: number, by: number): number => Math.max(110 + (open >> 1), Math.min(HK_HIGH - 110 - (open >> 1), y + Math.trunc((by * lv.swing) / 100)));

  const section: Record<HkSection, () => void> = {
    /** Ledges down, up, or into a dip and out. */
    steps: () => {
      const n = from(4, 6);
      const w = far(from(170, 250));
      const gap = far(from(120, 170));
      const kind = below(3);
      const rise = Math.trunc((from(46, 70) * lv.swing) / 100);
      const low: [number, number][] = [];
      const high: [number, number][] = [];
      for (let i = 0; i < n; i++) {
        const k = kind === 0 ? i : kind === 1 ? n - 1 - i : Math.min(i, n - 1 - i) * 2;
        const at = 120 + i * (w + gap);
        const y = Math.min(840, 540 + k * rise);
        ledge(at, y, w);
        low.push([at + (w >> 1), y - 30]);
        high.push([at + (w >> 1), y - 210]);
      }
      part(NAMES.steps, 120 + n * (w + gap) + 140, [{ name: "skip every step", pts: low }, { name: "over the top", pts: high }]);
    },
    /** Pillars a skip apart, and a way over them through high gates. */
    stones: () => {
      const n = from(6, 8);
      const pitch = far(from(205, 240));
      const w = far(from(90, 130));
      const low: [number, number][] = [];
      const high: [number, number][] = [];
      let y = from(640, 760);
      for (let i = 0; i < n; i++) {
        const at = 120 + i * pitch;
        ledge(at, y, w);
        low.push([at + (w >> 1), y - 28]);
        high.push([at + (w >> 1), y - 300]);
        y = Math.max(600, Math.min(820, y + Math.trunc(((below(3) - 1) * from(24, 52) * lv.swing) / 100)));
      }
      for (let i = 1; i < n - 1; i += 3) {
        const c = from(210, 330);
        const at = 120 + i * pitch + (w >> 1) - 20;
        add(at, -60, 40, c - (open >> 1) + 60, UNDER);
        add(at, c + (open >> 1), 40, 60, TOP | UNDER);
        high[i] = [at + 20, c];
      }
      part(NAMES.stones, 120 + n * pitch + 160, [{ name: "stone to stone", pts: low }, { name: "through the high gates", pts: high }]);
    },
    /** A tunnel along the floor, hills to climb above it. */
    fork: () => {
      const L = far(from(1_150, 1_550));
      const floor = from(770, 830);
      const r = tunnel;
      const roof = from(470, 540);
      const s = far(270);
      add(s, roof, L, floor - r - roof, TOP | UNDER);
      ledge(s, floor, L);
      const over: [number, number][] = [[s - 40, roof - 110]];
      const n = 1 + (blocks > 1 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const at = s + Math.trunc((L * (i * 2 + 1)) / (n * 2)) + from(-60, 60);
        const y = from(230, 320);
        add(at, y, 46, roof - y, TOP);
        if (blocks > 2) add(at, -60, 46, 60 + Math.max(40, y - open - 40), UNDER);
        over.push([at + 23, y - (blocks > 2 ? (open + 40) >> 1 : 90)]);
      }
      over.push([s + L, roof - 110]);
      if (blocks > 0) bumps(s, L, floor, r);
      part(NAMES.fork, s + L + far(230), [{ name: "tunnel", pts: [[s - 60, floor - (r >> 1)], [s + 40, floor - 30], [s + L, floor - 30]] }, { name: "over the hills", pts: over }]);
    },
    /** Gates that swap from the roof to the floor, a lit ledge to come down on. */
    swap: () => {
      const n = from(4, 6);
      const step = far(from(430, 500));
      let up = below(2);
      const pts: [number, number][] = [];
      for (let i = 0; i < n; i++) {
        const c = swing(HK_HIGH >> 1, up ? -from(210, 260) : from(170, 215));
        const at = 220 + i * step;
        gate(at, c, open);
        if (!up) {
          const w = far(from(210, 270));
          add(at - w, c + (open >> 1), w, FOOT - c - (open >> 1), TOP);
        }
        pts.push([at + 20, c]);
        up = 1 - up;
      }
      part(NAMES.swap, 220 + n * step + 40, [{ name: "one way", pts }]);
    },
    /** Under, through the middle, over. */
    three: () => {
      const L = far(from(1_350, 1_800));
      three(far(260), L, from(280, 330), from(800, 840), hue);
      part(NAMES.three, far(260) + L + far(250), ways);
      ways = [[], [], []].map((pts, i) => ({ name: LANES[i]!, pts }));
    },
    slalom: () => {
      const n = from(5, 7);
      const step = far(from(300, 370) + (blocks > 1 ? -50 : 0));
      const pts: [number, number][] = [];
      let up = below(2);
      const mid = from(400, 560);
      for (let i = 0; i < n; i++) {
        const c = swing(mid, up ? -from(50, 100) : from(50, 100));
        gate(160 + i * step, c, open, (hue + i) % 3);
        pts.push([180 + i * step, c]);
        up = 1 - up;
      }
      part(NAMES.slalom, 160 + n * step + 60, [{ name: "one way", pts }]);
    },
    /** A tall wall, then a slot at the very bottom, or a longer way through a window above. */
    drop: () => {
      const w = far(from(420, 520));
      const floor = HK_HIGH - from(90, 130);
      const lid = floor - tunnel - 8;
      const run = far(from(560, 760));
      const wall = from(300, 380);
      const slot = from(290, 380);
      const hole = Math.max(open, 150) - 20;
      ledge(200, wall, 60);
      ledge(260, floor, w + 60 + run);
      const at = 260 + w;
      add(at, -60, 60, slot - (hole >> 1) + 60, UNDER);
      add(at, slot + (hole >> 1), 60, lid - slot - (hole >> 1), TOP | UNDER);
      add(at + 60, lid - 42, run, 42, TOP | UNDER);
      const hill = from(240, 300);
      add(at + 60 + (run >> 1), hill, 46, lid - 42 - hill, TOP);
      part(NAMES.drop, at + 60 + run + far(220), [
        { name: "the letterbox", pts: [[230, wall - 45], [260 + Math.trunc((w * 7) / 10), floor - 70], [at + 30, floor - 34], [at + 60 + run, floor - 30]] },
        { name: "the high window", pts: [[230, wall - 60], [at + 30, slot], [at + 83 + (run >> 1), hill - 90], [at + 60 + run + 40, 420]] },
      ]);
    },
    /** Three ways, twice over, the lanes changing between. */
    braid: () => {
      const L = far(from(800, 980));
      const between = far(from(330, 400));
      const first = hue;
      three(far(250), L, from(290, 340), from(790, 830), first);
      three(far(250) + L + between, L, from(280, 350), from(790, 840), (first + 1) % 3);
      part(NAMES.braid, far(250) + 2 * L + between + far(230), ways);
      ways = [[], [], []].map((pts, i) => ({ name: LANES[i]!, pts }));
    },
    /** A bar to clear, a long fall into a wide lit basin, and out by a step and over the far wall. */
    well: () => {
      const n = from(1, 2);
      const w = far(from(820, 980));
      const low: [number, number][] = [];
      const high: [number, number][] = [];
      let at = 160;
      for (let i = 0; i <= n; i++) {
        const y = from(400, 480);
        ledge(at, y, 50);
        low.push([at + 25, y - 50]);
        high.push([at + 25, y - 80]);
        if (i === n) break;
        const floor = from(780, 850);
        const step = far(from(170, 210));
        const mid = floor - Math.trunc((from(100, 130) * lv.swing) / 100);
        ledge(at + 50, floor, w - step);
        ledge(at + 50 + w - step, mid, step);
        low.push([at + 50 + Math.trunc((w * 4) / 10), floor - 30], [at + 50 + w - step, mid - 34]);
        high.push([at + 50 + (w >> 1), y - 60]);
        at += 50 + w;
      }
      part(NAMES.well, at + 50 + far(220), [{ name: "down and out", pts: low }, { name: "across the top", pts: high }]);
    },
    /** Platforms hung in the air at three heights, lit on both sides. */
    isles: () => {
      const n = from(4, 5);
      const step = far(from(330, 380));
      const rows: [number, number][][] = [[], [], []];
      for (let i = 0; i < n; i++) {
        const c = (hue + i) % 3;
        const drift = from(-26, 26);
        const at = 140 + i * step;
        const w = far(from(150, 220));
        const y = [760 + drift, 500 + drift, 250 + drift];
        for (let k = 0; k < 3; k++) {
          const away = k === 1 ? step >> 1 : 0;
          if (k === 2 && below(3) === 0) continue;
          add(at + away, y[k]!, w, k === 0 ? FOOT - y[k]! : 44, k === 0 ? TOP : TOP | UNDER, c);
          rows[k]!.push([at + away + (w >> 1), y[k]! - 30]);
        }
      }
      if (!rows[2]!.length) rows[2]!.push([140, 200]);
      part(NAMES.isles, 140 + n * step + (step >> 1) + 80, [{ name: "along the bottom", pts: rows[0]! }, { name: "through the middle", pts: rows[1]! }, { name: "over the top", pts: rows[2]! }]);
    },
  };
  /** Low blocks on a tunnel floor to hop, or teeth from its roof to stay under. */
  function bumps(s: number, L: number, floor: number, r: number): [number, number][] {
    const out: [number, number][] = [];
    const n = Math.min(blocks, Math.trunc(L / far(520)));
    for (let i = 0; i < n; i++) {
      const at = s + Math.trunc((L * (i * 2 + 1)) / (n * 2)) + from(-50, 50);
      const tall = from(20, 26) + Math.max(0, (r - 120) >> 3);
      if (below(2)) add(at, floor - tall, far(from(90, 140)), tall, TOP);
      else add(at, floor - r, 46, tall, UNDER);
    }
    return out;
  }
  const LANES = ["under", "through the middle", "over"];
  let ways: { name: string; pts: [number, number][] }[] = [[], [], []].map((pts, i) => ({ name: LANES[i]!, pts }));
  function three(s: number, L: number, a: number, floor: number, c: number): void {
    const thick = 44;
    const under = floor - tunnel - thick - from(0, 40);
    add(s, a, L, thick, TOP | UNDER, c);
    add(s, under, L, floor - tunnel - under, TOP | UNDER, c);
    add(s, floor, L, FOOT - floor, TOP, c);
    const roof = a + thick;
    const hole = Math.min(open - 30, under - roof - 70);
    const n = Math.max(1, Math.trunc(L / far(blocks > 1 ? 420 : 560)));
    ways[0]!.pts.push([s - 50, floor - (tunnel >> 1)], [s + 50, floor - 30], [s + L, floor - 30]);
    ways[1]!.pts.push([s - 50, (roof + under) >> 1]);
    ways[2]!.pts.push([s - 50, a - 110]);
    let up = below(2);
    for (let i = 0; i < n; i++) {
      const at = s + Math.trunc((L * (i * 2 + 1)) / (n * 2)) + from(-40, 40);
      const mid = up ? roof + (hole >> 1) + from(6, 24) : under - (hole >> 1) - from(6, 24);
      add(at, roof, 40, mid - (hole >> 1) - roof, UNDER, c);
      add(at, mid + (hole >> 1), 40, under - mid - (hole >> 1), TOP, c);
      ways[1]!.pts.push([at + 20, mid]);
      up = 1 - up;
    }
    ways[1]!.pts.push([s + L, (roof + under) >> 1]);
    if (blocks > 1) bumps(s, L, floor, tunnel);
    const hills = Math.max(1, Math.trunc(L / far(900)));
    for (let i = 0; i < hills; i++) {
      const at = s + Math.trunc((L * (i * 2 + 1)) / (hills * 2)) + from(-60, 60);
      const y = from(170, 215);
      add(at, y, 46, a - y, TOP, c);
      ways[2]!.pts.push([at + 23, y - 75]);
    }
    ways[2]!.pts.push([s + L, a - 110]);
  }

  // The launch: three wide gates, one height each, with a lit runway between them: the first skips come in the first seconds.
  // Both thumbs alone are enough to fly over it.
  {
    const o = open + 45;
    const step = far(from(440, 490));
    const pts: [number, number][] = [];
    const low: [number, number][] = [];
    let c = 430;
    for (let i = 0; i < 3; i++) {
      const was = c;
      c = Math.max(250, Math.min(650, c + (below(2) ? 1 : -1) * from(60, Math.trunc((170 * lv.swing) / 100))));
      if (i > 0) {
        const y = Math.max(was, c) + (o >> 1) + from(6, 34);
        const at = 420 + (i - 1) * step + 40 + far(60);
        ledge(at, y, 420 + i * step - at);
        low.push([at + far(110), y - 30], [420 + i * step - far(120), y - 40]);
      }
      gate(420 + i * step, c, o);
      pts.push([440 + i * step, c]);
      low.push([440 + i * step, c + (o >> 2)]);
    }
    part("Launch", 420 + 2 * step + 260, [{ name: "off the runway", pts: low }, { name: "over it", pts }]);
  }
  // The sections: every bag holds each once, in the seed's order; the first is one that teaches the skip.
  let bag: HkSection[] = [];
  let last: HkSection | "" = "";
  const draw = (): HkSection => {
    if (!bag.length) bag = [...HK_SECTIONS];
    for (;;) {
      const k = bag.splice(below(bag.length), 1)[0]!;
      if (k !== last) return k;
      if (!bag.length) bag = [...HK_SECTIONS];
    }
  };
  const first: HkSection = below(2) ? "steps" : "stones";
  section[first]();
  last = first;
  bag = HK_SECTIONS.filter((k) => k !== first);
  const RUN_IN = far(900);
  for (;;) {
    const mark = { x, hue, n: solids.length, p: parts.length };
    const k = draw();
    section[k]();
    last = k;
    if (x > lv.len - RUN_IN) {
      // One too many: taken back out, and the run in fills what is left.
      x = mark.x;
      hue = mark.hue;
      solids.length = mark.n;
      parts.length = mark.p;
      break;
    }
  }
  // The run in: lit decks to keep a chain alive on, right to the line.
  {
    const room = lv.len - x;
    const pitch = far(from(500, 580));
    const n = Math.max(1, Math.trunc((room - far(330)) / pitch));
    const low: [number, number][] = [];
    const high: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      const at = 140 + i * pitch;
      const w = pitch - far(from(170, 230));
      const y = from(620, 780);
      ledge(at, y, w);
      low.push([at + 50, y - 30], [at + w - 40, y - 30]);
      high.push([at + (w >> 1), y - 220]);
      if (i % 2 && blocks > 0) {
        const c = y - 200;
        add(at + w - 40, -60, 40, c - (open >> 1) + 60, UNDER);
      }
    }
    part("Run in", room, [{ name: "skip the decks", pts: low }, { name: "stay high", pts: high }]);
  }
  solids.sort((p, q) => p.x - q.x || p.y - q.y);
  const bins: HkSolid[][] = Array.from({ length: (lv.len >> 7) + 12 }, () => []);
  for (const q of solids) for (let b = Math.max(0, (q.x - 20) >> 7); b <= Math.min(bins.length - 1, (q.x + q.w + 20) >> 7); b++) bins[b]!.push(q);
  return { len: lv.len, solids, parts, bins };
}
