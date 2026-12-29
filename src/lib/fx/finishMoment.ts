/**
 * The shared puzzle finish (stage 12, 4 Dec 2026; Joe: bold colour, glow and motion, not muted; nothing under 10 px and
 * no "…"): the moment a round ends on every run, not only on a solve or a strong score.
 *
 * - **At the buzzer** (`kind: "timeout"`): the clock ran out on an unsolved board. FeedbackStage plays it the instant the
 *   stage locks, from the game's own figure for the draft it holds ("3 of 15 pairs", src/lib/finish/achieved.ts): a flash
 *   in the game's category colour, the count racing up inside a ring that sweeps to the share done, the unit under it.
 * - **Final tally** (`kind: "run"`): a run that ends itself (Flash, Bonk, Tenfall, Pull!, Nucleus or Forage at the
 *   buzzer) below the signature beat's threshold, so every run has a finish; at or above it the gold beat plays instead.
 *
 * It fires the game's own `<game>.finish` slot (stage 12's silent slots, src/lib/fx/manifest.ts) when that slot has no
 * file yet; a game whose `.finish` is already recorded plays it from its own stage. It is drawn over the game region
 * (below the timer), takes no taps (pointer-events none), lasts FINISH_MS, and practice holds the reveal until it ends
 * (finishMomentUntil → signatureHoldUntil); in a room the reveal follows the buzzer by 800 ms and the last of the fade
 * crosses into it. Reduced motion: no count, sweep or flash, the figure fading in and out. Display only.
 */
import { playBoardFinish } from "@/lib/frame/boardFinish";
import { boardFinishReplacesTally } from "@/lib/frame/puzzleFrame";
import { MOTIF_PARTS, type MotifKey } from "@/design/game-motifs/motifs.data";
import { achievedShare, achievedText, isCount, type Achieved } from "@/lib/finish/achieved";
import { puzzleInfo } from "@/lib/duel/catalogue";
import type { PuzzleType } from "@/lib/duel/types";
import { prefersReducedMotion } from "@/lib/motion";
import { demoHushed } from "@/lib/sound";
import { SOUND_MANIFEST } from "./manifest";
import { soundCue } from "./soundCues";
import { roundEndArmed } from "@/lib/roundEnd/run";

export type FinishKind = "timeout" | "run";

/** How long the finish is on screen (ms). */
export const FINISH_MS = 1150;
/** The count races up over this long (ms), from FINISH_COUNT_AT. */
export const FINISH_COUNT_MS = 560;
export const FINISH_COUNT_AT = 140;

/** The label over the figure. */
export const FINISH_LABELS: Record<FinishKind, string> = { timeout: "At the buzzer", run: "Final tally" };

/** The cue this game's finish fires: its own silent slot, or nothing when the game already plays a recorded one. */
export function finishCueFor(type: string): string | null {
  const slot = (SOUND_MANIFEST as Record<string, { url: string | null } | undefined>)[`${type}.finish`];
  return slot && slot.url === null ? `${type}.finish` : null;
}

/** The colour a game's finish is drawn in: its category's (game screens are dark in either theme). */
export function finishColour(type: string): string {
  const category = puzzleInfo(type as PuzzleType).category;
  return `var(--category-${category})`;
}

let shown: { type: string; at: number; until: number } | null = null;
/** The round whose buzzer finish has played (playTimeoutFinish's round key). */
let timeoutRound: string | null = null;
/** Two paths can reach a round's finish (the buzzer in FeedbackStage, the verdict for a run that ends itself): one plays. */
export const FINISH_DEDUPE_MS = 6000;

/** Until when this game's finish is on screen (Date.now() clock), or null: practice holds its reveal until then. */
export function finishMomentUntil(type: string, now = Date.now()): number | null {
  return shown && shown.type === type && shown.until > now ? shown.until : null;
}

/** True when this game's round already had its finish (one a round, whichever path got there first). */
export function finishRecentlyPlayed(type: string, now = Date.now()): boolean {
  return shown !== null && shown.type === type && now - shown.at < FINISH_DEDUPE_MS;
}

/**
 * A game whose stage plays its own family finish (stage 12, F1–F3) claims the round's finish moment for `ms`: the shared
 * overlay steps aside (one finish a round) and the reveal waits for the game's finish as it would for the shared one.
 * Display only. Returns false when this round's finish has already played.
 */
export function claimFinishMoment(type: string, ms: number): boolean {
  if (finishRecentlyPlayed(type)) return false;
  const at = Date.now();
  shown = { type, at, until: at + Math.max(0, ms) };
  const cue = finishCueFor(type);
  // Display and sound only: a cue that can't be dispatched (a test DOM whose window takes another realm's events) must
  // never break the stage that claimed the finish.
  try {
    if (cue) soundCue(cue);
  } catch {
    /* the finish still shows */
  }
  return true;
}

/** Checks only: forget the last finish, as if the page had just loaded. */
/**
 * Joe's rule (5 Dec 2026): a family finish (F1–F3) on a solve waits until the game's own moment and the signature beat
 * are over, and the reveal holds until it ends. The stage notes here, at the solve, until when its finish runs; the
 * beat's hold (signatureHoldUntil) stretches to it, never past FAMILY_HOLD_MAX_MS from the submit.
 */
export const FAMILY_HOLD_MAX_MS = 2800;
let familyHold: { type: string; until: number } | null = null;

export function holdForFamilyFinish(type: string, until: number): void {
  familyHold = { type, until };
}

export function familyHoldUntil(type: string, now = Date.now()): number | null {
  return familyHold && familyHold.type === type && familyHold.until > now ? familyHold.until : null;
}

/**
 * Stage 12 F2: a puzzle whose own finish waits for the server's verdict (Bomb Defusal's visible defuse) hears it here:
 * useSignatureVerdict announces each round's verdict once as it lands, while the board is still up. Display only.
 */
export const FINISH_VERDICT_EVENT = "duelz-finish-verdict";

export interface FinishVerdictDetail {
  type: string;
  isCorrect: boolean;
}

export function announceFinishVerdict(detail: FinishVerdictDetail): void {
  if (typeof window === "undefined") return;
  try {
    const Ev = (window as unknown as { CustomEvent?: typeof CustomEvent }).CustomEvent ?? CustomEvent;
    window.dispatchEvent(new Ev<FinishVerdictDetail>(FINISH_VERDICT_EVENT, { detail }));
  } catch {
    /* display only: a stage simply shows no verdict-led finish */
  }
}

export function resetFinishMoment(): void {
  familyHold = null;
  shown = null;
  timeoutRound = null;
}

function liveGameOnScreen(): boolean {
  return typeof document !== "undefined" && document.querySelector("[data-game-stage]") !== null;
}

function regionRect(): { left: number; top: number; width: number; height: number } {
  const region = document.querySelector<HTMLElement>("[data-game-region]");
  const box = region?.getBoundingClientRect();
  if (box && box.width > 0 && box.height > 0) return { left: box.left, top: box.top, width: box.width, height: box.height };
  return { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
}

/**
 * The easing on each step between keyframes, never on the whole run: an easing given in the timing bends the run's
 * clock, so a hold "from 26 % to 80 %" would start fading a third of the way through (the first cut looked washed out).
 */
/** The words under the ring: the unit as the count reads it, with the game's verb after it ("steps defused"). */
function ringUnit(a: Extract<Achieved, { done: number }>): string {
  const unit = a.of === 1 ? (a.one ?? a.unit.replace(/s$/, "")) : a.unit;
  return a.verb ? `${unit} ${a.verb.toLowerCase()}` : unit;
}

export function eachEased(frames: Keyframe[], easing = "ease-out"): Keyframe[] {
  return frames.map((f) => ({ easing, ...f }));
}

const SVG = "http://www.w3.org/2000/svg";

function motifSvg(type: string, size: number, colour: string): SVGSVGElement | null {
  const parts = (MOTIF_PARTS as Record<string, readonly (readonly [string, boolean])[] | undefined>)[type as MotifKey];
  if (!parts) return null;
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("aria-hidden", "true");
  for (const [d, evenOdd] of parts) {
    const path = document.createElementNS(SVG, "path");
    path.setAttribute("d", d);
    path.setAttribute("fill", colour);
    if (evenOdd) path.setAttribute("fill-rule", "evenodd");
    svg.appendChild(path);
  }
  return svg;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, style: Partial<CSSStyleDeclaration>, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  Object.assign(node.style, style);
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Shrinks a line's font until it fits its box on one line (never an ellipsis), down to `min` px. */
function fitLine(node: HTMLElement, max: number, min: number, width: number): void {
  let size = max;
  node.style.fontSize = `${size}px`;
  while (size > min && node.scrollWidth > width) {
    size -= 1;
    node.style.fontSize = `${size}px`;
  }
}

export interface FinishMomentOptions {
  type: string;
  achieved: Achieved | null;
  kind: FinishKind;
  /** Joe's rule (5 Dec 2026): wait this long first, so the game's own end moment plays in full (ownEndMs). */
  delayMs?: number;
}

/** Puzzle-category games whose run ends itself (the engine games and Flash): their end is a final tally, not the buzzer. */
export const RUN_ENDS_ITSELF: ReadonlySet<string> = new Set(["reaction", "whack", "tendrop", "clayshoot", "stroop", "numline", "snap", "blowfirst"]);

/**
 * Joe's rule (5 Dec 2026): a game's own moment always plays first and in full; the shared finish never overlaps it.
 * The games whose own moment plays at the end of every run, whatever its score, and how long it runs from the submit:
 * the run's end burst (Bonk, Tenfall, Pull!), Flash's Done, Eagle Eye's take-off, Tally's counters locking in. A
 * time-out ("At the buzzer") ends no run of theirs on its own, so it waits for nothing.
 */
export const OWN_END_MS: Readonly<Record<string, number>> = {
  whack: 900,
  tendrop: 900,
  clayshoot: 900,
  // Flash's last result ("148 ms" or "Missed") stays 1 s after the run's end, then DONE pops in (320 ms) and is read.
  reaction: 1900,
  symscan: 1100,
  countup: 1100,
};

export function ownEndMs(type: string, kind: FinishKind): number {
  return kind === "run" ? (OWN_END_MS[type] ?? 0) : 0;
}

/** Which shared finish a round has, and when it starts: never before the game's own end moment is over. */
export function finishPlan(type: string, msRemaining: number, submittedAt: number, now = Date.now()): { kind: FinishKind; startAt: number } {
  // A stage that sends its own draft as the clock runs out arrives a beat early: still the buzzer.
  const kind: FinishKind = msRemaining < 1000 && !RUN_ENDS_ITSELF.has(type) ? "timeout" : "run";
  return { kind, startAt: Math.max(now, submittedAt + ownEndMs(type, kind)) };
}

/**
 * Plays the finish now, over the game region. Returns false when it isn't played: a demo, no live stage, or this game
 * had its finish moments ago (FINISH_DEDUPE_MS).
 */
export function playFinishMoment({ type, achieved, kind, delayMs = 0 }: FinishMomentOptions): boolean {
  if (typeof document === "undefined" || !document.body || demoHushed() || !liveGameOnScreen()) return false;
  if (finishRecentlyPlayed(type)) return false;
  if (delayMs > 0) {
    // Reserved now (one a round, and the reveal's hold covers the wait), drawn once the game's own moment is over.
    const at = Date.now();
    shown = { type, at, until: at + delayMs + FINISH_MS };
    setTimeout(() => {
      if (typeof document === "undefined" || !document.body || !liveGameOnScreen()) return;
      drawFinishMoment(type, achieved, kind);
    }, delayMs);
    return true;
  }
  drawFinishMoment(type, achieved, kind);
  return true;
}

function drawFinishMoment(type: string, achieved: Achieved | null, kind: FinishKind): void {
  const at = Date.now();
  shown = { type, at, until: at + FINISH_MS };
  const cue = finishCueFor(type);
  // Display and sound only: a cue that can't be dispatched never stops the finish being drawn.
  try {
    if (cue) soundCue(cue);
  } catch {
    /* the finish still shows */
  }

  const reduced = prefersReducedMotion();
  const colour = finishColour(type);
  const rect = regionRect();
  const layer = el("div", {
    position: "fixed",
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    pointerEvents: "none",
    zIndex: "46",
    overflow: "hidden",
    display: "grid",
    placeItems: "center",
    fontFamily: "var(--jz-font, Archivo), Archivo, sans-serif",
  });
  layer.dataset["finishMoment"] = kind;
  // Game screens are dark in either theme: the overlay takes their tokens (tokens.css, [data-skin-off]).
  layer.dataset["skinOff"] = "";
  layer.dataset["finishGame"] = type;
  layer.setAttribute("aria-hidden", "true");

  // The board dims under a deep vignette so the figure reads, then the category flash blooms from the centre.
  const scrim = el("div", {
    position: "absolute",
    inset: "0",
    background:
      "radial-gradient(circle at 50% 50%, var(--jz-scrim) 0%, color-mix(in srgb, var(--jz-scrim) 82%, transparent) 55%, color-mix(in srgb, var(--jz-scrim) 50%, transparent) 100%)",
    opacity: "0",
  });
  const flash = el("div", {
    position: "absolute",
    inset: "0",
    background: `radial-gradient(circle at 50% 50%, color-mix(in srgb, ${colour} 70%, transparent) 0%, color-mix(in srgb, ${colour} 22%, transparent) 40%, transparent 72%)`,
    opacity: "0",
  });
  layer.append(scrim, flash);

  const column = el("div", {
    position: "relative",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "10px",
    width: `${Math.min(rect.width - 32, 340)}px`,
    opacity: "0",
  });
  layer.appendChild(column);

  const head = el("div", { display: "flex", alignItems: "center", gap: "8px" });
  const motif = motifSvg(type, 24, colour);
  if (motif) {
    motif.style.filter = `drop-shadow(0 0 6px ${colour})`;
    head.appendChild(motif);
  }
  head.appendChild(
    el(
      "span",
      {
        color: colour,
        fontSize: "14px",
        fontWeight: "900",
        letterSpacing: "0.2em",
        textTransform: "uppercase",
        textShadow: `0 0 12px ${colour}`,
        whiteSpace: "nowrap",
      },
      FINISH_LABELS[kind],
    ),
  );
  column.appendChild(head);

  const ringSize = Math.round(Math.max(120, Math.min(168, Math.min(rect.width, rect.height) * 0.42)));
  let numberNode: HTMLElement | null = null;
  let arc: SVGCircleElement | null = null;
  let circumference = 0;
  const share = achieved ? achievedShare(achieved) : null;
  const done = achieved && isCount(achieved) ? achieved.done : 0;

  if (achieved && isCount(achieved)) {
    const ring = el("div", { position: "relative", width: `${ringSize}px`, height: `${ringSize}px`, display: "grid", placeItems: "center" });
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("width", String(ringSize));
    svg.setAttribute("height", String(ringSize));
    Object.assign(svg.style, { position: "absolute", inset: "0", transform: "rotate(-90deg)", overflow: "visible" });
    const r = 44;
    circumference = 2 * Math.PI * r;
    const track = document.createElementNS(SVG, "circle");
    for (const [k, v] of Object.entries({ cx: "50", cy: "50", r: String(r), fill: "none", stroke: "color-mix(in srgb, var(--jz-white) 16%, transparent)", "stroke-width": "7" }))
      track.setAttribute(k, v);
    arc = document.createElementNS(SVG, "circle");
    for (const [k, v] of Object.entries({ cx: "50", cy: "50", r: String(r), fill: "none", "stroke-width": "7", "stroke-linecap": "round" }))
      arc.setAttribute(k, v);
    arc.style.stroke = colour;
    arc.style.filter = `drop-shadow(0 0 5px ${colour})`;
    arc.setAttribute("stroke-dasharray", `${circumference}`);
    // An open count fills the ring; a share sweeps to it (a sliver shows for 0 so the ring still reads as a dial).
    const target = share === null ? 1 : share;
    arc.setAttribute("stroke-dashoffset", `${reduced ? circumference * (1 - target) : circumference}`);
    arc.dataset["share"] = String(target);
    svg.append(track, arc);
    ring.appendChild(svg);

    const inner = el("div", { display: "flex", flexDirection: "column", alignItems: "center", lineHeight: "1" });
    numberNode = el(
      "span",
      {
        color: "var(--jz-white)",
        fontSize: `${Math.round(ringSize * 0.36)}px`,
        fontWeight: "900",
        fontVariantNumeric: "tabular-nums",
        textShadow: `0 0 18px ${colour}, 0 2px 0 var(--jz-scrim)`,
      },
      reduced ? String(done) : "0",
    );
    numberNode.dataset["finishNumber"] = "";
    inner.appendChild(numberNode);
    if (achieved.of !== null)
      inner.appendChild(
        el("span", { color: "var(--jz-text)", fontSize: "15px", fontWeight: "800", marginTop: "6px", letterSpacing: "0.04em" }, `of ${achieved.of}`),
      );
    ring.appendChild(inner);
    column.appendChild(ring);
  }

  const line = el(
    "span",
    {
      color: "var(--jz-white)",
      fontWeight: "900",
      whiteSpace: "nowrap",
      textAlign: "center",
      textShadow: `0 0 14px color-mix(in srgb, ${colour} 80%, transparent), 0 2px 0 var(--jz-scrim)`,
      maxWidth: "100%",
    },
    // Under the ring the count is already drawn, so the line names what was counted ("pairs", "steps defused").
    achieved ? (isCount(achieved) ? (achieved.of !== null ? ringUnit(achieved) : achievedText(achieved)) : achieved.text) : FINISH_LABELS[kind],
  );
  line.dataset["finishLine"] = "";
  column.appendChild(line);

  document.body.appendChild(layer);
  // One line, fitted: 26 px down to 14 px (never an ellipsis), measured once it is in the page.
  fitLine(line, achieved && !isCount(achieved) ? 28 : 22, 14, Math.min(rect.width - 32, 340));

  const animate = (node: Element, frames: Keyframe[], duration = FINISH_MS, delay = 0) => {
    if (typeof (node as HTMLElement).animate === "function")
      (node as HTMLElement).animate(eachEased(frames, "cubic-bezier(.2,.8,.2,1)"), { duration, delay, easing: "linear", fill: "forwards" });
  };
  if (reduced) {
    animate(scrim, [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]);
    animate(column, [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]);
  } else {
    animate(scrim, [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]);
    animate(flash, [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 0.35, offset: 0.4 }, { opacity: 0.9, offset: 0.62 }, { opacity: 0 }]);
    animate(column, [
      { opacity: 0, transform: "scale(0.7)" },
      { opacity: 1, transform: "scale(1.08)", offset: 0.16 },
      { opacity: 1, transform: "scale(1)", offset: 0.26 },
      { opacity: 1, transform: "scale(1)", offset: 0.8 },
      { opacity: 0, transform: "scale(1.04)" },
    ]);
    if (arc) {
      const target = Number(arc.dataset["share"] ?? "1");
      animate(arc, [{ strokeDashoffset: `${circumference}` }, { strokeDashoffset: `${circumference * (1 - target)}` }], FINISH_COUNT_MS, FINISH_COUNT_AT);
    }
    if (numberNode && done > 0) {
      const node = numberNode;
      const start = performance.now() + FINISH_COUNT_AT;
      const step = (t: number) => {
        const k = Math.max(0, Math.min(1, (t - start) / FINISH_COUNT_MS));
        const eased = 1 - (1 - k) ** 3;
        node.textContent = String(Math.round(done * eased));
        if (k < 1 && node.isConnected) requestAnimationFrame(step);
        else if (k >= 1) animate(node, [{ transform: "scale(1.22)" }, { transform: "scale(1)" }], 260);
      };
      requestAnimationFrame(step);
    }
  }
  setTimeout(() => layer.remove(), FINISH_MS + 60);
}

/* --------------------------------------------------------------- the figure on screen */

let figure: { type: string; get: () => Achieved | null; of: (answer: string) => Achieved | null } | null = null;

/**
 * FeedbackStage notes, on every draft and submit, how to work out the game's figure for the answer as it stands (the
 * game's `achieved`, lazily: only a finish asks for it). Display only.
 */
export function noteFinishFigure(type: string, get: () => Achieved | null, of: (answer: string) => Achieved | null): void {
  figure = { type, get, of };
}

/** The figure for the latest answer this game's stage noted, or null. */
export function latestFinishFigure(type: string): Achieved | null {
  if (!figure || figure.type !== type) return null;
  try {
    return figure.get();
  } catch {
    return null;
  }
}

/** Checks only: forget the noted figure. */
export function resetFinishFigure(): void {
  figure = null;
}

/**
 * The buzzer on an unsolved puzzle: practice's, a room's and an async round's time-out call this as they send the
 * round's draft (never an arcade game, whose run has its own end). Plays "At the buzzer" with the draft's figure.
 */
export function playTimeoutFinish(type: string, answer?: string, roundKey?: string, options: { sequence?: boolean } = {}): boolean {
  if (puzzleInfo(type as PuzzleType).category === "arcade" || roundEndArmed(type)) return false;
  // Once a round: a send that is retried (or a clock effect that runs on) never plays it twice.
  if (roundKey !== undefined) {
    if (timeoutRound === roundKey) return false;
    timeoutRound = roundKey;
  }
  // The answer actually sent at the buzzer when the caller has it (a stage may flush its last draft as it locks).
  let achieved: Achieved | null = null;
  if (answer !== undefined && figure && figure.type === type) {
    try {
      achieved = figure.of(answer);
    } catch {
      achieved = null;
    }
  }
  // The puzzle frame (14 Dec 2026): the loss plays on the board first (a stage's own, or the frame's red edge), then
  // the tally. A stage whose own loss replaces the tally claims the round's finish for its length. Practice and the
  // Daily wait for it (the reveal holds through both); a room's reveal follows the buzzer by 800 ms, so there
  // (`sequence: false`) the tally plays at once over the board's loss.
  const lossMs = playBoardFinish("loss", type);
  if (lossMs > 0 && boardFinishReplacesTally(type)) return claimFinishMoment(type, lossMs);
  const delayMs = options.sequence === false ? 0 : lossMs;
  return playFinishMoment({ type, achieved: achieved ?? latestFinishFigure(type), kind: "timeout", delayMs });
}
