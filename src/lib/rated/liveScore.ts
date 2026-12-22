/**
 * The live arcade score for the rated header (wave 3, session W3c): an arcade stage publishes its sim's own running
 * score here once a second while a rated room's header asks for it (display only; read, never written back to the sim).
 * Imports nothing, so the game code that publishes it reaches no rated, economy or pass module.
 */


let wanted = 0;
let live: number | null = null;
let risk: number | null = null;

/** A rated header is up: arcade stages should publish their running score. Returns the release. */
export function wantLiveScore(): () => void {
  wanted += 1;
  live = null;
  risk = null;
  return () => {
    wanted = Math.max(0, wanted - 1);
    if (!wanted) live = risk = null;
  };
}

export function liveScoreWanted(): boolean {
  return wanted > 0;
}

const whole = (v: number | null): number | null => (v !== null && Number.isFinite(v) ? Math.max(0, Math.round(v)) : null);

/** `atRisk`: the points a game with something to lose is holding on top of its score (Charge & Bank); null for the rest. */
export function publishLiveScore(score: number | null, atRisk: number | null = null): void {
  live = whole(score);
  risk = whole(atRisk);
}

export function readLiveScore(): number | null {
  return live;
}

export function readLiveRisk(): number | null {
  return risk;
}
