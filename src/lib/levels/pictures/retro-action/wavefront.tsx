/**
 * Wavefront's lever picture (D5, 23 Nov 2026; the lever-picture slot P2 builds, src/lib/levels/leverPicture.tsx, whose
 * worked example is Breaker's): the enemy bolts in the air. Drawn from the level's own settings, FLEET20_LEVELS (the plain
 * table the wavRev 20 sim reads): a bolt for each plain shot a formation fires in eight seconds half way through a run, a
 * ship diving, and the lives.
 */
import { FLEET20_LEVELS } from "@/lib/arcade/wavefrontFleetTuning";
import type { Level } from "@/lib/levels/levels";

/** The slot's props (P2's LeverPictureProps, declared here until the slot is on main). */
export interface WavefrontPictureProps {
  level: Level;
  size: "l" | "s";
}

/** What the picture draws, from the level's settings. */
function settingsAt(level: Level): { volley: number; lives: number } {
  const lv = FLEET20_LEVELS[level];
  return { volley: Math.trunc(960 / (lv.shotEvery + (lv.late?.shotEvery ?? lv.shotEvery))), lives: lv.lives };
}

/** A small enemy ship (an arrowhead) centred on (x, y). */
function shipPath(x: number, y: number, w: number): string {
  const h = w * 0.7;
  return `M ${x} ${y + h / 2} L ${x - w / 2} ${y - h / 2} L ${x} ${y - h / 6} L ${x + w / 2} ${y - h / 2} Z`;
}

export function WavefrontPicture({ level, size }: WavefrontPictureProps) {
  const lv = settingsAt(level);
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const cols = 7;
  const shipW = 14;
  const pitch = (W - 24) / (cols - 1);
  const rowY = 14;
  const xs = Array.from({ length: cols }, (_, i) => 12 + i * pitch);
  // Eight seconds of plain shots, from columns spread across the row.
  const firing = Array.from({ length: lv.volley }, (_, k) => Math.round(((k + 0.5) * cols) / lv.volley - 0.5));
  const boltH = size === "l" ? 9 : 7;
  const shipY = H - 12;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-wavefront-picture={level}>
      {xs.map((x, i) => (i === cols - 2 ? null : <path key={i} d={shipPath(x, rowY, shipW)} fill="var(--jz-cyan)" opacity={0.85} />))}
      <path d={shipPath(xs[cols - 2]! - 10, rowY + (H - rowY) * 0.42, shipW)} fill="var(--jz-cyan)" transform={`rotate(-25 ${xs[cols - 2]! - 10} ${rowY + (H - rowY) * 0.42})`} />
      {firing.map((c, k) => {
        const x = xs[c]!;
        // Staggered heights, as a volley's bolts leave their ships one after another.
        const y = rowY + 12 + ((k % 3) * (H - rowY - 40)) / 4;
        return <rect key={`b${k}`} x={x - 1.5} y={y} width={3} height={boltH} rx={1.5} fill="var(--jz-red)" />;
      })}
      <path d={`M ${W / 2} ${shipY - 7} L ${W / 2 - 10} ${shipY + 5} L ${W / 2 + 10} ${shipY + 5} Z`} fill="var(--jz-gold)" />
      {Array.from({ length: lv.lives }, (_, i) => (
        <circle key={`l${i}`} cx={W - 10 - i * 8} cy={H - 6} r={2.5} fill="var(--jz-gold)" />
      ))}
    </svg>
  );
}

/** The lever in a few words, from the same settings. */
export function wavefrontWords(level: Level): string {
  const lv = settingsAt(level);
  return `${lv.volley} shots every 8 s, ${lv.lives} lives`;
}
