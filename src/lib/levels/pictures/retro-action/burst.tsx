/**
 * Fission's lever picture (the lever-picture slot, src/lib/levels/leverPicture.tsx): the atoms in each wave. Drawn from the
 * level's own settings (FUSION19_LEVELS in src/lib/arcade/burstFusionTuning.ts, the table the sim reads on burstRev 19): the
 * opening wave's atoms at their sizes (Easy's a quarter bigger), the five waves' hits as a strip of bars, and the lives.
 */
import { FUSION19_LEVELS } from "@/lib/arcade/burstFusionTuning";
import type { Level } from "@/lib/levels/levels";

/** The slot's props (P2's LeverPictureProps, declared here until the slot is on main). */
export interface BurstPictureProps {
  level: Level;
  size: "l" | "s";
}

/** The atom radii, px (burst.ts BURST_RADIUS_SIGNED: L, M, S, XS), and the hits an atom holds (L 15 … XS 1). */
const RADIUS = [44, 32, 21, 14];
const ATOMS = [15, 7, 3, 1];
/** The boss's two rings and its own hit (burstFusion.ts FUSION_BOSS_RINGS). */
const BOSS = 3;
/** The colours of the sizes, from the player palette's tokens (L, M, S, XS). */
const SIZE_COLOURS = ["--jz-player-2", "--jz-player-1", "--jz-player-0", "--jz-player-8"];

function settingsAt(level: Level): { waves: readonly (readonly number[])[]; hits: readonly number[]; lives: number; sizePct: number } {
  const lv = FUSION19_LEVELS[level];
  const waves = [...lv.waves, lv.bossInto].map((w) => w.map((a) => a.size));
  return { waves, hits: waves.map((w, i) => w.reduce((n, size) => n + ATOMS[size]!, i === 4 ? BOSS : 0)), lives: lv.lives, sizePct: lv.sizePct };
}

export function BurstPicture({ level, size }: BurstPictureProps) {
  const lv = settingsAt(level);
  const W = 180;
  const H = size === "l" ? 112 : 80;
  // The opening wave, scaled from the world's 390 px to the picture's width.
  const scale = (W / 390) * (lv.sizePct / 100) * (size === "l" ? 1.25 : 1);
  const first = lv.waves[0] ?? [];
  const gap = W / (first.length + 1);
  const atomY = size === "l" ? 34 : 26;
  // The five waves' atoms as bars along the bottom (every split piece and the boss's hits counted), on one scale for every level (33).
  const counts = lv.hits;
  const barW = 22;
  const barMax = H - atomY - 28;
  const lane = (W - 20 - barW * 5) / 4;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-burst-picture={level}>
      {first.map((s, k) => (
        <circle key={`a${k}`} cx={gap * (k + 1)} cy={atomY} r={Math.max(3, RADIUS[s]! * scale)} fill={`var(${SIZE_COLOURS[s]})`} />
      ))}
      {counts.map((n, w) => {
        const h = Math.max(2, (barMax * n) / 33);
        return <rect key={`w${w}`} x={10 + w * (barW + lane)} y={H - 12 - h} width={barW} height={h} rx={2} fill="var(--jz-text-3)" opacity={0.85} />;
      })}
      {Array.from({ length: lv.lives }, (_, i) => (
        <circle key={`l${i}`} cx={W - 10 - i * 8} cy={6} r={2.5} fill="var(--jz-gold)" />
      ))}
    </svg>
  );
}

/** The lever in a few words, from the same settings. */
export function burstWords(level: Level): string {
  const lv = settingsAt(level);
  const total = lv.hits.reduce((n, h) => n + h, 0);
  const opening = lv.waves[0]?.length ?? 1;
  const first = opening === 1 ? "One atom to start" : `${opening === 2 ? "Two" : "Three"} atoms at once`;
  const lives = lv.lives === 3 ? "" : `, ${lv.lives} lives`;
  return `${first}, ${total} hits in all${lives}`;
}
