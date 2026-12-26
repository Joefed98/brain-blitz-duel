/**
 * Swerve swerveRev 2 (the comeback, 18 Dec 2026; docs/arcade-standard/swerve.md "swerveRev 2"): a deep-space run through
 * a rock field, Joe's signed gallery (draft PR 754, `docs/mockups/retired-return-dec-2026/swerve/`).
 *
 * 60 s. The ship flies itself forward through a seeded field; the player steers it inside a fixed box (a drag moves a
 * target the ship flies to) and holds Fire. The phone sends what the controls hold (k1: target across, target up, Fire
 * held) on the tick it changes; the sim reads everything else from the seed.
 *
 *  - Teal rocks break: a bolt cracks a big one into two smaller ones that drift apart on seeded lines (Easy: it
 *    shatters), and shatters a small one. Every broken rock spills shards where it broke; fly through them to collect.
 *  - Iron rocks never break and stop bolts. Touching any rock costs a shield (three); no shields left ends the run.
 *  - Near misses: passing a rock (teal or iron) inside a thin band round it without touching fills one segment of the
 *    charge (five). With the charge full the next shot is the Lance: one beam straight ahead that breaks every teal rock
 *    on its line until iron, and empties the charge.
 *  - Fire held shoots SV_FIRE_EVERY ticks apart (four a second); bolts fly straight (Easy's lock-on is the exception: a
 *    bolt flies to the teal rock under the sight ring).
 *  - Hard adds spinning clusters (iron in the ring) and iron canyons; Expert rocks drifting across the line and a debris
 *    storm (drawn only), and a thinner band.
 *
 * The field is laid out in waves, one every SV_WAVE of track: the line (a waypoint per wave), a near-miss rock beside
 * it, a big teal rock on it, or a column of small teal rocks on it for the Lance, and decoys clear of it. Integer only
 * (CLAUDE.md rule 1): positions in 1/256 u, angles in 65536ths (trig.ts), the seed carried in state.
 */
import { clampInt, inputRange, TICKS_PER_SECOND, type ArcadeGame, type ArcadeInputEvent, type InputRange } from "./engine";
import { stdEach, stdLine, stdPart, stdScore, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { bandCurve, type BandParts } from "./scoreBands";
import { hashInts } from "./cards/cards";
import { icos, isin } from "./trig";

/** The comeback's stamp (unstamped rounds are the five-lane runner, swerve.ts). */
export const SWERVE_REV_COMEBACK = 2;
/**
 * swerveRev 3 (Joe's review of PR 765, 19 Dec 2026): the gallery's busy field. Smaller rocks (big 16, small 9, iron
 * 13 to 17, canyon walls 20) and many more decoys a wave across the whole box (Easy 7, the others 10; at most one in four
 * iron, as the gallery's field is mostly teal), so two seconds of field hold twenty to thirty rocks instead of five. Every rule, wave and part is rev 2's; rev 2 rounds replay as dealt.
 */
export const SWERVE_REV_FIELD = 3;
/**
 * swerveRev 4 (22 Dec 2026, docs/gameplay/games/swerve.md): the Lance has its own input and Fire never spends the charge;
 * orange rocks explode and set off what is near them; an iron rock crosses in front of each Lance column from Normal up;
 * from 45 s to the buzzer the field is the final storm. The four parts keep their weights, on new targets (SV4). Rev 3's
 * rock sizes, levels and near-miss bands. Rev 2 and 3 rounds keep their field, rules and targets.
 */
export const SWERVE_REV_LANCE = 4;
/**
 * swerveRev 5 (26 Dec 2026, docs/gameplay/games/swerve.md): the gun fires by itself, straight ahead, so the second thumb has
 * one button, the Lance. A beam pays for what it cuts at once (SV5.cutPays), touching a rock empties the charge, and the
 * points sit on near misses and the Lance. The gun eats the Lance's columns a rock at a time (six rocks now), so the beam is
 * best spent as soon as the iron is clear. The steer event's third value (rev 4's Fire) is read by nothing.
 */
export const SWERVE_REV_AUTO = 5;
/** The newest stamp, the one rooms and practice deal. */
export const SWERVE_REV_LATEST = SWERVE_REV_AUTO;

/** The stamp a round plays on: 2, 3, 4 or 5. */
export const svRevOf = (rev: number): number => (rev >= SWERVE_REV_AUTO ? SWERVE_REV_AUTO : rev >= SWERVE_REV_LANCE ? SWERVE_REV_LANCE : rev >= SWERVE_REV_FIELD ? SWERVE_REV_FIELD : SWERVE_REV_COMEBACK);

/** A stamp's field: rock radii (u) and decoys a wave by level. */
export interface SvField {
  big: number;
  small: number;
  iron: number;
  /** Decoy iron's extra radius (0 to ironSpread − 1). */
  ironSpread: number;
  wall: number;
  decoys: Readonly<Record<SvLevel, number>>;
  /** The most of four decoys that may be iron (the level's share, capped). */
  ironOf4: number;
}

const SV_FIELD_V2: SvField = { big: 26, small: 14, iron: 22, ironSpread: 9, wall: 30, decoys: { easy: 1, normal: 2, hard: 2, expert: 2 }, ironOf4: 4 };
const SV_FIELD_V3: SvField = { big: 16, small: 9, iron: 13, ironSpread: 5, wall: 20, decoys: { easy: 7, normal: 10, hard: 10, expert: 10 }, ironOf4: 1 };

/** The field a stamp deals (rev 2 and anything older than rev 3: the comeback's first field). */
export const svField = (rev: number): SvField => (rev >= SWERVE_REV_FIELD ? SV_FIELD_V3 : SV_FIELD_V2);

/** Marks a swerveRev 2 state (the five-lane runner's state has no `sv`). */
export const SV_MARK = 2;

export type SvLevel = "easy" | "normal" | "hard" | "expert";
export const SV_LEVEL_NAMES: readonly SvLevel[] = ["easy", "normal", "hard", "expert"];

export interface SvLevelSettings {
  /** The near-miss band (u) outside a rock's touch distance. */
  band: number;
  /** Bolts lock onto the teal rock under the sight ring (Easy). */
  lock: boolean;
  /** Big rocks split in two (else they shatter). */
  split: boolean;
  /** Near-miss rocks are iron (else teal). */
  ironNear: boolean;
  /** Decoys a wave, and the share of them that is iron (of 4). */
  decoys: number;
  ironDecoys: number;
  /** Spinning clusters and iron canyons (Hard). */
  clusters: boolean;
  canyons: boolean;
  /** Rocks drifting across the line, and the debris storm (Expert; the storm is drawn only). */
  drift: boolean;
  storm: boolean;
}

export const SV_LEVELS: Readonly<Record<SvLevel, SvLevelSettings>> = {
  easy: { band: 14, lock: true, split: false, ironNear: false, decoys: 1, ironDecoys: 0, clusters: false, canyons: false, drift: false, storm: false },
  normal: { band: 10, lock: false, split: true, ironNear: true, decoys: 2, ironDecoys: 2, clusters: false, canyons: false, drift: false, storm: false },
  hard: { band: 8, lock: false, split: true, ironNear: true, decoys: 2, ironDecoys: 2, clusters: true, canyons: true, drift: false, storm: false },
  expert: { band: 6, lock: false, split: true, ironNear: true, decoys: 2, ironDecoys: 2, clusters: true, canyons: false, drift: true, storm: true },
};

/* ================================ World ================================= */

const P = 256;
export const SV_RUN_TICKS = 60 * TICKS_PER_SECOND;
/** The ship's forward speed (u a tick); the track is SV_V × SV_RUN_TICKS long. */
export const SV_V = 12;
/** The box the ship flies in (half sizes, u), and where the line may go. */
export const SV_BOX_X = 110;
export const SV_BOX_Y = 70;
export const SV_LINE_X = 60;
export const SV_LINE_Y = 36;
/** The line's largest step from one wave to the next (u, each way). */
export const SV_LINE_STEP = 30;
/** The ship's touch radius and its steering pace (u a tick, each way). */
export const SV_SHIP_R = 10;
export const SV_STEER = 4;
/** Rocks' radii (u). */
export const SV_BIG_R = 26;
export const SV_SMALL_R = 14;
export const SV_IRON_R = 22;
export const SV_WALL_R = 30;
/** Bolts: pace along the track (u a tick), touch radius, range; Fire's rate (ticks apart). */
export const SV_BOLT_V = 60;
export const SV_BOLT_R = 3;
export const SV_RANGE = 2400;
export const SV_FIRE_EVERY = 15;
/** The Lance: its half width and reach (u: one wave, the column and a little beyond), and the charge it takes. */
export const SV_LANCE_R = 6;
export const SV_LANCE_RANGE = 720;
export const SV_CHARGE = 5;
/** Easy's lock-on reach (u across from the ship). */
export const SV_LOCK_R = 28;
/** Shards: a big rock's and a small rock's, and how close a cloud must pass to be collected (u). */
export const SV_BIG_SHARDS = 3;
export const SV_SMALL_SHARDS = 2;
export const SV_CLOUD_R = 36;
/** A split's drift (1/256 u a tick, across). */
export const SV_SPLIT_V = 384;
/** Shields. */
export const SV_SHIELDS = 3;

/** The waves: the first at SV_Z0, one every SV_WAVE (multiples of SV_V, so every rock is passed on a whole tick). */
export const SV_Z0 = 1440;
export const SV_WAVE = 720;
export const SV_WAVES = 56;
/** Where in its wave the ship holds the waypoint: from SV_HOLD_FROM before the wave to SV_HOLD_TO after it. */
export const SV_HOLD_FROM = 120;
export const SV_HOLD_TO = 480;
/** Offsets in a wave (u): the near-miss rock, the cluster, the big rock, the Lance column's rocks. */
export const SV_NEAR_AT = 96;
export const SV_CLUSTER_AT = 252;
export const SV_BIG_AT = 396;
export const SV_COLUMN_AT: readonly number[] = [0, 120, 240, 360];

/** A wave's kind: a near-miss rock, a big teal rock to shoot, the Lance's column. */
export const SV_W_NEAR = 0;
export const SV_W_BIG = 1;
export const SV_W_LANCE = 2;
/** swerveRev 4: an orange rock with teal rocks round it. */
export const SV_W_BLAST = 3;
/** The block of ten waves: five near misses fill the charge just before the column. */
export const SV_BLOCK: readonly number[] = [SV_W_NEAR, SV_W_BIG, SV_W_NEAR, SV_W_BIG, SV_W_NEAR, SV_W_BIG, SV_W_NEAR, SV_W_BIG, SV_W_NEAR, SV_W_LANCE];

/** Rock kinds. */
export const SV_BIG = 0;
export const SV_SMALL = 1;
export const SV_IRON = 2;
/** An orange rock (swerveRev 4): shot, it explodes (SV4.blastReach). */
export const SV_BLAST = 3;
/** Rock roles (drawing and tags only). */
export const SV_ROLE_DECOY = 0;
export const SV_ROLE_NEAR = 1;
export const SV_ROLE_TARGET = 2;
export const SV_ROLE_COLUMN = 3;
export const SV_ROLE_WALL = 4;
export const SV_ROLE_CLUSTER = 5;
export const SV_ROLE_DRIFT = 6;
export const SV_ROLE_SPLIT = 7;
/** swerveRev 4: the orange rock and the teal rocks round it, the iron that crosses a Lance column's line, a storm mover. */
export const SV_ROLE_BLAST = 8;
export const SV_ROLE_RING = 9;
export const SV_ROLE_GATE = 10;
export const SV_ROLE_MOVER = 11;

export const SV_INPUT_STEER = 1;
export const SV_INPUT_RANGES: readonly InputRange[] = [inputRange(SV_INPUT_STEER, [-SV_BOX_X, SV_BOX_X], [-SV_BOX_Y, SV_BOX_Y], [0, 1])];

/** swerveRev 4's Lance: one press, fires only with the charge full (a press before that does nothing). */
export const SV_INPUT_LANCE = 2;
export const SV_INPUT_RANGES_V4: readonly InputRange[] = [...SV_INPUT_RANGES, inputRange(SV_INPUT_LANCE)];

/**
 * swerveRev 4's trial values (docs/gameplay/games/swerve.md: "Trial"), in one place for Joe's tuning. Changing one is a new
 * stamp: it changes the field, the rules or the targets.
 */
export const SV4 = {
  /** The final storm's first tick (45 s); it runs to the buzzer. */
  stormFrom: 45 * TICKS_PER_SECOND,
  /** The slot of the block of ten that is an orange rock before the storm (a big teal rock's in rev 3). */
  blastSlot: 5,
  /** The orange rock's radius; how far its blast reaches a rock's edge, across (u) and along the track (u). */
  blastRockR: 14,
  blastReach: 46,
  blastAlong: 132,
  /** The teal rocks standing round it (four, this far across), and the pairs that drift into its reach (u a tick). */
  ring: 30,
  ringDrifters: { easy: 0, normal: 2, hard: 2, expert: 2 },
  ringDriftV: 1,
  /** The iron in front of a Lance column: off the line this many ticks before the ship reaches it, crossing this fast. */
  gateClear: 30,
  gateV: 1,
  /** The storm's columns: rocks and spacing (u). */
  column: 6,
  columnStep: 60,
  /** The storm's extra decoys a wave, how many of four drift, and the fastest drift (1/256 u a tick). */
  stormDecoys: { easy: 3, normal: 6, hard: 8, expert: 10 },
  stormMovers: { easy: 1, normal: 2, hard: 2, expert: 3 },
  stormV: { easy: 192, normal: 320, hard: 384, expert: 512 },
  /** The targets that pay each part in full. */
  shardsFull: 150,
  nearFull: 30,
  lanceFull: 24,
} as const;

/** swerveRev 5's values, in one place; the rest is SV4's. Changing one is a new stamp. */
export const SV5 = {
  /** The gun's reach (u): inside what is drawn (1440 u), so a far column still stands when the ship lines up on it. */
  gunReach: 1200,
  /** The near-miss rocks of a wave before the storm (one on rev 4): one either side of the way through. */
  nearPair: 2,
  /** Every Lance column's rocks and spacing (u). Easy has no iron in front to keep the gun off, so its columns are longer. */
  column: { easy: 9, normal: 6, hard: 6, expert: 6 },
  columnStep: { easy: 40, normal: 60, hard: 60, expert: 60 },
  /** What one beam pays by the rocks it cuts (the last for that many or more). */
  cutPays: [0, 1, 3, 6, 10] as readonly number[],
  /** The parts, and the targets that pay them in full. */
  shardsMax: 80,
  shardsFull: 100,
  nearMax: 50,
  nearFull: 50,
  lanceMax: 50,
  shieldsMax: 20,
} as const;

/** What a beam that cuts `n` rocks pays (swerveRev 5). */
export const svCutPays = (n: number): number => SV5.cutPays[Math.max(0, Math.min(SV5.cutPays.length - 1, n))]!;
/** The gun's reach on a stamp (u). */
export const svGunReach = (rev: number): number => (rev >= SWERVE_REV_AUTO ? SV5.gunReach : SV_RANGE);

/** The storm's waves, in order from its first: near-miss rocks (how many), an orange rock, a Lance column. */
export const SV4_STORM: readonly { kind: number; near: number }[] = [
  { kind: 0, near: 2 }, { kind: 3, near: 0 }, { kind: 0, near: 3 }, { kind: 2, near: 0 },
  { kind: 0, near: 2 }, { kind: 3, near: 0 }, { kind: 0, near: 3 }, { kind: 2, near: 0 },
  { kind: 0, near: 2 }, { kind: 3, near: 0 }, { kind: 0, near: 3 }, { kind: 2, near: 0 }, { kind: 3, near: 0 },
];

/** The first wave of the final storm. */
export const SV4_STORM_WAVE = Math.ceil((SV4.stormFrom * SV_V - SV_Z0) / SV_WAVE);

/* ============================== The field =============================== */

function draw(seed: number, n: number, salt: number, below: number): number {
  return below <= 1 ? 0 : hashInts([seed, n, salt, 0x5e72]) % below;
}

export interface SvRock {
  id: number;
  /** Where along the track (u); passed by the ship on tick z / SV_V. */
  z: number;
  kind: number;
  r: number;
  /** Its centre (1/256 u) on tick t0, and its drift (1/256 u a tick). */
  x: number;
  y: number;
  vx: number;
  vy: number;
  t0: number;
  /** A spinning cluster: the ring's radius (u), phase and turn (65536ths a tick); 0 none. */
  orbit: number;
  ph: number;
  w: number;
  role: number;
  wave: number;
}

export interface SvWave {
  z: number;
  kind: number;
  /** The waypoint (1/256 u). */
  x: number;
  y: number;
  /** Hard's canyon, Expert's storm on this wave (tags and drawing). */
  canyon: number;
  storm: number;
  /** swerveRev 4: 1 for the final storm's waves. */
  last?: number;
}

export interface SvSetup {
  waves: SvWave[];
  /** Every rock of the field, by z. */
  rocks: SvRock[];
}

/** A rock's centre (1/256 u) on tick t. */
export function svRockAt(k: Pick<SvRock, "x" | "y" | "vx" | "vy" | "t0" | "orbit" | "ph" | "w">, t: number): { x: number; y: number } {
  let x = k.x + k.vx * (t - k.t0);
  let y = k.y + k.vy * (t - k.t0);
  if (k.orbit) {
    const a = k.ph + k.w * t;
    x += Math.floor((k.orbit * P * icos(a)) / 16384);
    y += Math.floor((k.orbit * P * isin(a)) / 16384);
  }
  return { x, y };
}

/** Eight directions (1/256 of a unit vector), for placing a rock beside the line. */
const DIRS: readonly [number, number][] = [[256, 0], [181, 181], [0, 256], [-181, 181], [-256, 0], [-181, -181], [0, -256], [181, -181]];

export function svSetup(seed: number, level: SvLevel, rev: number = SWERVE_REV_COMEBACK): SvSetup {
  const L = SV_LEVELS[level];
  const F = svField(rev);
  const v4 = rev >= SWERVE_REV_LANCE;
  const v5 = rev >= SWERVE_REV_AUTO;
  // swerveRev 5's near-miss rocks are iron on Easy too: the gun never stops, and a teal one would be shot before the pass.
  const ironNear = L.ironNear || v5;
  const s = seed >>> 0;
  const waves: SvWave[] = [];
  let wx = draw(s, 0, 1, 2 * SV_LINE_X + 1) - SV_LINE_X;
  let wy = draw(s, 0, 2, 2 * SV_LINE_Y + 1) - SV_LINE_Y;
  for (let i = 0; i < SV_WAVES; i++) {
    if (i > 0) {
      wx = clampInt(wx + draw(s, i, 1, 2 * SV_LINE_STEP + 1) - SV_LINE_STEP, -SV_LINE_X, SV_LINE_X);
      wy = clampInt(wy + draw(s, i, 2, 2 * SV_LINE_STEP + 1) - SV_LINE_STEP, -SV_LINE_Y, SV_LINE_Y);
    }
    const last = v4 && i >= SV4_STORM_WAVE;
    const kind = last ? SV4_STORM[(i - SV4_STORM_WAVE) % SV4_STORM.length]!.kind : v4 && i % SV_BLOCK.length === SV4.blastSlot ? SV_W_BLAST : SV_BLOCK[i % SV_BLOCK.length]!;
    const canyon = L.canyons && i % 10 >= 3 && i % 10 <= 5 ? 1 : 0;
    const storm = L.storm && i % 20 >= 11 && i % 20 <= 15 ? 1 : 0;
    waves.push({ z: SV_Z0 + i * SV_WAVE, kind, x: wx * P, y: wy * P, canyon, storm, ...(last ? { last: 1 } : {}) });
  }
  const rocks: SvRock[] = [];
  const add = (r: Omit<SvRock, "id" | "vx" | "vy" | "t0" | "orbit" | "ph" | "w"> & Partial<SvRock>) =>
    rocks.push({ vx: 0, vy: 0, t0: Math.floor(r.z / SV_V), orbit: 0, ph: 0, w: 0, ...r, id: 0 });
  const touch = (r: number) => r + SV_SHIP_R;
  for (let i = 0; i < SV_WAVES; i++) {
    const w = waves[i]!;
    if (w.kind === SV_W_NEAR) {
      const r = ironNear ? F.iron : F.small;
      const [dx, dy] = DIRS[draw(s, i, 10, 8)]!;
      const d = touch(r) * 2 + L.band; // twice the distance to the middle of the band
      add({ z: w.z + SV_NEAR_AT, kind: ironNear ? SV_IRON : SV_SMALL, r, x: w.x + Math.floor((dx * d * P) / 512), y: w.y + Math.floor((dy * d * P) / 512), role: SV_ROLE_NEAR, wave: i });
      // The storm's near-miss rocks come two and three to a wave: the second opposite the first, the third a quarter round.
      // On swerveRev 5 every one of them is at least a pair to thread, so the Lance charges sooner than the columns come.
      if (w.last || v5) {
        const more = w.last ? SV4_STORM[(i - SV4_STORM_WAVE) % SV4_STORM.length]!.near : SV5.nearPair;
        for (let k = 1; k < more; k++) {
          const [ex, ey] = k === 1 ? [-dx, -dy] : [-dy, dx];
          add({ z: w.z + SV_NEAR_AT + k * 120, kind: ironNear ? SV_IRON : SV_SMALL, r, x: w.x + Math.floor((ex * d * P) / 512), y: w.y + Math.floor((ey * d * P) / 512), role: SV_ROLE_NEAR, wave: i });
        }
      }
    } else if (w.kind === SV_W_BIG) {
      add({ z: w.z + SV_BIG_AT, kind: SV_BIG, r: F.big, x: w.x, y: w.y, role: SV_ROLE_TARGET, wave: i });
    } else if (w.kind === SV_W_BLAST) {
      // The orange rock on the line and four teal rocks round it; from Normal up two more drift in from either side, inside
      // the blast's reach only for the last half second or so before the ship arrives (shot early, they are missed).
      const z = w.z + SV_BIG_AT;
      add({ z, kind: SV_BLAST, r: SV4.blastRockR, x: w.x, y: w.y, role: SV_ROLE_BLAST, wave: i });
      const turn = draw(s, i, 50, 2);
      for (let k = 0; k < 4; k++) {
        const [dx, dy] = DIRS[k * 2 + turn]!;
        add({ z: z + (k - 2) * 24, kind: SV_SMALL, r: F.small, x: w.x + dx * SV4.ring, y: w.y + dy * SV4.ring, role: SV_ROLE_RING, wave: i });
      }
      for (let k = 0; k < SV4.ringDrifters[level]; k++) {
        const side = k % 2 ? 1 : -1;
        add({ z: z + 72, kind: SV_SMALL, r: F.small, x: w.x + side * SV4.ring * P, y: w.y, vx: -side * SV4.ringDriftV * P, vy: 0, role: SV_ROLE_RING, wave: i });
      }
    } else if (v5) {
      for (let k = 0; k < SV5.column[level]; k++) add({ z: w.z + k * SV5.columnStep[level], kind: SV_SMALL, r: F.small, x: w.x, y: w.y, role: SV_ROLE_COLUMN, wave: i });
    } else if (w.last) {
      for (let k = 0; k < SV4.column; k++) add({ z: w.z + k * SV4.columnStep, kind: SV_SMALL, r: F.small, x: w.x, y: w.y, role: SV_ROLE_COLUMN, wave: i });
    } else {
      for (const at of SV_COLUMN_AT) add({ z: w.z + at, kind: SV_SMALL, r: F.small, x: w.x, y: w.y, role: SV_ROLE_COLUMN, wave: i });
    }
    // swerveRev 4: from Normal up an iron rock crosses in front of the column, off the Lance's line SV4.gateClear ticks before
    // the ship reaches it (and clear of the ship when it passes): fire too soon and the iron takes the beam.
    if (v4 && L.ironNear && w.kind === SV_W_LANCE) {
      const [dx, dy] = DIRS[draw(s, i, 51, 8)]!;
      const off = (F.iron + SV_LANCE_R) * 256 + SV4.gateClear * SV4.gateV * 256;
      add({ z: w.z - 24, kind: SV_IRON, r: F.iron, x: w.x + Math.floor((dx * off) / 256), y: w.y + Math.floor((dy * off) / 256), vx: dx * SV4.gateV, vy: dy * SV4.gateV, role: SV_ROLE_GATE, wave: i });
    }
    // Hard's spinning cluster round the line (iron in the ring), on big-rock waves.
    if (L.clusters && w.kind === SV_W_BIG && i % 4 === 1) {
      const ph = draw(s, i, 20, 65536);
      const turn = (draw(s, i, 21, 2) ? 1 : -1) * (180 + draw(s, i, 22, 120));
      for (let k = 0; k < 4; k++)
        add({ z: w.z + SV_CLUSTER_AT, kind: k === 0 ? SV_IRON : SV_SMALL, r: F.small, x: w.x, y: w.y, orbit: 56, ph: ph + k * 16384, w: turn, role: SV_ROLE_CLUSTER, wave: i });
    }
    // Hard's iron canyon: walls either side of the line.
    if (w.canyon) for (const at of [0, 204, 396]) for (const side of [-1, 1]) add({ z: w.z + at, kind: SV_IRON, r: F.wall, x: w.x + side * 100 * P, y: w.y + (draw(s, i * 7 + at, 23, 41) - 20) * P, role: SV_ROLE_WALL, wave: i });
    // Expert's drifter: a teal rock that crosses the line before the ship reaches it.
    if (L.drift && w.kind !== SV_W_LANCE && i % 2 === 0) {
      const side = draw(s, i, 30, 2) ? 1 : -1;
      const z = w.z + 420 + 12 * draw(s, i, 31, 4);
      const off = touch(F.small) + L.band + 36;
      add({ z, kind: SV_SMALL, r: F.small, x: w.x + side * off * P, y: w.y, vx: side * P, vy: 0, role: SV_ROLE_DRIFT, wave: i });
    }
    // Decoys, clear of the line's band (the storm's are more, and some of them drift; each is clear as the ship passes it).
    const decoys = F.decoys[level] + (w.last ? SV4.stormDecoys[level] : 0);
    for (let k = 0; k < decoys; k++) {
      for (let tryN = 0; tryN < 8; tryN++) {
        const n = i * 64 + k * 8 + tryN;
        const iron = draw(s, n, 40, 4) < Math.min(L.ironDecoys, F.ironOf4);
        const r = iron ? F.iron + draw(s, n, 41, F.ironSpread) : draw(s, n, 42, 2) ? F.big : F.small;
        const x = (draw(s, n, 43, 2 * SV_BOX_X + 41) - SV_BOX_X - 20) * P;
        const y = (draw(s, n, 44, 2 * SV_BOX_Y + 41) - SV_BOX_Y - 20) * P;
        const clear = (touch(r) + L.band + 12) * P;
        const dx = x - w.x;
        const dy = y - w.y;
        if (dx * dx + dy * dy < clear * clear) continue;
        const mover = w.last && draw(s, n, 46, 4) < SV4.stormMovers[level];
        const v = (salt: number) => draw(s, n, salt, 2 * SV4.stormV[level] + 1) - SV4.stormV[level];
        add({ z: w.z - 96 + 12 * draw(s, n, 45, 47), kind: iron ? SV_IRON : r === F.big ? SV_BIG : SV_SMALL, r, x, y, ...(mover ? { vx: v(47), vy: v(48) } : {}), role: mover ? SV_ROLE_MOVER : SV_ROLE_DECOY, wave: i });
        break;
      }
    }
  }
  rocks.sort((a, b) => a.z - b.z || a.role - b.role || a.x - b.x || a.y - b.y);
  rocks.forEach((r, i) => (r.id = i));
  return { waves, rocks };
}

/* ================================ State ================================= */

export interface SvBolt {
  x: number;
  y: number;
  /** Along the track (u), and where it was fired from. */
  z: number;
  z0: number;
}

export interface SvCloud {
  x: number;
  y: number;
  z: number;
  n: number;
}

/** What the art shows of the last near miss, split, hit and Lance (sim facts, read by nothing in the sim). */
export interface SvMark {
  tick: number;
  x: number;
  y: number;
  z: number;
  r: number;
}

export interface SvLanceMark {
  tick: number;
  x: number;
  y: number;
  z0: number;
  z1: number;
  breaks: number;
}

export interface SvState {
  tick: number;
  rng: number;
  sv: number;
  rev: number;
  level: number;
  acted: number;
  setup: SvSetup;
  /** The ship (1/256 u) and the target the controls hold (u), Fire held. */
  x: number;
  y: number;
  tx: number;
  ty: number;
  fire: number;
  cool: number;
  /** The next rock (by z) the ship has not passed. */
  next: number;
  /** 1 for each field rock broken or hit. */
  gone: number[];
  /** Split halves (1/256 u, drifting); `gone` 1 once broken or hit. */
  extra: (SvRock & { gone: number })[];
  bolts: SvBolt[];
  clouds: SvCloud[];
  shields: number;
  hits: number;
  shards: number;
  near: number;
  charge: number;
  lanceBreaks: number;
  lances: number;
  lastNear: SvMark | null;
  lastSplit: SvMark | null;
  lastHit: SvMark | null;
  lastLance: SvLanceMark | null;
  lastLock: SvMark | null;
  /** swerveRev 4: orange rocks set off, rocks their blasts broke, and the last blast. */
  blasts?: number;
  blastBreaks?: number;
  lastBlast?: SvMark | null;
  /** swerveRev 5: what the beams have paid (SV5.cutPays), and how many cut enough to pay in full. */
  cutPoints?: number;
  fullCuts?: number;
  /** 1 out of the field with a shield left (a win), 2 the shields gone. */
  ended: number;
  endedTick: number;
}

export function svLevelOf(level: string | null | undefined): SvLevel {
  return (SV_LEVEL_NAMES as readonly string[]).includes(level ?? "") ? (level as SvLevel) : "normal";
}

export const svLevelName = (s: Pick<SvState, "level">): SvLevel => SV_LEVEL_NAMES[s.level] ?? "normal";

export function svInit(seed: number, level: SvLevel = "normal", rev: number = SWERVE_REV_COMEBACK): SvState {
  const setup = svSetup(seed, level, rev);
  return {
    tick: 0,
    rng: seed >>> 0,
    sv: SV_MARK,
    rev: svRevOf(rev),
    level: SV_LEVEL_NAMES.indexOf(level),
    acted: 0,
    setup,
    x: 0,
    y: 0,
    tx: 0,
    ty: 0,
    fire: 0,
    cool: 0,
    next: 0,
    gone: setup.rocks.map(() => 0),
    extra: [],
    bolts: [],
    clouds: [],
    shields: SV_SHIELDS,
    hits: 0,
    shards: 0,
    near: 0,
    charge: 0,
    lanceBreaks: 0,
    lances: 0,
    lastNear: null,
    lastSplit: null,
    lastHit: null,
    lastLance: null,
    lastLock: null,
    ended: 0,
    endedTick: 0,
    ...(rev >= SWERVE_REV_LANCE ? { blasts: 0, blastBreaks: 0, lastBlast: null } : {}),
    ...(rev >= SWERVE_REV_AUTO ? { cutPoints: 0, fullCuts: 0 } : {}),
  };
}

/** The ship's place along the track (u) on tick t. */
export const svShipZ = (t: number): number => t * SV_V;

/** The first field rock at or beyond z (u). */
function firstAt(rocks: readonly SvRock[], z: number): number {
  let lo = 0;
  let hi = rocks.length;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (rocks[m]!.z < z) lo = m + 1;
    else hi = m;
  }
  return lo;
}

function d2(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

type Mut = SvState & { goneCopied?: boolean; extraCopied?: boolean };

function markGone(s: Mut, rock: SvRock | (SvRock & { gone: number }), isExtra: boolean): void {
  if (isExtra) {
    if (!s.extraCopied) {
      s.extra = s.extra.map((e) => ({ ...e }));
      s.extraCopied = true;
    }
    const e = s.extra.find((x) => x.id === rock.id && x.z === rock.z && x.t0 === rock.t0 && x.vx === rock.vx)!;
    e.gone = 1;
  } else {
    if (!s.goneCopied) {
      s.gone = s.gone.slice();
      s.goneCopied = true;
    }
    s.gone[rock.id] = 1;
  }
}

/** Break a teal rock (a bolt or the Lance): shards where it broke, a big one splits (not on Easy, not by the Lance). */
function breakRock(s: Mut, rock: SvRock, isExtra: boolean, byLance: boolean): void {
  const at = svRockAt(rock, s.tick);
  markGone(s, rock, isExtra);
  s.clouds = [...s.clouds, { x: at.x, y: at.y, z: rock.z, n: rock.kind === SV_BIG ? SV_BIG_SHARDS : SV_SMALL_SHARDS }];
  if (rock.kind === SV_BIG && !byLance && SV_LEVELS[svLevelName(s)].split) {
    const halves = [-1, 1].map((side) => ({ ...rock, kind: SV_SMALL, r: svField(s.rev).small, x: at.x, y: at.y, vx: side * SV_SPLIT_V, vy: 0, t0: s.tick, orbit: 0, ph: 0, w: 0, role: SV_ROLE_SPLIT, gone: 0 }));
    s.extra = [...s.extra, ...halves];
    s.extraCopied = false;
    s.lastSplit = { tick: s.tick, x: at.x, y: at.y, z: rock.z, r: rock.r };
  }
}

/** The live rocks (field and split halves) with z in (from, to], by z. */
function liveBetween(s: SvState, from: number, to: number): { rock: SvRock; extra: boolean }[] {
  const out: { rock: SvRock; extra: boolean }[] = [];
  const rocks = s.setup.rocks;
  for (let i = firstAt(rocks, from + 1); i < rocks.length && rocks[i]!.z <= to; i++) if (!s.gone[i]) out.push({ rock: rocks[i]!, extra: false });
  for (const e of s.extra) if (!e.gone && e.z > from && e.z <= to) out.push({ rock: e, extra: true });
  out.sort((a, b) => a.rock.z - b.rock.z);
  return out;
}

/**
 * swerveRev 4: an orange rock goes off. Every teal rock ahead of the ship within reach shatters whole (a big one does not
 * split) and spills its shards; another orange rock in reach goes off too, on the same tick; iron and the ship are
 * untouched. Nothing a blast breaks counts as a Lance break, and the orange rock itself spills no shards.
 */
function detonate(s: Mut, first: { rock: SvRock; extra: boolean }): void {
  const queue = [first];
  markGone(s, first.rock, first.extra);
  const ship = svShipZ(s.tick);
  for (let q = 0; q < queue.length; q++) {
    const { rock } = queue[q]!;
    const c = svRockAt(rock, s.tick);
    s.blasts = (s.blasts ?? 0) + 1;
    s.lastBlast = { tick: s.tick, x: c.x, y: c.y, z: rock.z, r: rock.r };
    for (const near of liveBetween(s, Math.max(ship, rock.z - SV4.blastAlong - 1), rock.z + SV4.blastAlong)) {
      if (near.rock.kind === SV_IRON) continue;
      const at = svRockAt(near.rock, s.tick);
      const reach = (SV4.blastReach + near.rock.r) * P;
      if (d2(at.x, at.y, c.x, c.y) > reach * reach) continue;
      if (near.rock.kind === SV_BLAST) {
        markGone(s, near.rock, near.extra);
        queue.push(near);
      } else {
        breakRock(s, near.rock, near.extra, true);
        s.blastBreaks = (s.blastBreaks ?? 0) + 1;
      }
    }
  }
}

/** swerveRev 4's Lance: every teal rock on the ship's line until iron; the orange rocks on it go off after (their breaks are not the beam's). */
function lance4(s: Mut): void {
  const z = svShipZ(s.tick);
  let breaks = 0;
  let z1 = z + SV_LANCE_RANGE;
  const blasts: { rock: SvRock; extra: boolean }[] = [];
  for (const hit of liveBetween(s, z, z + SV_LANCE_RANGE)) {
    const at = svRockAt(hit.rock, s.tick);
    const reach = (hit.rock.r + SV_LANCE_R) * P;
    if (d2(at.x, at.y, s.x, s.y) >= reach * reach) continue;
    if (hit.rock.kind === SV_IRON) {
      z1 = hit.rock.z;
      break;
    }
    if (hit.rock.kind === SV_BLAST) blasts.push(hit);
    else {
      breakRock(s, hit.rock, hit.extra, true);
      breaks += 1;
    }
  }
  for (const b of blasts) if (!s.gone[b.rock.id]) detonate(s, b);
  s.lanceBreaks += breaks;
  s.lances += 1;
  s.charge = 0;
  s.lastLance = { tick: s.tick, x: s.x, y: s.y, z0: z, z1, breaks };
  if (s.rev >= SWERVE_REV_AUTO) {
    s.cutPoints = (s.cutPoints ?? 0) + svCutPays(breaks);
    if (breaks >= SV5.cutPays.length - 1) s.fullCuts = (s.fullCuts ?? 0) + 1;
  }
}

/** The rocks a beam fired on this tick would cut, nearest first (display only: the look lights them while the Lance is charged). */
export function svLanceLine(s: SvState): SvRock[] {
  const z = svShipZ(s.tick);
  const out: SvRock[] = [];
  for (const { rock } of liveBetween(s, z, z + SV_LANCE_RANGE)) {
    const at = svRockAt(rock, s.tick);
    const reach = (rock.r + SV_LANCE_R) * P;
    if (d2(at.x, at.y, s.x, s.y) >= reach * reach) continue;
    if (rock.kind === SV_IRON) break;
    if (rock.kind !== SV_BLAST) out.push(rock);
  }
  return out;
}

function shoot(s: Mut): void {
  const z = svShipZ(s.tick);
  if (s.charge >= SV_CHARGE && s.rev < SWERVE_REV_LANCE) {
    // The Lance: every teal rock on the ship's line, nearest first, until iron.
    let breaks = 0;
    let z1 = z + SV_LANCE_RANGE;
    for (const { rock, extra } of liveBetween(s, z, z + SV_LANCE_RANGE)) {
      const at = svRockAt(rock, s.tick);
      const reach = (rock.r + SV_LANCE_R) * P;
      if (d2(at.x, at.y, s.x, s.y) >= reach * reach) continue;
      if (rock.kind === SV_IRON) {
        z1 = rock.z;
        break;
      }
      breakRock(s, rock, extra, true);
      breaks += 1;
    }
    s.lanceBreaks += breaks;
    s.lances += 1;
    s.charge = 0;
    s.lastLance = { tick: s.tick, x: s.x, y: s.y, z0: z, z1, breaks };
    return;
  }
  let bx = s.x;
  let by = s.y;
  if (SV_LEVELS[svLevelName(s)].lock) {
    let best = -1;
    let bestRock: SvRock | null = null;
    for (const { rock } of liveBetween(s, z, z + svGunReach(s.rev))) {
      if (rock.kind === SV_IRON) continue;
      const at = svRockAt(rock, s.tick);
      const dd = d2(at.x, at.y, s.x, s.y);
      if (dd <= SV_LOCK_R * P * (SV_LOCK_R * P) && (best < 0 || dd < best)) {
        best = dd;
        bestRock = rock;
        bx = at.x;
        by = at.y;
      }
    }
    if (bestRock) s.lastLock = { tick: s.tick, x: bx, y: by, z: bestRock.z, r: bestRock.r };
  }
  s.bolts = [...s.bolts, { x: bx, y: by, z, z0: z }];
}

function moveBolts(s: Mut): void {
  if (!s.bolts.length) return;
  const kept: SvBolt[] = [];
  const range = svGunReach(s.rev);
  for (const b of s.bolts) {
    const z = b.z + SV_BOLT_V;
    let done = false;
    for (const { rock, extra } of liveBetween(s, b.z, z)) {
      const at = svRockAt(rock, s.tick);
      const reach = (rock.r + SV_BOLT_R) * P;
      if (d2(at.x, at.y, b.x, b.y) >= reach * reach) continue;
      if (rock.kind === SV_BLAST) detonate(s, { rock, extra });
      else if (rock.kind !== SV_IRON) breakRock(s, rock, extra, false);
      done = true;
      break;
    }
    if (!done && z - b.z0 < range) kept.push({ ...b, z });
  }
  s.bolts = kept;
}

/** The ship passes a rock: a touch costs a shield (and the rock), a pass inside the band is a near miss. */
function pass(s: Mut, rock: SvRock, extra: boolean): void {
  const at = svRockAt(rock, s.tick);
  const dd = d2(at.x, at.y, s.x, s.y);
  const t = (rock.r + SV_SHIP_R) * P;
  const band = (rock.r + SV_SHIP_R + SV_LEVELS[svLevelName(s)].band) * P;
  if (dd < t * t) {
    markGone(s, rock, extra);
    s.shields -= 1;
    s.hits += 1;
    // swerveRev 5: what the ring held goes with the shield.
    if (s.rev >= SWERVE_REV_AUTO) s.charge = 0;
    s.lastHit = { tick: s.tick, x: at.x, y: at.y, z: rock.z, r: rock.r };
  } else if (dd <= band * band) {
    s.near += 1;
    s.charge = Math.min(SV_CHARGE, s.charge + 1);
    s.lastNear = { tick: s.tick, x: at.x, y: at.y, z: rock.z, r: rock.r };
  }
}

export function svStep(state: SvState, input: ArcadeInputEvent | null): SvState {
  if (state.ended) return state;
  const s: Mut = { ...state, tick: state.tick + 1 };
  if (input && input.k === SV_INPUT_STEER) {
    s.acted = 1;
    s.tx = clampInt(input.a, -SV_BOX_X, SV_BOX_X);
    s.ty = clampInt(input.b, -SV_BOX_Y, SV_BOX_Y);
    // swerveRev 5 has no Fire: a log that still holds the old value changes nothing.
    s.fire = input.c && s.rev < SWERVE_REV_AUTO ? 1 : 0;
  }
  const step = SV_STEER * P;
  s.x += clampInt(s.tx * P - s.x, -step, step);
  s.y += clampInt(s.ty * P - s.y, -step, step);
  if (input && input.k === SV_INPUT_LANCE && s.rev >= SWERVE_REV_LANCE) {
    s.acted = 1;
    if (s.charge >= SV_CHARGE) lance4(s);
  }
  if (s.cool > 0) s.cool -= 1;
  if ((s.fire || s.rev >= SWERVE_REV_AUTO) && s.cool === 0) {
    shoot(s);
    s.cool = SV_FIRE_EVERY;
  }
  moveBolts(s);
  const z0 = svShipZ(s.tick - 1);
  const z1 = svShipZ(s.tick);
  const rocks = s.setup.rocks;
  while (s.next < rocks.length && rocks[s.next]!.z <= z1) {
    if (!s.gone[s.next]) pass(s, rocks[s.next]!, false);
    s.next += 1;
  }
  for (const e of s.extra) if (!e.gone && e.z > z0 && e.z <= z1) pass(s, e, true);
  if (s.extra.length && s.extra.every((e) => e.z <= z1)) s.extra = [];
  if (s.clouds.length) {
    const kept: SvCloud[] = [];
    for (const c of s.clouds) {
      if (c.z > z1) kept.push(c);
      else if (d2(c.x, c.y, s.x, s.y) <= SV_CLOUD_R * P * (SV_CLOUD_R * P)) s.shards += c.n;
    }
    s.clouds = kept;
  }
  delete s.goneCopied;
  delete s.extraCopied;
  if (s.shields <= 0) return { ...s, shields: 0, ended: 2, endedTick: s.tick };
  if (s.tick >= SV_RUN_TICKS) return { ...s, ended: 1, endedTick: s.tick };
  return s;
}

/* =============================== Scoring ================================= */

export const SV_SHARDS_MAX = 100;
export const SV_SHARDS_FULL = 60;
export const SV_NEAR_EACH = 2;
export const SV_NEAR_MAX = 40;
export const SV_LANCE_EACH = 3;
export const SV_LANCE_MAX = 30;
export const SV_SHIELD_EACH = 10;
export const SV_SHIELD_MAX = 30;

export const SV_STD_SPEC: StdSpec = {
  field: "swerveRev",
  // Rev 2 and 3's parts (rev 4's are SV_STD_SPEC_V4).
  rev: SWERVE_REV_FIELD,
  parts: [
    { key: "core", label: "Shards", max: SV_SHARDS_MAX, of: SV_SHARDS_FULL, item: "shard", how: `fly through the shards broken rocks spill, all of it at ${SV_SHARDS_FULL}` },
    { key: "near", label: "Near misses", max: SV_NEAR_MAX, of: SV_NEAR_MAX / SV_NEAR_EACH, item: "near miss", how: `${SV_NEAR_EACH} for each rock passed close without touching` },
    { key: "lance", label: "Lance breaks", max: SV_LANCE_MAX, of: SV_LANCE_MAX / SV_LANCE_EACH, item: "rock", how: `${SV_LANCE_EACH} for each teal rock a Lance breaks` },
    { key: "untouched", label: "Untouched", max: SV_SHIELD_MAX, of: SV_SHIELDS, item: "shield", how: `${SV_SHIELD_EACH} for each shield still up when you fly out of the field` },
  ],
};

/** swerveRev 4's parts: the same four at the same weights, on SV4's targets. */
export const SV_STD_SPEC_V4: StdSpec = {
  field: "swerveRev",
  rev: SWERVE_REV_LANCE,
  parts: [
    { key: "core", label: "Shards", max: SV_SHARDS_MAX, of: SV4.shardsFull, item: "shard", how: `fly through the shards broken rocks spill, all of it at ${SV4.shardsFull}` },
    { key: "near", label: "Near misses", max: SV_NEAR_MAX, of: SV4.nearFull, item: "near miss", how: `rocks passed close without touching, all of it at ${SV4.nearFull}` },
    { key: "lance", label: "Lance breaks", max: SV_LANCE_MAX, of: SV4.lanceFull, item: "rock", how: `teal rocks a Lance breaks, all of it at ${SV4.lanceFull}` },
    { key: "untouched", label: "Untouched", max: SV_SHIELD_MAX, of: SV_SHIELDS, item: "shield", how: `${SV_SHIELD_EACH} for each shield still up when you fly out of the field` },
  ],
};

/** swerveRev 5's parts: the gun's shards and the shields are worth less, near misses and the Lance more. */
export const SV_STD_SPEC_V5: StdSpec = {
  field: "swerveRev",
  rev: SWERVE_REV_AUTO,
  parts: [
    { key: "core", label: "Shards", max: SV5.shardsMax, of: SV5.shardsFull, item: "shard", how: `fly through the shards broken rocks spill, all of it at ${SV5.shardsFull}` },
    { key: "near", label: "Near misses", max: SV5.nearMax, of: SV5.nearFull, item: "near miss", how: `${SV5.nearMax / SV5.nearFull} for each rock passed close without touching` },
    { key: "lance", label: "Lance breaks", max: SV5.lanceMax, of: SV5.lanceMax / SV5.cutPays[4]!, item: "full beam", how: `a beam pays ${SV5.cutPays[1]} for one teal rock a Lance breaks, ${SV5.cutPays[2]} for two, ${SV5.cutPays[3]} for three and ${SV5.cutPays[4]} for four or more` },
    { key: "untouched", label: "Untouched", max: SV5.shieldsMax, of: SV_SHIELDS, item: "shield", how: "for the shields still up when you fly out of the field, all of it with three" },
  ],
};

/** The shards that fill the Shards part on a stamp. */
export const svShardsFull = (rev: number): number => (rev >= SWERVE_REV_AUTO ? SV5.shardsFull : rev >= SWERVE_REV_LANCE ? SV4.shardsFull : SV_SHARDS_FULL);

/** A round's spec: rev 5's, rev 4's, or the comeback's for rev 2 and 3. */
export const svStdSpec = (rev: number): StdSpec => (rev >= SWERVE_REV_AUTO ? SV_STD_SPEC_V5 : rev >= SWERVE_REV_LANCE ? SV_STD_SPEC_V4 : SV_STD_SPEC);

export const SV_BAND_CURVE = bandCurve([0, SV5.shardsFull], [0, SV5.shardsMax]);

/** Shields counted for Untouched: only once out of the field (a run in progress has not kept them yet). */
export const svShieldsKept = (s: Pick<SvState, "ended" | "shields">): number => (s.ended === 1 ? s.shields : 0);

export function svStdParts(state: SvState): StdPart[] {
  const kept = svShieldsKept(state);
  if (state.rev >= SWERVE_REV_AUTO) {
    return [
      stdPart(SV_STD_SPEC_V5, "core", stdLine(SV5.shardsMax, state.shards, SV5.shardsFull), `${state.shards} shard${state.shards === 1 ? "" : "s"}`),
      stdPart(SV_STD_SPEC_V5, "near", stdLine(SV5.nearMax, state.near, SV5.nearFull), `${state.near} near miss${state.near === 1 ? "" : "es"}`),
      stdPart(SV_STD_SPEC_V5, "lance", Math.min(SV5.lanceMax, state.cutPoints ?? 0), `${state.lanceBreaks} Lance break${state.lanceBreaks === 1 ? "" : "s"} in ${state.lances} beam${state.lances === 1 ? "" : "s"}`),
      stdPart(SV_STD_SPEC_V5, "untouched", stdLine(SV5.shieldsMax, kept, SV_SHIELDS), `${kept} shield${kept === 1 ? "" : "s"} kept`),
    ];
  }
  if (state.rev >= SWERVE_REV_LANCE) {
    return [
      stdPart(SV_STD_SPEC_V4, "core", stdLine(SV_SHARDS_MAX, state.shards, SV4.shardsFull), `${state.shards} shard${state.shards === 1 ? "" : "s"}`),
      stdPart(SV_STD_SPEC_V4, "near", stdLine(SV_NEAR_MAX, state.near, SV4.nearFull), `${state.near} near miss${state.near === 1 ? "" : "es"}`),
      stdPart(SV_STD_SPEC_V4, "lance", stdLine(SV_LANCE_MAX, state.lanceBreaks, SV4.lanceFull), `${state.lanceBreaks} Lance break${state.lanceBreaks === 1 ? "" : "s"}`),
      stdPart(SV_STD_SPEC_V4, "untouched", stdEach(kept, SV_SHIELD_EACH, SV_SHIELD_MAX), `${kept} shield${kept === 1 ? "" : "s"} kept`),
    ];
  }
  return [
    stdPart(SV_STD_SPEC, "core", stdLine(SV_SHARDS_MAX, state.shards, SV_SHARDS_FULL), `${state.shards} shard${state.shards === 1 ? "" : "s"}`),
    stdPart(SV_STD_SPEC, "near", stdEach(state.near, SV_NEAR_EACH, SV_NEAR_MAX), `${state.near} near miss${state.near === 1 ? "" : "es"}`),
    stdPart(SV_STD_SPEC, "lance", stdEach(state.lanceBreaks, SV_LANCE_EACH, SV_LANCE_MAX), `${state.lanceBreaks} Lance break${state.lanceBreaks === 1 ? "" : "s"}`),
    stdPart(SV_STD_SPEC, "untouched", stdEach(kept, SV_SHIELD_EACH, SV_SHIELD_MAX), `${kept} shield${kept === 1 ? "" : "s"} kept`),
  ];
}

export function svScore(state: SvState): number {
  return stdScore(svStdParts(state), Boolean(state.acted));
}

export function svBandParts(state: SvState): BandParts {
  const parts = svStdParts(state);
  const core = parts[0]!.points;
  return { units: state.shards, points: core, bonus: stdSum(parts) - core, penalty: 0, finished: state.ended === 1, text: parts[0]!.detail };
}

export const SV_CHECKPOINT_INTERVAL = 300;

export interface SvCheckpoint {
  tick: number;
  checksum: number;
}

export function svCheckpointInts(s: SvState): number[] {
  return [s.tick, s.x, s.y, s.tx, s.ty, s.fire, s.cool, s.next, s.shards, s.near, s.charge, s.lanceBreaks, s.hits, s.bolts.length, s.clouds.length, s.extra.length, ...(s.rev >= SWERVE_REV_AUTO ? [s.cutPoints ?? 0] : [])];
}

export function svCheckpoint(s: SvState): SvCheckpoint {
  return { tick: s.tick, checksum: hashInts(svCheckpointInts(s)) };
}

const games = new Map<string, ArcadeGame<SvState, ArcadeInputEvent | null>>();

/** Swerve's comeback game at a level (the deal's; rounds without one are Normal) and stamp (2 unless the round says 3, 4 or 5). */
export function swerveGame2(level: SvLevel = "normal", rev: number = SWERVE_REV_COMEBACK): ArcadeGame<SvState, ArcadeInputEvent | null> {
  const r = svRevOf(rev);
  const key = `${level}:${r}`;
  let g = games.get(key);
  if (!g) {
    g = {
      key: "swerve",
      runTicks: SV_RUN_TICKS,
      init: (seed: number) => svInit(seed, level, r),
      step: (s, input) => svStep(s, input),
      isOver: (s) => s.ended !== 0,
      score: (s) => svScore(s),
      draw: () => {},
      inputRanges: r >= SWERVE_REV_LANCE ? SV_INPUT_RANGES_V4 : SV_INPUT_RANGES,
    };
    games.set(key, g);
  }
  return g;
}

/** The wave the ship is in (the last whose hold has begun) on tick t. */
export function svWaveAt(setup: SvSetup, t: number): number {
  const z = svShipZ(t);
  let i = 0;
  while (i + 1 < setup.waves.length && setup.waves[i + 1]!.z - SV_HOLD_FROM <= z) i++;
  return i;
}
