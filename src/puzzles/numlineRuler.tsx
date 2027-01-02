/**
 * Ballpark's tall ruler (the Number redesign, 14 Dec 2026; the gallery's round 2, signed off). Dealt only on
 * `ballparkRev 1` (numberRedesign.ts), whose wider bands it shows; every older round keeps the horizontal tape.
 *
 * The line stands up as a glass ruler whose height grows with the level (93–100 % of the play space); the ends sit
 * above and below it. Drag anywhere on the board to move the gold line (its handle on the right), then Place. While you
 * place, a placed number shows only where you put it. When a line's fifth number is placed (and at the finish), the
 * marks drop onto their true spots and the right side carries each gap bar and how far off it was. The encoding is
 * unchanged (a share of the line, 0–10,000, bottom to top), so the server grades exactly as it would a tape round.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";

import { NO_SCROLL_STYLE, useNoTouchScroll } from "@/components/puzzles/noScroll";
import { PolishStyle, soundCue } from "@/components/puzzles/numberPolish";
import { NoInstructions, PlayActions, PlayButton } from "@/components/frame/Placement";
import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { Button } from "@/design/components/Button";
import { gameFx } from "@/lib/fx/kit";
import { visualFx } from "@/lib/fx";
import { directionOf, useGameKeys } from "@/lib/desktop";
import { useBeforePaint } from "@/components/puzzles/useBeforePaint";
import { useStageState } from "@/lib/duel/stageState";
import { useReducedMotion } from "@/lib/motion";
import { puzzleLevel } from "@/lib/levels/levels";
import {
  BALLPARK_LINE_MS,
  ballparkError,
  encodeNumline,
  numlineHiddenEnd,
  numlineShare,
  NUMLINE_ITEMS,
  NUMLINE_SCALE,
  NUMLINE_STAGES,
  NUMLINE_TOTAL,
  numlineTicks,
} from "@/lib/duel/numline";
import { numlineTenthsCrossed } from "@/lib/duel/numlineFx";
import { ballparkLinesDealt } from "@/lib/duel/ballparkLines";
import { ballparkNamesDealt, nameAt, nameSpot, nameText, nameValueText } from "@/lib/duel/ballparkNames";
import { ballparkBands, ballparkItemValue } from "@/lib/duel/numberRedesign";
import { BALLPARK_STD_BULLSEYE, BALLPARK_STD_FULL, BALLPARK_STD_ZERO } from "@/lib/duel/standard/number";
import type { NumlinePuzzleData, NumlineStageData } from "@/lib/duel/types";
import { BallparkDots, ballparkLayout, BallparkRuler, BallparkTitle } from "@/components/puzzles/number/ballparkLook";
import { inIntroDemo, span, useFinishClock, watchSize } from "@/components/puzzles/number/looks";
import type { PuzzleStageProps } from "./types";
import "@/polish-number/redesign.css";

const ROOT_STYLE: CSSProperties = {
  userSelect: "none",
  WebkitUserSelect: "none",
  WebkitTouchCallout: "none",
  WebkitTapHighlightColor: "transparent",
};

/** The ruler's height as a share of the board's room, by level (the gallery: 93 % on Easy to the whole on Expert). */
export const RULER_FRAC = { easy: 0.93, normal: 0.97, hard: 0.99, expert: 1 } as const;
/** How long a finished line stays to show its marks dropping onto their true spots, before the next comes in. */
export const RULER_DROP_HOLD_MS = BALLPARK_LINE_MS;
/** The drop itself. */
const DROP_MS = 650;
/** Room above and below the ruler for its end labels. */
const END_ROOM = 35;


/** A gap's band on the round's stamp: bullseye, full credit, part credit or nothing. */
export type GapBand = "bull" | "full" | "part" | "none";
export function gapBand(error: number, bands: { full: number; zero: number; bullseye: number }): GapBand {
  if (error <= bands.bullseye) return "bull";
  if (error <= bands.full) return "full";
  if (error < bands.zero) return "part";
  return "none";
}
export function gapText(error: number, band: GapBand): string {
  if (band === "bull") return "bullseye";
  const p = error * 100;
  return `${p.toFixed(1)} % off`;
}
/** The true share of an item on its line, from the item's own text (null when it can't be read). */
export function rulerTruth(stage: Pick<NumlineStageData, "lo" | "hi">, text: string): number | null {
  const v = ballparkItemValue(text);
  if (v === null) return null;
  const s = numlineShare(stage, v);
  return Number.isFinite(s) ? Math.max(0, Math.min(1, s)) : null;
}

/** Push label centres apart so two never overlap, keeping them inside [lo, hi]. */
export function spreadLabels(ys: readonly number[], lo: number, hi: number, gap: number): number[] {
  const o = ys.map((y, i) => ({ i, y: Math.max(lo, Math.min(hi, y)) })).sort((a, b) => a.y - b.y);
  for (let k = 1; k < o.length; k++) o[k]!.y = Math.max(o[k]!.y, o[k - 1]!.y + gap);
  const over = o.length ? o[o.length - 1]!.y - hi : 0;
  if (over > 0) {
    o[o.length - 1]!.y -= over;
    for (let k = o.length - 2; k >= 0; k--) o[k]!.y = Math.min(o[k]!.y, o[k + 1]!.y - gap);
  }
  const out: number[] = [];
  for (const x of o) out[x.i] = x.y;
  return out;
}

const fmt = (n: number) => {
  const r = Math.round(n * 1000) / 1000;
  const s = Math.abs(r) >= 1000 ? Math.abs(r).toLocaleString("en-GB") : String(Math.abs(r));
  return r < 0 ? `−${s}` : s;
};

const RULER_CSS = `
.game-column [data-polish="numline"][data-stage-column] > [data-game-arena] { flex: 1 1 auto; max-height: none; }
.bpr { position: relative; display: flex; width: 100%; align-items: center; justify-content: center; touch-action: none; }
.bpr-ruler { position: relative; width: 100%; flex: none; }
.bpr-svg { position: absolute; left: 0; top: 0; overflow: visible; }
.bpr-tag { position: absolute; transform: translateY(-50%); white-space: nowrap; font-family: var(--jz-font); font-weight: 800; color: var(--jz-text); line-height: 1.1; pointer-events: none; }
.bpr-tag[data-side="left"] { text-align: right; }
.bpr-off { position: absolute; transform: translateY(-50%); white-space: nowrap; font-family: var(--jz-font); font-size: 14px; font-weight: 800; pointer-events: none; animation: bpr-off-in 260ms ease-out both; }
.bpr-end { position: absolute; transform: translate(-50%, -50%); font-family: var(--jz-font); font-size: 20px; font-weight: 800; color: var(--jz-text); pointer-events: none; }
.bpr-hint { position: absolute; left: 0; right: 0; text-align: center; font-family: var(--jz-font); font-size: 14px; font-weight: 600; color: var(--jz-text-2); pointer-events: none; }
.bpr-mark[data-band="none"] { animation: bpr-shake 360ms ease-in-out both; transform-box: fill-box; transform-origin: 50% 50%; }
@keyframes bpr-off-in { from { opacity: 0; transform: translate(-6px, -50%); } to { opacity: 1; transform: translate(0, -50%); } }
@keyframes bpr-shake { 0%,100% { transform: none; } 20% { transform: translateX(-5px); } 45% { transform: translateX(5px); } 70% { transform: translateX(-3px); } }
@media (prefers-reduced-motion: reduce) { .bpr-off, .bpr-mark[data-band="none"] { animation: none; } }
.bpr-dock { display: flex; width: 100%; max-width: 420px; gap: 10px; align-items: stretch; }
.bpr-count { display: inline-flex; flex: none; align-items: center; justify-content: center; min-height: 48px; padding: 0 14px; border-radius: 12px;
  background: var(--jz-surface-2); font-family: var(--jz-font); font-size: 15px; font-weight: 700; color: var(--jz-text); font-variant-numeric: tabular-nums; }
`;

const BAND_COLOUR: Record<GapBand, string> = {
  bull: "var(--jz-gold)",
  full: "#3ddc84",
  part: "#ffb547",
  none: "var(--jz-red)",
};

/** The view one line is drawn in: placing (marks where you put them) or dropped (marks on their true spots). */
interface LineView {
  stage: number;
  dropped: boolean;
  /** When the drop started (Date.now), for the animation. */
  at: number;
}

export function RulerStage({ puzzle, locked, onSubmit, onDraftAnswer, stateKey = "numline" }: PuzzleStageProps) {
  const data = puzzle as NumlinePuzzleData;
  const level = puzzleLevel(puzzle);
  const bands = useMemo(
    () => ballparkBands(puzzle, { full: BALLPARK_STD_FULL, zero: BALLPARK_STD_ZERO, bullseye: BALLPARK_STD_BULLSEYE }),
    [puzzle],
  );
  const [placements, setPlacements] = useStageState<number[]>(stateKey, "numlinePlacements", () => []);
  const [marker, setMarker] = useStageState<number | null>(stateKey, "numlineMarker", () => null);
  const [dragging, setDragging] = useState(false);
  const [view, setView] = useStageState<LineView | null>(stateKey, "rulerView", () => null);
  const [finish, setFinish] = useState<"win" | "loss" | null>(null);
  const [now, setNow] = useState(0);
  const submitted = useRef(false);
  /** The finger on the ruler, kept through a hold so that its drag starts when the next number is up. */
  const finger = useRef<number | null>(null);
  const box = useRef<HTMLDivElement | null>(null);
  const ruler = useRef<HTMLDivElement | null>(null);
  /** The signed look (December 2026: ballparkLook.tsx); the intro's saved demo of an older stamp keeps the ruler it was recorded on. */
  const signed = !inIntroDemo(stateKey) || ballparkNamesDealt(data);
  const clock = useFinishClock("numline");
  const [size, setSize] = useState({ width: 360, height: 520 });
  const reduced = useReducedMotion();
  useNoTouchScroll(box);

  const encoded = encodeNumline(placements);
  useEffect(() => {
    onDraftAnswer?.(encoded);
  }, [encoded, onDraftAnswer]);
  useBeforePaint(() => {
    const node = box.current;
    if (!node) return;
    return watchSize(node, () => setSize((s) => (s.width === node.clientWidth && s.height === node.clientHeight ? s : { width: node.clientWidth, height: node.clientHeight })));
  }, []);

  // Persist the start across a remount. Changing motion must never restart or shorten a live hold.
  const hold = data.numberClockRev || !reduced ? RULER_DROP_HOLD_MS : 900;
  useEffect(() => {
    if (!view || !view.dropped || finish || placements.length >= NUMLINE_TOTAL) return;
    const timer = window.setTimeout(() => setView(null), Math.max(0, view.at + hold - Date.now()));
    return () => window.clearTimeout(timer);
  }, [view, finish, hold, placements.length, setView]);
  // The drop's frames.
  useEffect(() => {
    if (!view?.dropped || reduced) return;
    let raf = 0;
    const tick = () => {
      setNow(Date.now());
      if (Date.now() - view.at < DROP_MS + 50) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [view, reduced]);

  const index = Math.min(placements.length, NUMLINE_TOTAL - 1);
  const stageIndex = Math.floor(index / NUMLINE_ITEMS);
  const shownStage = view ? view.stage : placements.length >= NUMLINE_TOTAL ? NUMLINE_STAGES - 1 : stageIndex;
  const stage = data.stages[shownStage]!;
  const placedHere = placements.slice(shownStage * NUMLINE_ITEMS, shownStage * NUMLINE_ITEMS + NUMLINE_ITEMS);
  const dropped = Boolean(view?.dropped) || finish !== null;
  const dropT = !dropped ? 0 : reduced || !view ? 1 : Math.max(0, Math.min(1, (now - view.at) / DROP_MS));
  const ease = 1 - (1 - dropT) ** 3;
  const busy = locked || submitted.current || placements.length >= NUMLINE_TOTAL || view !== null || finish !== null;
  const item = stage.items[placedHere.length % NUMLINE_ITEMS] ?? "";
  // ballparkRev 3 (ballparkNames.ts): this step's mark to name, or null where a number is placed.
  const naming = placements.length < NUMLINE_TOTAL ? nameAt(stage, placedHere.length % NUMLINE_ITEMS) : null;

  const marks = placedHere.map((p, i) => {
    const name = nameAt(stage, i);
    if (name) {
      const right = p === name.at;
      // The mark stands where it was dealt; a right name's value stays with it, a wrong one's shows once the line is done.
      return { you: name.at / NUMLINE_SCALE, truth: name.at / NUMLINE_SCALE, error: null, band: right ? ("full" as const) : ("none" as const), text: "", named: { right, value: nameValueText(stage, name) } };
    }
    const you = p / NUMLINE_SCALE;
    const truth = rulerTruth(stage, stage.items[i] ?? "");
    const error = truth === null ? null : ballparkError(you, truth, data.numberClockRev);
    const band = error === null ? null : gapBand(error, bands);
    return { you, truth, error, band, text: stage.items[i] ?? "", named: undefined };
  });
  const within = marks.filter((m) => m.band === "bull" || m.band === "full").length;

  // Geometry. A touch is a share of the line between its two ends, whichever ruler is drawn.
  const W = size.width;
  const look = signed ? ballparkLayout(size.width, size.height) : null;
  const rh = look ? look.zero - look.one : Math.max(160, Math.round((size.height - 2 * END_ROOM) * RULER_FRAC[level]));
  const H = look ? size.height : rh + 2 * END_ROOM;
  const top = look ? look.one : END_ROOM;
  const bot = top + rh;
  const tw = Math.round(Math.max(88, Math.min(124, W * 0.325)));
  const rx = Math.round((W - tw) / 2);
  const gx = rx + tw + 16;
  const yOf = (share: number) => bot - share * rh;
  const shareAt = (clientY: number) => {
    const rect = ruler.current?.getBoundingClientRect();
    const scale = rect && rect.height > 0 ? H / rect.height : 1;
    const y = rect ? (clientY - rect.top) * scale : clientY;
    return Math.max(0, Math.min(1, (bot - y) / rh));
  };

  const move = (share: number) => {
    if (marker !== null && numlineTenthsCrossed(marker / NUMLINE_SCALE, share) > 0) soundCue("numline.dragTick");
    setMarker(Math.round(share * NUMLINE_SCALE));
  };
  const down = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture?.(event.pointerId);
    finger.current = event.pointerId;
    if (busy || naming) return;
    event.preventDefault();
    const s = shareAt(event.clientY);
    if (marker === null) gameFx("tap", box.current?.querySelector("[data-ruler-handle]") ?? null, { silent: true });
    move(s);
    setDragging(true);
  };
  const drag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (busy || naming || finger.current !== event.pointerId) return;
    if (!dragging) setDragging(true);
    move(shareAt(event.clientY));
  };
  const up = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (finger.current !== event.pointerId) return;
    finger.current = null;
    setDragging(false);
  };

  const dropLine = (s: number) => {
    setView({ stage: s, dropped: true, at: Date.now() });
    soundCue("numline.marksDrop");
    // After the drop lands: a bullseye's chime, a wide miss's thud and shake (drawn by CSS on data-band="none").
    window.setTimeout(() => {
      const rows = placementsRef.current.slice(s * NUMLINE_ITEMS, s * NUMLINE_ITEMS + NUMLINE_ITEMS);
      const st = data.stages[s]!;
      const got = rows.map((p, i) => {
        if (nameAt(st, i)) return null;
        const t = rulerTruth(st, st.items[i] ?? "");
        return t === null ? null : gapBand(ballparkError(p / NUMLINE_SCALE, t, data.numberClockRev), bands);
      });
      if (got.includes("none")) soundCue("numline.wideMiss");
      else if (got.includes("bull")) soundCue("numline.bullseye");
    }, reduced ? 0 : DROP_MS);
  };
  const placementsRef = useRef(placements);
  placementsRef.current = placements;

  const place = () => {
    if (marker !== null && !naming) mark(marker);
  };
  /** Name the marked spot: sent as the picked value's own spot on the line. */
  const pickName = (value: number) => {
    if (!naming || busy) return;
    const spot = nameSpot(stage, value);
    soundCue(spot === naming.at ? "numline.bullseye" : "numline.wideMiss");
    mark(spot);
  };
  const mark = (spot: number) => {
    if (busy || submitted.current) return;
    setDragging(false);
    finger.current = null;
    const next = [...placements, spot];
    setPlacements(next);
    setMarker(null);
    const at = (next.length - 1) % NUMLINE_ITEMS;
    requestAnimationFrame(() =>
      gameFx("drop", box.current?.querySelector(`[data-numline-placed="${at}"]`) ?? null, { silent: true }),
    );
    if (!naming) soundCue("numline.place");
    visualFx("onPlace");
    if (next.length % NUMLINE_ITEMS === 0) dropLine(Math.floor((next.length - 1) / NUMLINE_ITEMS));
    if (next.length >= NUMLINE_TOTAL) {
      submitted.current = true;
      onSubmit(encodeNumline(next));
    }
  };

  // Desktop: ↑ ↓ (W/S) move the gold line 1 % (0.1 % with Shift), from the middle; Enter places.
  useGameKeys((kind, key, event) => {
    if (naming) {
      const choice = /^[1-4]$/.test(key) ? naming.choices[Number(key) - 1] : undefined;
      if (choice !== undefined && kind === "down" && !busy && !event.repeat) pickName(choice);
      return choice !== undefined || key === "Enter";
    }
    const dir = directionOf(key);
    const vertical = dir === "up" ? 1 : dir === "down" ? -1 : 0;
    const used = vertical !== 0 || key === "Enter";
    if (!used || kind !== "down" || busy) return used;
    if (vertical !== 0) {
      const step = event.shiftKey ? NUMLINE_SCALE / 1000 : NUMLINE_SCALE / 100;
      setMarker(marker === null ? NUMLINE_SCALE / 2 : Math.max(0, Math.min(NUMLINE_SCALE, marker + vertical * step)));
    } else if (!event.repeat && marker !== null) place();
    return true;
  });

  useBoardFinish({
    win: ({ reduced: still }) => {
      setFinish("win");
      if (!view) setView({ stage: NUMLINE_STAGES - 1, dropped: true, at: Date.now() });
      soundCue("numline.solve");
      if (!signed) requestAnimationFrame(() => gameFx("win", box.current?.querySelector("[data-ruler]") ?? null, { silent: true }));
      return still ? 300 : 1700;
    },
    loss: ({ reduced: still }) => {
      setFinish("loss");
      setView({ stage: shownStage, dropped: true, at: Date.now() });
      soundCue("numline.marksDrop");
      return still ? 300 : DROP_MS + 900;
    },
    // The mockup's win and loss are the ruler itself (every mark on its true spot, labelled): no shared tally over it.
    replacesTally: true,
  });

  // Labels on the left (spread so they never overlap), the gap readouts on the right at the same heights.
  const markYs = marks.map((m) => {
    const yu = yOf(m.you);
    return m.truth === null ? yu : yu + (yOf(m.truth) - yu) * ease;
  });
  // ballparkRev 2 (ballparkLines.ts): the dashes are the level's own on every line, so a line across zero draws only its
  // ends here (no second dash or number at 0).
  const ticks = ballparkLinesDealt(puzzle) ? [0, 1] : numlineTicks(stage);
  const labelYs = spreadLabels(markYs, top + 6, bot - 6, 28);
  const leftRoom = rx - 14;
  const labelSize = (text: string) => Math.max(11, Math.min(16, Math.floor(leftRoom / Math.max(1, text.length * 0.62))));
  const hidden = numlineHiddenEnd(stage, placedHere.length);
  const minor = stage.marks ?? 0;
  const markerShare = marker === null ? null : marker / NUMLINE_SCALE;
  const endLabel = (share: number) => (share === hidden ? "?" : fmt(stage.lo + share * (stage.hi - stage.lo)));

  if (look) {
    const over = clock !== null || finish !== null;
    const known = marks.filter((m) => m.error !== null);
    // Between lines the title is that line's own average; at the end, every number placed (the reveal's "Average off").
    const all = over ? placements.map((q, i) => {
      const line = data.stages[Math.floor(i / NUMLINE_ITEMS)]!;
      if (nameAt(line, i % NUMLINE_ITEMS)) return null;
      const truth = rulerTruth(line, line.items[i % NUMLINE_ITEMS] ?? "");
      return truth === null ? null : ballparkError(q / NUMLINE_SCALE, truth, data.numberClockRev);
    }).filter((e): e is number => e !== null) : known.map((m) => m.error!);
    const average = all.length ? `${((all.reduce((a, b) => a + b, 0) / all.length) * 100).toFixed(1)}%` : null;
    const lost = clock !== null && clock.outcome.result !== "win";
    const pick = naming && !busy ? naming : null;
    const short = size.height < 700;
    const placeTop = look.place.top;
    return (
      <div data-play-area data-number-look="" data-ballpark-look="" data-stage-column="1" data-over={over ? (lost || finish === "loss" ? "loss" : "win") : undefined} className="flex min-h-0 w-full flex-1 flex-col" style={ROOT_STYLE}>
        <div ref={box} data-game-arena="board" data-finish={finish ?? undefined} style={{ "--arena-max": "none" } as CSSProperties}>
          <div className="nbp-room" />
          <div ref={ruler} style={{ position: "absolute", inset: 0 }}>
            <div className="nbp-board" data-numline-board="" style={{ ...NO_SCROLL_STYLE, top: look.top - 12, height: placeTop - look.top + 8, zIndex: 3 }} onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up} />
            <BallparkRuler
              width={size.width}
              height={size.height}
              layout={look}
              ticks={ticks.filter((s) => s > 0 && s < 1).map((s) => ({ share: s, label: endLabel(s) }))}
              minor={minor}
              labels={stage.markLabels ? (s) => fmt(stage.lo + s * (stage.hi - stage.lo)) : null}
              ends={endLabel}
              pins={marks.map((m) => ({ you: m.you, truth: m.truth, error: m.error, close: m.band === "bull" || m.band === "full", named: m.named }))}
              opened={lost ? span(clock.p, 0.06, 0.4) : dropped ? ease : 0}
              marker={naming && (lost || !busy) ? naming.at / NUMLINE_SCALE : markerShare !== null && (lost || !busy) ? markerShare : null}
              held={naming !== null}
              clock={clock}
              spread={spreadLabels}
            />
          </div>
          <div className="nbp-head" data-short={short ? "" : undefined} data-numline-item="">
            {dropped || over ? (
              average ? <p className="nbp-average"><b>{average}</b><span>Average error</span></p> : null
            ) : <BallparkTitle key={placements.length} text={naming ? "Name this mark" : item} width={size.width} />}
            <BallparkDots placed={placedHere.length} total={NUMLINE_ITEMS} at={busy ? null : placedHere.length} />
          </div>
          {lost ? (
            <>
              <div className="nbp-foot" style={{ top: look.top + look.height + 5, opacity: span(clock.p, 0, 0.3) }} />
              <p className="nbp-placed" style={{ left: Math.max(16, look.left - 22), top: placeTop + 13 }}>{placements.length} {ballparkNamesDealt(data) ? "marked" : "placed"}</p>
            </>
          ) : null}
          <NoInstructions />
          <PlayActions>
            {pick ? pick.choices.map((value, i) => (
              <PlayButton key={`${placements.length}-${i}`} tone="amber" className="nbp-place nbp-name" data-numline-name={value} style={{ left: 11 + (i * (size.width - 22 + 8)) / pick.choices.length, top: look.place.top, width: (size.width - 22 - 8 * (pick.choices.length - 1)) / pick.choices.length, height: look.place.height }} onClick={() => pickName(value)}>{nameText(value)}</PlayButton>
            )) : <PlayButton tone="amber" className="nbp-place" style={look.place} disabled={busy || marker === null} onClick={place}>Place</PlayButton>}
          </PlayActions>
          <p className="sr-only" role="status" data-numline-count="">
            Line {shownStage + 1} of {NUMLINE_STAGES}, {placedHere.length} of {NUMLINE_ITEMS} {ballparkNamesDealt(data) ? "marked" : "placed"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div data-play-area data-polish="numline" data-redesign="" data-stage-column="1" className="relative flex min-h-0 w-full flex-1 flex-col items-center gap-2" style={ROOT_STYLE}>
      <PolishStyle id="numline-ruler" css={RULER_CSS} />
      <div className="nr-score" data-numline-item data-outcome={finish ?? undefined} role="status">
        {finish && <b>{finish === "win" ? "Line complete" : "Time ran out"} · </b>}
        {dropped ? <span>{within}/{placedHere.length || NUMLINE_ITEMS} within {Math.round(bands.full * 100)}%</span> : <strong style={{ fontSize: item.length > 7 ? Math.min(44, Math.floor(W / (0.72 * item.length))) : undefined }}>{item}</strong>}
      </div>
      <div
        ref={box}
        data-game-arena="board"
        className="bpr min-h-0 flex-1"
        style={NO_SCROLL_STYLE}
        data-finish={finish ?? undefined}
        onPointerDown={down}
        onPointerMove={drag}
        onPointerUp={up}
        onPointerCancel={up}
      >
        <div ref={ruler} className="bpr-ruler" style={{ height: H }}>
        <svg className="bpr-svg" width={W} height={H} viewBox={`0 0 ${W} ${H}`} data-ruler>
          <defs>
            <linearGradient id="bpr-glass" x1="0" x2="1">
              <stop offset="0" stopColor="#d9e1f2" />
              <stop offset="0.45" stopColor="#ffffff" />
              <stop offset="1" stopColor="#c2cbe0" />
            </linearGradient>
          </defs>
          <rect x={rx + 2} y={top - 5} width={tw} height={rh + 16} rx={16} fill="#000" opacity={0.35} />
          <rect x={rx} y={top - 8} width={tw} height={rh + 16} rx={16} fill="url(#bpr-glass)" />
          <rect x={rx + 5} y={top - 3} width={tw - 10} height={rh + 6} rx={11} fill="none" stroke="#9aa7c4" strokeWidth={1} />
          {minor > 0
            ? Array.from({ length: minor - 1 }, (_, i) => (i + 1) / minor).map((s) => (
                <line key={`m${s}`} data-numline-minor x1={rx + 8} x2={rx + (s === 0.5 ? 30 : 20)} y1={yOf(s)} y2={yOf(s)} stroke="#5b6886" strokeWidth={s === 0.5 ? 2 : 1.3} />
              ))
            : null}
          {ticks.map((s) => (
            <line key={`t${s}`} x1={rx + 8} x2={rx + 34} y1={yOf(s)} y2={yOf(s)} stroke="#1c2a52" strokeWidth={2.5} />
          ))}
          {marks.map((m, i) => {
            const y = markYs[i]!;
            const c = m.band ? BAND_COLOUR[m.band] : "var(--jz-text-2)";
            return (
              <g key={i} className="bpr-mark" data-numline-placed={i} data-band={dropped && ease >= 1 ? m.band ?? undefined : undefined}>
                <line x1={rx + 3} x2={rx + tw - 3} y1={y} y2={y} stroke="#1c2a52" strokeWidth={3} />
                <path d={`M${rx - 4} ${labelYs[i]} L${rx + 3} ${y}`} stroke="#c3cde4" strokeWidth={1.5} fill="none" />
                {dropped && m.truth !== null ? (
                  <>
                    <path d={`M${rx + tw / 2} ${y - 7} l7 7 l-7 7 l-7 -7 z`} fill={c} stroke="#04060c" strokeWidth={1.5} />
                    {ease >= 1 ? (
                      <g data-ruler-gap={i}>
                        <line x1={rx + tw - 3} x2={gx - 4} y1={yOf(m.you)} y2={yOf(m.you)} stroke={c} strokeWidth={1.5} strokeDasharray="3 3" opacity={0.9} />
                        <rect x={gx - 4} y={Math.min(yOf(m.you), yOf(m.truth)) - 1} width={8} height={Math.max(3, Math.abs(yOf(m.you) - yOf(m.truth))) + 2} rx={4} fill={c} />
                      </g>
                    ) : null}
                  </>
                ) : null}
              </g>
            );
          })}
          {markerShare !== null && !busy ? (
            <g data-numline-marker data-ruler-handle>
              <line x1={rx - 8} x2={gx + 34} y1={yOf(markerShare)} y2={yOf(markerShare)} stroke="var(--jz-gold)" strokeWidth={3.5} />
              <circle cx={Math.min(W - 28, gx + 58)} cy={yOf(markerShare)} r={26} fill="#1c2a52" stroke="var(--jz-gold)" strokeWidth={3} />
              <path
                d={`M${Math.min(W - 28, gx + 58)} ${yOf(markerShare) - 15} l-7 7 h14 z M${Math.min(W - 28, gx + 58)} ${yOf(markerShare) + 15} l-7 -7 h14 z`}
                fill="var(--jz-gold)"
              />
            </g>
          ) : null}
          {/* Paint graduations last so a placement at exactly a tick cannot strike out its numeral. */}
          {minor > 0 && stage.markLabels
            ? Array.from({ length: minor - 1 }, (_, i) => (i + 1) / minor).map((s) => (
                <text key={`ml${s}`} data-numline-mark-label x={rx + tw - 12} y={yOf(s) + 5} textAnchor="end" fontSize={14} fontWeight={700} paintOrder="stroke" stroke="#dce3f1" strokeWidth={6} strokeLinejoin="round" fill="#34415f" fontFamily="var(--jz-font)">
                  {fmt(stage.lo + s * (stage.hi - stage.lo))}
                </text>
              ))
            : null}
        </svg>
        <span className="bpr-end" style={{ left: rx + tw / 2, top: top - 24 }}>{endLabel(1)}</span>
        <span className="bpr-end" style={{ left: rx + tw / 2, top: bot + 24 }}>{endLabel(0)}</span>
        {/* Zero stays at its true height inside the ruler, clear of clustered item labels. */}
        {ticks.filter((s) => s > 0 && s < 1).map((s) => (
          <span key={`tl${s}`} className="bpr-tag" style={{ right: W - rx - tw + 12, top: yOf(s), fontSize: 15, color: "#1c2a52", background: "#dce3f1", borderRadius: 3 }}>
            {endLabel(s)}
          </span>
        ))}
        {marks.map((m, i) => (
          <span key={`l${i}`} className="bpr-tag" data-side="left" style={{ right: W - rx + 8, top: labelYs[i], fontSize: labelSize(m.text) }}>
            {m.text}
          </span>
        ))}
        {dropped && ease >= 1
          ? marks.map((m, i) =>
              m.band && m.error !== null ? (
                <span key={`o${i}`} className="bpr-off" data-ruler-off={i} style={{ left: gx + 10, top: labelYs[i], color: BAND_COLOUR[m.band] }}>
                  {gapText(m.error, m.band)}
                </span>
              ) : null,
            )
          : null}
        </div>
      </div>
      <div data-game-controls="actions" className="bpr-dock pb-2">
        <span className="bpr-count" data-numline-count>
          Line {shownStage + 1}/{NUMLINE_STAGES} <i aria-hidden="true" /> Placed {placedHere.length}/{NUMLINE_ITEMS}
        </span>
        <Button variant="gold" size={48} small disabled={busy || marker === null} onClick={place} className="flex-1">
          Place
        </Button>
      </div>
    </div>
  );
}
