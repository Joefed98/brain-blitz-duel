/**
 * Rally's lever pictures (rallyRev 17, 22 Dec 2026; the lever is the paddle's width): drawn from the level's own settings
 * (RALLY_ATTACK_LEVELS in src/lib/arcade/rallyAttackTuning.ts, the table the sim reads): the court, the two finish
 * panels at their widths, the paddle at its starting width and, inside it, the narrowest it shrinks to, both bumpers when
 * they are on court from the first serve (faint when they arrive later, none when the level has none), a gold ball for
 * each in play at once and the lives as small balls.
 */
import { RALLY_ATTACK_LEVELS } from "@/lib/arcade/rallyAttackTuning";
import type { Level } from "@/lib/levels/levels";

/** The picture slot's props (P2's LeverPictureProps, declared here until that slot is on main). */
interface LeverPictureProps {
  level: Level;
  size: "l" | "s";
}

const COURT_W = 420;
const RUN_S = 60;

export function RallyPicture({ level, size }: LeverPictureProps) {
  const lv = RALLY_ATTACK_LEVELS[level];
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const pad = 6;
  const courtW = W - pad * 2;
  const scale = courtW / COURT_W;
  const start = lv.paddleStart * scale;
  const min = lv.paddleMin * scale;
  const py = H - 12;
  const bumper = (s: number, x: number, y: number, key: string) =>
    s >= RUN_S ? null : <circle key={key} cx={x} cy={y} r={5} fill={s === 0 ? "var(--jz-cyan)" : "none"} stroke="var(--jz-cyan)" strokeWidth={1} strokeDasharray={s === 0 ? undefined : "2 2"} />;
  const lives = Array.from({ length: lv.lives }, (_, i) => <circle key={`l${i}`} cx={pad + 6 + i * 9} cy={pad + 6} r={3} fill="var(--jz-player-4)" />);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-rally-picture={level}>
      <rect x={pad} y={pad} width={courtW} height={H - pad * 2} rx={3} fill="var(--jz-well)" stroke="var(--jz-line)" strokeWidth={1} />
      {lives}
      {bumper(lv.bumper1S, W * 0.38, H * 0.42, "b1")}
      {bumper(lv.bumper2S, W * 0.64, H * 0.36, "b2")}
      {lv.goldAtS.map((s, i) => (
        <circle key={`g${s}`} cx={W * (0.55 - i * 0.2)} cy={H * 0.58} r={3.5} fill="var(--jz-gold)" />
      ))}
      <rect x={W * 0.38} y={pad} width={lv.standardW * scale} height={4} fill="var(--jz-cyan)" />
      <rect x={W * 0.7} y={pad} width={lv.difficultW * scale} height={4} fill="var(--jz-gold)" />
      <rect x={(W - start) / 2} y={py} width={start} height={5} rx={2.5} fill="var(--jz-text-3)" />
      <rect x={(W - min) / 2} y={py} width={min} height={5} rx={2.5} fill="var(--jz-white)" />
    </svg>
  );
}

/** The lever in a few words, from the same settings. */
export function rallyWords(level: Level): string {
  const lv = RALLY_ATTACK_LEVELS[level];
  const share = Math.round((100 * lv.paddleStart) / COURT_W);
  if (level === "normal") return `A paddle ${share} % of the court`;
  return `A ${share} % paddle, ${lv.goldAtS.length > 1 ? "two gold balls" : "no bumpers"}`;
}
