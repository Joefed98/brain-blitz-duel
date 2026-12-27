/**
 * Swallow the Sun's lever picture (Dec 2026; docs/arcade-standard/swallow.md "Levels"): the black hole skimming a big world
 * (the band it may skim in to scale), the worlds that swing in pairs and the sun with its flares, from the level's own row of
 * SWALLOW_LEVELS_PLAIN (proved equal to the sim's table by swallow-check). Colours only through the design tokens.
 */
import type { Level } from "@/lib/levels/levels";
import { SWALLOW_LEVELS_PLAIN, SWALLOW_NORMAL_PLAIN } from "@/lib/levels/spaceLevels.data";

const settingsAt = (level: Level) => (level === "normal" ? SWALLOW_NORMAL_PLAIN : SWALLOW_LEVELS_PLAIN[level]);

export function SwallowPicture({ level, size }: { level: Level; size: "l" | "s" }) {
  const s = settingsAt(level);
  const W = 180;
  const H = size === "l" ? 112 : 80;
  const y = H / 2;
  const hole = 12;
  const band = (hole * s.band) / 1000 + 2;
  const world = (hole * s.ladder * 1.25) / 100;
  const line = { fill: "var(--jz-well)", stroke: "var(--jz-motif-retro)", strokeWidth: 1.4 } as const;
  const wx = 24 + hole + band + world;
  const sun = (hole * s.sun * 1.35) / 100;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-swallow-picture={level}>
      {s.flares ? <path d={`M${W - 6} ${y - 34}L${W - 30} ${y}L${W - 54} ${y + 34}`} fill="none" stroke="var(--jz-gold)" strokeWidth={4} strokeLinecap="round" /> : null}
      <circle cx={W - 30} cy={y} r={sun} fill="var(--jz-gold)" />
      <circle cx={24} cy={y} r={hole + band} fill="none" stroke="var(--jz-cyan)" strokeWidth={1.2} strokeDasharray="2.4 2.6" />
      <circle cx={24} cy={y} r={hole} fill="var(--jz-bg)" stroke="var(--jz-gold)" strokeWidth={2} />
      {s.pairs ? (
        <>
          <path d={`M${wx} ${y - 12}V${y + 12}`} stroke="var(--jz-text-2)" strokeWidth={1} strokeDasharray="2 2" />
          <circle cx={wx} cy={y - 16} r={world * 0.8} {...line} />
          <circle cx={wx} cy={y + 16} r={world * 0.8} {...line} />
        </>
      ) : (
        <circle cx={wx} cy={y} r={world} {...line} />
      )}
    </svg>
  );
}

/** The lever in a few words: how close a skim must be, the pairs and the flares. */
export function swallowWords(level: Level): string {
  const s = settingsAt(level);
  const skim = s.band >= 600 ? "Wide skims" : s.band >= 460 ? "Close skims" : s.band >= 420 ? "Closer skims" : "The closest skims";
  return `${skim}${s.pairs ? ", worlds in pairs" : ""}${s.flares ? ", solar flares" : ""}${s.fade < 500 ? ", you fade slowly" : ""}`;
}
