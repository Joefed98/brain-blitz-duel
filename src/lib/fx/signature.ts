/**
 * The shared signature beat (13 Oct 2026): one short moment on every completion,
 * the same in every game, so players learn it (a signature sound will sit on it
 * later; for now it dispatches the named cues below). A gold flash and an app-logo
 * burst, SIGNATURE_MS long, starting SIGNATURE_DELAY_MS after the solve moment so
 * a game's own completion effect (at most 1.2 s) leads into it.
 *
 * Fired from the common solve/finish points only, never from a game:
 * - every puzzle, when its verdict says solved (rooms and practice, useSignatureVerdict);
 * - non-arcade games with no finish state, at the end of the run with 120 or more (signatureMinScore: 120 of 150, scaled to the game's maximum);
 * - arcade finish games, when the run ends with the finish reached (arcadeFeedback);
 * - open arcade games, at the end of a run of 120 or more on the phone's own sim.
 * Two tiers: "solve", and "fast" (solved with at least half the time left, the
 * full speed part), which is a little bigger. A stored score at the game's maximum
 * (roundMax.ts, 150 today) on the reveal gets a short gold burst on the score (perfectBurst).
 *
 * Presentation only: it never changes recorded time or the submission, never
 * takes taps (pointer-events none) and never covers the timer (it is drawn
 * over the game region, below the timer bar). prefers-reduced-motion keeps only
 * a soft gold fade with a still logo.
 *
 * Letting it be seen (13 Oct 2026): whenever the beat fires (a solve, a
 * no-finish run of 120+, an arcade run that earns it) the shared frame holds the
 * board until the beat has finished (signatureHoldUntil, at most
 * SIGNATURE_HOLD_MAX_MS from the solve or run's end): rooms keep the locked
 * board at full brightness, practice waits before showing the reveal (a tap
 * skips the wait). Rounds with no beat, and reduced motion, are never held.
 */
import { BOARD_FINISH_REDUCED_MS, BOARD_WIN_MS } from "@/lib/frame/puzzleFrame";
import { APP_LOGO_URL } from "@/lib/brand";
// The band table comes through bandSpecsRef (speed fix F1, Dec 2026): importing bandParts here put every arcade sim
// on every screen that can fire the beat (the Games catalogue, rooms). The arcade stage loads it (fx/arcade.ts).
import { bandSpecsNow } from "@/lib/arcade/bandSpecsRef";
import { bandTotal } from "@/lib/arcade/scoreBands";
import { roundMaxFor, scaledToMax } from "@/lib/duel/roundMax";
import type { PuzzleType } from "@/lib/duel/types";
import { prefersReducedMotion } from "@/lib/motion";
import { demoHushed, playVoice } from "@/lib/sound";
import { ANNOUNCER_MIN_SCORE } from "./announcer";
import { eachEased, FAMILY_HOLD_MAX_MS, familyHoldUntil, FINISH_MS, finishCueFor, finishMomentUntil, finishPlan, finishRecentlyPlayed } from "./finishMoment";
import { perfectMomentName } from "@/lib/words/moments";
import { SOUND_MANIFEST } from "./manifest";
import { puzzleInfo } from "@/lib/duel/catalogue";
import { roundEndArmed } from "@/lib/roundEnd/run";
import { soundCue } from "./soundCues";

export type SignatureTier = "solve" | "fast";

/** Delay from the solve moment to the beat's start (ms). */
export const SIGNATURE_DELAY_MS = 1000;
/** How long the beat lasts (ms), both tiers. */
export const SIGNATURE_MS = 600;
/** A perfect run's beat, with its moment name (ms): still inside SIGNATURE_HOLD_MAX_MS from the solve. */
export const SIGNATURE_MOMENT_MS = 950;
/** The perfect-score burst on the reveal (ms). */
export const PERFECT_MS = 500;
/** A perfect puzzle's moment name over the reveal's score (ms). */
export const PERFECT_MOMENT_MS = 1600;
/** Games with no finish state need at least this on the run to earn the beat (on the 150 scale). */
export const SIGNATURE_MIN_SCORE = 120;

/** The no-finish threshold for a game: SIGNATURE_MIN_SCORE scaled to its maximum (120 at 150, 160 at 200). */
export function signatureMinScore(type: string): number {
  return scaledToMax(type, SIGNATURE_MIN_SCORE);
}
/** A verdict this late after the solve moment no longer gets a beat (the reveal has moved on). */
export const SIGNATURE_LATE_MS = 4000;
/** The longest the shared frame holds the board for the beat, from the solve or run's end (ms). */
export const SIGNATURE_HOLD_MAX_MS = 2000;
/** The longest the shared finish holds it, from the buzzer or the run's end (ms): FINISH_MS after a slow grade. */
export const FINISH_HOLD_MAX_MS = 3100;

export const SIGNATURE_CUES: Record<SignatureTier, string> = {
  solve: "shared.signature.solve",
  fast: "shared.signature.fast",
};
export const PERFECT_CUE = "shared.perfect";

/**
 * Non-arcade games with no finish state: the round runs to the buzzer (or the
 * stored verdict does not mean "solved"), so the beat needs 120+ instead.
 */
export const NO_FINISH_TYPES: ReadonlySet<PuzzleType> = new Set<PuzzleType>([
  "wordsmith",
  "wordhunt",
  "reaction",
  "stopwatch",
  "numline",
  "whack",
  "clayshoot",
  "wordfall",
]);

/** Engine ticks per second (the arcade sims' fixed 60 Hz). */
const TICKS_PER_SECOND = 60;

/** A stored or graded result: what the server said about this player's round. */
export interface SignatureVerdict {
  type: PuzzleType;
  /** Arcade-category games take their beat from the run itself, not the verdict. */
  arcade: boolean;
  correct: boolean;
  score: number;
  msRemaining: number;
  timeLimitMs: number;
}

/** The beat a verdict earns (null for none). Pure. */
export function signatureTierForVerdict(v: SignatureVerdict): SignatureTier | null {
  if (v.arcade) return null;
  if (NO_FINISH_TYPES.has(v.type)) return v.score >= signatureMinScore(v.type) ? "solve" : null;
  if (!v.correct) return null;
  return v.timeLimitMs > 0 && v.msRemaining * 2 >= v.timeLimitMs ? "fast" : "solve";
}

/**
 * The beat an arcade run earns when it ends (null for none). Finish games: the
 * band breakdown says finished ("fast" when that came with at least half the run
 * left); open games: the band total on the phone's sim is 120 or more. Pure.
 */
export function signatureTierForArcadeRun(
  type: string,
  state: object,
  runMs: number | null,
): SignatureTier | null {
  const spec = bandSpecsNow()?.[type];
  const s = state as { band?: number; acted?: number; tick?: number };
  if (!spec || !s.band) return null;
  try {
    const parts = spec.parts(state);
    if (spec.kind === "finish") {
      if (!parts.finished) return null;
      const elapsedMs = ((s.tick ?? 0) * 1000) / TICKS_PER_SECOND;
      return runMs !== null && runMs > 0 && elapsedMs * 2 <= runMs ? "fast" : "solve";
    }
    return bandTotal(parts, Boolean(s.acted)) >= signatureMinScore(type) ? "solve" : null;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------ active game */

interface ActiveGame {
  type: PuzzleType;
  arcade: boolean;
  /** The arcade run length (registry limit minus the arcade slack); null otherwise. */
  runMs: number | null;
}

let active: ActiveGame | null = null;
let lastSubmit: { type: PuzzleType; at: number } | null = null;

/** FeedbackStage (the wrapper round every Stage) registers the game on screen. */
export function setSignatureGame(game: ActiveGame): () => void {
  active = game;
  return () => {
    if (active === game) active = null;
  };
}

/**
 * The rooms and practice submit points note the moment a round's answer leaves
 * the phone (a solve, or the run's end at the buzzer): the solve moment a later
 * verdict's beat is timed from.
 */
export function noteSignatureSubmit(type: PuzzleType): void {
  lastSubmit = { type, at: Date.now() };
}

/** The noted submit moment for this game, if it was recent enough for a beat. */
export function recentSignatureSubmit(type: PuzzleType): number | null {
  if (!lastSubmit || lastSubmit.type !== type) return null;
  return Date.now() - lastSubmit.at <= SIGNATURE_LATE_MS ? lastSubmit.at : null;
}

/** The last arcade beat scheduled (its start), for signatureHoldUntil. */
let arcadeBeat: { type: PuzzleType; startsAt: number; scheduledAt: number } | null = null;

/**
 * Until when the shared frame should hold this player's board on screen so the
 * beat is seen (Date.now() clock), or null for no hold: the beat's end, capped at
 * SIGNATURE_HOLD_MAX_MS after the noted submit moment (the solve, or the run's
 * end). Every round whose beat fires holds: a solved puzzle, a no-finish game's
 * run of 120+, an arcade run that earned the beat (finish reached, or an open
 * run of 120+). Rounds with no beat (unsolved, below 120), a verdict with no
 * recent submit on this phone (a reload mid-round) and reduced motion get none.
 */
export function signatureHoldUntil(verdict: SignatureVerdict, now = Date.now()): number | null {
  const solvedAt = recentSignatureSubmit(verdict.type);
  if (solvedAt === null) return null;
  if (prefersReducedMotion()) return null;
  let startsAt: number | null = null;
  if (verdict.arcade) {
    const beat = arcadeBeat;
    if (beat && beat.type === verdict.type && now - beat.scheduledAt <= SIGNATURE_LATE_MS)
      startsAt = beat.startsAt;
  } else if (signatureTierForVerdict(verdict) !== null) {
    startsAt = Math.max(solvedAt + SIGNATURE_DELAY_MS, now);
  }
  if (startsAt === null) return null;
  const perfect = !verdict.arcade && verdict.score >= roundMaxFor(verdict.type);
  const beatUntil = Math.min(startsAt + (perfect ? SIGNATURE_MOMENT_MS : SIGNATURE_MS), solvedAt + SIGNATURE_HOLD_MAX_MS);
  // Joe's rule (5 Dec 2026): a family finish that follows the beat (noted at the solve) holds the board until it ends.
  const family = verdict.arcade ? null : familyHoldUntil(verdict.type, now);
  const until = family !== null ? Math.min(Math.max(beatUntil, family), solvedAt + FAMILY_HOLD_MAX_MS) : beatUntil;
  return until > now ? until : null;
}

/**
 * The puzzle frame's win on the board (lib/frame/boardFinish.ts, 14 Dec 2026): a finished puzzle's board lights as the
 * verdict lands. Where neither the beat nor the shared finish holds the board (reduced motion), it is held this long so
 * the win is seen before the reveal; otherwise their holds already cover it. Display only.
 */
export function boardWinHoldUntil(verdict: SignatureVerdict, now = Date.now()): number | null {
  if (verdict.arcade || !verdict.correct || recentSignatureSubmit(verdict.type) === null) return null;
  return now + (prefersReducedMotion() ? BOARD_FINISH_REDUCED_MS : BOARD_WIN_MS);
}

/**
 * Stage 12's shared finish: until when a puzzle round with no beat (a time-out, or a run below the beat's threshold) is
 * held for its finish ("At the buzzer", "Final tally"), or null. Practice and rooms ask it beside signatureHoldUntil.
 * Reduced motion holds too: the finish is the figure, not motion.
 */
export function finishHoldUntil(verdict: SignatureVerdict, now = Date.now()): number | null {
  if (verdict.arcade || signatureTierForVerdict(verdict) !== null) return null;
  const solvedAt = recentSignatureSubmit(verdict.type);
  if (solvedAt === null) return null;
  // Joe's rule (5 Dec 2026): the finish starts once the game's own end moment is over, and the hold covers the wait.
  const until = finishMomentUntil(verdict.type, now) ?? (finishRecentlyPlayed(verdict.type, now) ? null : finishPlan(verdict.type, verdict.msRemaining, solvedAt, now).startAt + FINISH_MS);
  return until !== null && until > now ? Math.min(until, solvedAt + FINISH_HOLD_MAX_MS) : null;
}

function liveGameOnScreen(): boolean {
  return typeof document !== "undefined" && document.querySelector("[data-game-stage]") !== null;
}

/** arcadeFeedback calls this once when a run ends. */
export function signatureArcadeRunOver(state: object): void {
  const game = active;
  if (!game || !game.arcade || demoHushed() || !liveGameOnScreen()) return;
  // A game with its own registered finish ends with that instead (lib/roundEnd/).
  if (roundEndArmed(game.type)) return;
  const tier = signatureTierForArcadeRun(game.type, state, game.runMs);
  if (!tier) return;
  const at = Date.now();
  arcadeBeat = { type: game.type, startsAt: at + SIGNATURE_DELAY_MS, scheduledAt: at };
  scheduleSignature(tier, at);
}

/* -------------------------------------------------------------- the beat */

const pending = new Set<ReturnType<typeof setTimeout>>();

/**
 * Schedules the beat SIGNATURE_DELAY_MS after `solvedAt` (Date.now() clock).
 * Fires at once if that moment has passed, and not at all when more than
 * SIGNATURE_LATE_MS late. Returns a cancel function.
 */
export function scheduleSignature(tier: SignatureTier, solvedAt: number, game?: SignatureGame): () => void {
  if (typeof window === "undefined") return () => undefined;
  const now = Date.now();
  if (now - solvedAt > SIGNATURE_LATE_MS) return () => undefined;
  const wait = Math.max(0, solvedAt + SIGNATURE_DELAY_MS - now);
  const timer = setTimeout(() => {
    pending.delete(timer);
    playSignature(tier, game);
  }, wait);
  pending.add(timer);
  return () => {
    clearTimeout(timer);
    pending.delete(timer);
  };
}

const GOLD = "#F5B82E";

/** The rectangle the beat is drawn over: the game region (below the timer), else the viewport. */
function beatRect(): { left: number; top: number; width: number; height: number } {
  const region = document.querySelector<HTMLElement>("[data-game-region]");
  const box = region?.getBoundingClientRect();
  if (box && box.width > 0 && box.height > 0)
    return { left: box.left, top: box.top, width: box.width, height: box.height };
  return { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
}

/**
 * The puzzle on screen as its beat plays (stage 12's shared finish): its own `<game>.finish` slot fires on every solve
 * (while it has no file; a game with a recorded one plays it from its stage), and a perfect run (the stored score at
 * the game's maximum) draws its perfect moment's name (src/lib/words/moments.ts) under the logo and fires its
 * `<game>.signature` slot. Arcade games pass none: their finishes are the arcade session's.
 */
export interface SignatureGame {
  type: string;
  perfect: boolean;
}

/**
 * Games whose own finish stamps the moment's name on the board (F2: Bomb Defusal, Double Take, Labyrinth): the beat
 * and the reveal draw no label for them, so the name shows once (Joe's polish note, 5 Dec 2026).
 */
export const STAMPS_OWN_MOMENT: ReadonlySet<string> = new Set(["bomb", "spotdiff", "maze"]);

/**
 * Games whose board is light, full-width cards: the beat keeps its gold flash, cues and moment name but draws no logo,
 * which over white cards reads as a grey box in the middle of the board (Joe, 18 Dec 2026: Common Ground's win).
 */
export const BEAT_WITHOUT_LOGO: ReadonlySet<string> = new Set(["commonground"]);

/** The moment name a beat draws: a puzzle's perfect run only, unless its own finish stamps it. */
export function signatureMomentName(game: SignatureGame | undefined): string | null {
  if (!game || !game.perfect) return null;
  if (STAMPS_OWN_MOMENT.has(game.type)) return null;
  if (puzzleInfo(game.type as PuzzleType).category === "arcade") return null;
  return perfectMomentName(game.type);
}

/** A game's own signature slot, when the manifest holds one. */
export function signatureCueFor(type: string): string | null {
  return Object.prototype.hasOwnProperty.call(SOUND_MANIFEST, `${type}.signature`) ? `${type}.signature` : null;
}

/** Draws the beat now: a gold flash and an app-logo burst (and a perfect run's moment name). */
export function playSignature(tier: SignatureTier, game?: SignatureGame): void {
  if (typeof document === "undefined" || !document.body) return;
  soundCue(SIGNATURE_CUES[tier]);
  const moment = signatureMomentName(game);
  if (game && puzzleInfo(game.type as PuzzleType).category !== "arcade") {
    const finish = finishCueFor(game.type);
    if (finish) soundCue(finish);
    const signature = moment ? signatureCueFor(game.type) : null;
    if (signature) soundCue(signature);
  }
  const reduced = prefersReducedMotion();
  const fast = tier === "fast";
  const rect = beatRect();
  const layer = document.createElement("div");
  layer.dataset["signatureBeat"] = tier;
  layer.setAttribute("aria-hidden", "true");
  Object.assign(layer.style, {
    position: "fixed",
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    pointerEvents: "none",
    zIndex: "45",
    overflow: "hidden",
    display: "grid",
    placeItems: "center",
  });
  const flash = document.createElement("div");
  Object.assign(flash.style, {
    position: "absolute",
    inset: "0",
    background: `radial-gradient(circle at 50% 50%, ${GOLD}${fast ? "8C" : "66"} 0%, ${GOLD}26 38%, transparent 72%)`,
    opacity: "0",
  });
  layer.appendChild(flash);
  const size = Math.round(Math.min(rect.width, rect.height) * (fast ? 0.34 : 0.26));
  const logo = document.createElement("img");
  logo.src = APP_LOGO_URL;
  logo.alt = "";
  logo.draggable = false;
  Object.assign(logo.style, {
    position: "relative",
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: "22%",
    boxShadow: `0 0 ${fast ? 48 : 32}px ${GOLD}`,
    opacity: "0",
  });
  if (!game || !BEAT_WITHOUT_LOGO.has(game.type)) layer.appendChild(logo);
  // A perfect run's moment name (stage 12): gold capitals under the logo, punched in with a glow, held a little longer.
  let name: HTMLElement | null = null;
  if (moment) {
    name = document.createElement("div");
    name.textContent = moment;
    name.dataset["signatureMoment"] = "";
    Object.assign(name.style, {
      position: "absolute",
      left: "16px",
      right: "16px",
      top: `calc(50% + ${Math.round(size / 2) + 18}px)`,
      textAlign: "center",
      whiteSpace: "nowrap",
      color: GOLD,
      fontFamily: "var(--jz-font, Archivo), Archivo, sans-serif",
      fontWeight: "900",
      letterSpacing: "0.06em",
      textTransform: "uppercase",
      textShadow: `0 0 18px ${GOLD}, 0 0 4px ${GOLD}`,
      opacity: "0",
    });
    layer.appendChild(name);
  }
  const rays: HTMLElement[] = [];
  if (!reduced) {
    const count = fast ? 12 : 8;
    for (let i = 0; i < count; i++) {
      const ray = document.createElement("span");
      Object.assign(ray.style, {
        position: "absolute",
        left: "50%",
        top: "50%",
        width: `${fast ? 10 : 8}px`,
        height: `${fast ? 10 : 8}px`,
        marginLeft: `${fast ? -5 : -4}px`,
        marginTop: `${fast ? -5 : -4}px`,
        borderRadius: "999px",
        background: GOLD,
        opacity: "0",
      });
      layer.appendChild(ray);
      rays.push(ray);
    }
  }
  document.body.appendChild(layer);
  if (name) {
    // One line, never an ellipsis: 34 px down to 18 px to fit the region.
    let px = 34;
    name.style.fontSize = `${px}px`;
    while (px > 18 && name.scrollWidth > name.clientWidth) name.style.fontSize = `${--px}px`;
    const frames: Keyframe[] = reduced
      ? [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]
      : [
          { opacity: 0, transform: "scale(0.55)" },
          { opacity: 1, transform: "scale(1.12)", offset: 0.22 },
          { opacity: 1, transform: "scale(1)", offset: 0.34 },
          { opacity: 1, transform: "scale(1)", offset: 0.82 },
          { opacity: 0, transform: "scale(1.06)" },
        ];
    if (typeof name.animate === "function") name.animate(eachEased(frames), { duration: SIGNATURE_MOMENT_MS, easing: "linear", fill: "forwards" });
  }
  const timing = { duration: SIGNATURE_MS, easing: "ease-out", fill: "forwards" as const };
  const animate = (el: HTMLElement, frames: Keyframe[]) => {
    if (typeof el.animate === "function") el.animate(frames, timing);
  };
  if (reduced) {
    animate(flash, [{ opacity: 0 }, { opacity: 0.6, offset: 0.3 }, { opacity: 0 }]);
    animate(logo, [{ opacity: 0 }, { opacity: 0.9, offset: 0.3 }, { opacity: 0 }]);
  } else {
    const peak = fast ? 1.45 : 1.2;
    animate(flash, [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 0 }]);
    animate(logo, [
      { opacity: 0, transform: "scale(0.55) rotate(-8deg)" },
      { opacity: 1, transform: `scale(${peak}) rotate(0deg)`, offset: 0.35 },
      { opacity: 0, transform: `scale(${peak + 0.25}) rotate(0deg)` },
    ]);
    const reach = size * (fast ? 1.5 : 1.2);
    rays.forEach((ray, i) => {
      const angle = (i / rays.length) * Math.PI * 2;
      animate(ray, [
        { opacity: 0, transform: "translate(0, 0) scale(1)" },
        {
          opacity: 1,
          transform: `translate(${Math.cos(angle) * reach * 0.4}px, ${Math.sin(angle) * reach * 0.4}px) scale(1)`,
          offset: 0.25,
        },
        {
          opacity: 0,
          transform: `translate(${Math.cos(angle) * reach}px, ${Math.sin(angle) * reach}px) scale(0.4)`,
        },
      ]);
    });
  }
  setTimeout(() => layer.remove(), (name ? SIGNATURE_MOMENT_MS : SIGNATURE_MS) + 50);
}

/**
 * The reveal's perfect-score moment: a short gold burst on the stored score
 * element (only ever called for a stored score at the game's maximum). Its "Perfect" voice line plays only for a
 * maximum under the announcer's 175 (a 150-point game): from 175 the announcer's own line is the round's one voice
 * line (src/lib/fx/announcer.ts, 18 Nov 2026).
 */
export function perfectBurst(target: HTMLElement, score?: number): void {
  if (typeof document === "undefined" || !document.body) return;
  soundCue(PERFECT_CUE);
  if (score === undefined || score < ANNOUNCER_MIN_SCORE) playVoice("voice.perfect");
  const box = target.getBoundingClientRect();
  const reduced = prefersReducedMotion();
  const layer = document.createElement("div");
  layer.dataset["perfectBurst"] = "";
  layer.setAttribute("aria-hidden", "true");
  Object.assign(layer.style, {
    position: "fixed",
    left: `${box.left + box.width / 2}px`,
    top: `${box.top + box.height / 2}px`,
    width: "0",
    height: "0",
    pointerEvents: "none",
    zIndex: "45",
  });
  const glow = document.createElement("span");
  const glowSize = Math.max(box.width, box.height) * 1.6;
  Object.assign(glow.style, {
    position: "absolute",
    left: `${-glowSize / 2}px`,
    top: `${-glowSize / 2}px`,
    width: `${glowSize}px`,
    height: `${glowSize}px`,
    borderRadius: "999px",
    background: `radial-gradient(circle, ${GOLD}80 0%, transparent 70%)`,
    opacity: "0",
  });
  layer.appendChild(glow);
  const sparks: HTMLElement[] = [];
  if (!reduced) {
    for (let i = 0; i < 10; i++) {
      const spark = document.createElement("span");
      Object.assign(spark.style, {
        position: "absolute",
        left: "-3px",
        top: "-3px",
        width: "6px",
        height: "6px",
        borderRadius: "999px",
        background: GOLD,
        opacity: "0",
      });
      layer.appendChild(spark);
      sparks.push(spark);
    }
  }
  document.body.appendChild(layer);
  const timing = { duration: PERFECT_MS, easing: "ease-out", fill: "forwards" as const };
  if (typeof glow.animate === "function") {
    glow.animate(
      reduced
        ? [{ opacity: 0 }, { opacity: 0.7, offset: 0.3 }, { opacity: 0 }]
        : [
            { opacity: 0, transform: "scale(0.6)" },
            { opacity: 1, transform: "scale(1)", offset: 0.3 },
            { opacity: 0, transform: "scale(1.3)" },
          ],
      timing,
    );
    const reach = Math.max(box.width / 2, 40) + 24;
    sparks.forEach((spark, i) => {
      const angle = (i / sparks.length) * Math.PI * 2;
      spark.animate(
        [
          { opacity: 1, transform: "translate(0, 0)" },
          {
            opacity: 0,
            transform: `translate(${Math.cos(angle) * reach}px, ${Math.sin(angle) * reach * 0.6}px)`,
          },
        ],
        timing,
      );
    });
  }
  setTimeout(() => layer.remove(), PERFECT_MS + 50);
}

/**
 * A perfect puzzle's moment name (stage 12, src/lib/words/moments.ts) over the reveal's score, with the perfect burst:
 * it rises and fades, drawn over the reveal (never in its layout). Arcade games draw none here.
 */
export function perfectMomentLabel(target: HTMLElement, type: string): void {
  if (typeof document === "undefined" || !document.body) return;
  const moment = signatureMomentName({ type, perfect: true });
  if (!moment) return;
  const box = target.getBoundingClientRect();
  const reduced = prefersReducedMotion();
  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  Object.assign(layer.style, {
    position: "fixed",
    left: `${box.left + box.width / 2}px`,
    top: `${box.top + box.height / 2}px`,
    width: "0",
    height: "0",
    pointerEvents: "none",
    zIndex: "45",
  });
  const label = document.createElement("span");
  label.textContent = moment;
  label.dataset["perfectMoment"] = "";
  Object.assign(label.style, {
    position: "absolute",
    left: "0",
    top: `${-Math.round(box.height / 2) - 30}px`,
    transform: "translateX(-50%)",
    whiteSpace: "nowrap",
    color: GOLD,
    fontFamily: "var(--jz-font, Archivo), Archivo, sans-serif",
    fontSize: "18px",
    fontWeight: "900",
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    textShadow: `0 0 12px ${GOLD}`,
    opacity: "0",
  });
  layer.appendChild(label);
  document.body.appendChild(layer);
  // A score in the reveal's strip stands at the left, right under the header: the name over it covered the round's title and
  // ran off the edge (2 Jan 2027). There it is a small tag under the strip, in the middle of the screen.
  const wide = label.getBoundingClientRect().width || 0;
  const middle = box.left + box.width / 2;
  if (wide > 0 && (middle - wide / 2 < 8 || middle + wide / 2 > window.innerWidth - 8 || box.top - 30 < 64)) {
    Object.assign(layer.style, { left: `${window.innerWidth / 2}px`, top: `${box.bottom + 12}px` });
    Object.assign(label.style, { top: "0", padding: "6px 16px", borderRadius: "var(--jz-radius-sm)", background: "var(--jz-surface)" });
  }
  if (typeof label.animate === "function")
    label.animate(
      eachEased(reduced
        ? [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]
        : [
            { opacity: 0, transform: "translate(-50%, 10px) scale(0.7)" },
            { opacity: 1, transform: "translate(-50%, 0) scale(1.1)", offset: 0.15 },
            { opacity: 1, transform: "translate(-50%, -4px) scale(1)", offset: 0.8 },
            { opacity: 0, transform: "translate(-50%, -12px) scale(1)" },
          ]),
      { duration: PERFECT_MOMENT_MS, easing: "linear", fill: "forwards" },
    );
  setTimeout(() => layer.remove(), PERFECT_MOMENT_MS + 50);
}
