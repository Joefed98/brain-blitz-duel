/**
 * Orbit's lever picture (the lever-picture slot, src/lib/levels/leverPicture.tsx): the size of the planets' orbits and how
 * many wear an asteroid belt. Drawn from the level's own settings (GAME_LEVELS.orbit, the display copy of orbitRev 20's
 * ORBIT_RACE_LEVELS): the course's 40 planets and the sun as a snake of four rows from the first planet (bottom left), each
 * at its orbit's size, the belted ones ringed with rocks and the black holes dark. Normal is mirrored here so the Games page
 * never loads the sim.
 */
import { gameLevelSettings } from "@/lib/levels/gameLevels";
import type { Level } from "@/lib/levels/levels";

/** The picture's props (P2's LeverPictureProps; declared here, P2's slot isn't on main yet). */
export interface OrbitPictureProps {
  level: Level;
  size: "l" | "s";
}

export interface OrbitPictureSettings {
  ringPx: readonly number[];
  belts: number;
  holes: number;
}
/** orbitRev 20's Normal (orbit-race-check holds it to ORBIT_RACE_LEVELS.normal). */
export const ORBIT_PICTURE_NORMAL: OrbitPictureSettings = { ringPx: [98, 74], belts: 6, holes: 2 };
const PLANETS = 40;
/** The bodies drawn: the 40 planets, then the sun (never belted). */
const BODIES = PLANETS + 1;

const settingsAt = (level: Level): OrbitPictureSettings => gameLevelSettings<OrbitPictureSettings>("orbit", level) ?? ORBIT_PICTURE_NORMAL;
/** Whether planet n (1-based) is one of `count` spread along the later planets (the picture's own spacing). */
const spread = (n: number, count: number, from: number): boolean => {
  for (let k = 0; k < count; k++) if (from + Math.round((k * (PLANETS - from)) / Math.max(1, count - 1)) === n) return true;
  return false;
};

export function OrbitPicture({ level, size }: OrbitPictureProps) {
  const set = settingsAt(level);
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const pad = 10;
  const cols = 11;
  const rows = 4;
  const dx = (W - pad * 2) / (cols - 1);
  const dy = (H - pad * 2) / (rows - 1);
  const parts = [];
  // The course as a snake: row 0 at the bottom, left to right, then right to left, and so on.
  const at = (n: number) => {
    const k = n - 1;
    const row = Math.trunc(k / cols);
    const col = row % 2 === 0 ? k % cols : cols - 1 - (k % cols);
    return { x: pad + col * dx, y: H - pad - row * dy };
  };
  for (let n = 1; n < BODIES; n++) {
    const a = at(n);
    const b = at(n + 1);
    parts.push(<line key={`hop-${n}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--jz-line)" strokeWidth={1} />);
  }
  for (let n = 1; n <= BODIES; n++) {
    const { x, y } = at(n);
    const last = n === BODIES;
    const ring = set.ringPx[0]! + ((set.ringPx[1]! - set.ringPx[0]!) * (n - 1)) / PLANETS;
    const r = (ring / 118) * (size === "l" ? 5 : 3.8);
    parts.push(<circle key={`p-${n}`} cx={x} cy={y} r={last ? (size === "l" ? 6 : 4.8) : r} fill={last ? "var(--jz-gold)" : "var(--jz-cyan)"} />);
    if (!last && spread(n, set.belts, 8)) parts.push(<circle key={`belt-${n}`} cx={x} cy={y} r={r + 2.4} fill="none" stroke="var(--jz-text)" strokeWidth={1.4} strokeDasharray="2 1.5" />);
  }
  for (let k = 0; k < set.holes; k++) {
    const { x, y } = at(12 + k * 9);
    parts.push(<circle key={`hole-${k}`} data-hole="" cx={x + dx / 2} cy={y + dy * 0.45} r={size === "l" ? 3.4 : 2.6} fill="var(--jz-bg)" stroke="var(--jz-text)" strokeWidth={1.2} />);
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-orbit-picture={level}>
      {parts}
    </svg>
  );
}

/** The lever in a few words, from the same settings. */
export function orbitWords(level: Level): string {
  const { belts, holes } = settingsAt(level);
  if (!belts) return "Big orbits, no belts";
  return `Up to ${belts} belts, ${holes} black holes`;
}
