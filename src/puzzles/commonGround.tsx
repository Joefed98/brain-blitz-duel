/**
 * Common Ground (Attention, 11 Dec 2026): the stage, the reveal and the intro example, built to round 2 of the Attention
 * gallery Joe signed off on 14 Dec 2026 (docs/mockups/attention-galleries/common-ground.html on #719).
 *
 * Two big glazed cards, stacked and centred in the board slot, resting straight on the category gradient; the pictures
 * are die-cut stickers (a white cut edge with a soft shadow, the body lit from the top left, a gloss), told apart by
 * shape, colour a second cue. Tap the one picture both cards share (on either card): a new pair appears. Any other
 * picture is a wrong tap: a red ring and cross on it, the cards dim and lock for 0.8 s. The big figure counts pairs
 * against the level's full count, with "clean" or the wrong taps beside it.
 *
 * Win (the full count reached): the shared picture lights gold on both cards, a gold bolt jumps between them and the
 * cards glow. Loss (time up first): the pair on screen shows ringed in cyan, the rest of each card fades, a cyan bolt.
 *
 * The phone records every tap on the round clock and sends the whole log as the answer; it walks the same log as the
 * server (replayCommonGround) only to show which pair is up, the lock and the count. It never sends a count.
 */
import { lightBoardFinish } from "@/components/puzzles/attention/attentionFx";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { serverNow } from "@/lib/duel/clock";
import {
  COMMON_GROUND_INTRO_SEED,
  COMMON_GROUND_LOG_PREFIX,
  commonGroundLayout,
  commonSymbol,
  dealCommonGround,
  encodeCommonGroundTaps,
  replayCommonGround,
  type CommonGroundPuzzleData,
  type CommonGroundTap,
} from "@/lib/duel/commonGround";
import { commonGroundGlyph, commonGroundGlyphName, type GlyphColour } from "@/lib/duel/commonGroundSymbols";
import { COMMON_GROUND_HIT_MS, commonGroundPlay, commonGroundSlowest } from "@/lib/duel/attentionPlay/commonGround";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { soundCue } from "@/lib/fx/soundCues";
import { useBoardFinish, useFrameFigure } from "@/components/frame/PuzzleFrame";
import { useInFrame } from "@/components/puzzles/batchP/LiveSummary";
import { BOARD_FINISH_REDUCED_MS, BOARD_TRAY_PAD, FIGURE_GAP, FIGURE_SLOT_H } from "@/lib/frame/puzzleFrame";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import "./commonGround.css";

/** The win's and the loss's length on the board (s), as the gallery draws them. */
const WIN_SECONDS = 1.4;
const LOSS_SECONDS = 1.2;
/** The smallest tap circle round a picture (px), whatever its drawn size. */
const TAP_MIN_PX = 22;

type Finish = { kind: "win" | "loss"; t: number } | null;

/** Decodes a stored log for display (the stored score is the server's). */
function decodeForDisplay(raw: string | null): CommonGroundTap[] {
  const text = raw ?? "";
  if (!text.startsWith(COMMON_GROUND_LOG_PREFIX)) return [];
  return text
    .slice(COMMON_GROUND_LOG_PREFIX.length)
    .split(",")
    .filter(Boolean)
    .map((it) => {
      const [s = "0", t = "0"] = it.split("@");
      return { s: Number(s), t: Number(t) };
    })
    .filter((tap) => Number.isFinite(tap.s) && Number.isFinite(tap.t));
}

/* -------------------------------------------------------------------------- */
/*  The art                                                                    */
/* -------------------------------------------------------------------------- */

/** One shared set of gradients for every card on the page (ids are fixed: the defs are identical wherever drawn). */
function Defs() {
  return (
    <defs>
      <linearGradient id="cg-rim" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#F6DE9A" />
        <stop offset="0.5" stopColor="#B4873A" />
        <stop offset="1" stopColor="#6E4E1E" />
      </linearGradient>
      <radialGradient id="cg-face" cx="0.32" cy="0.3" r="0.75">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset="0.65" stopColor="#F4F2F8" />
        <stop offset="1" stopColor="#D9D5E2" />
      </radialGradient>
      <linearGradient id="cg-sheen" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.22" />
        <stop offset="0.33" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
      {/* The sticker's light: bright top left, shaded bottom right, laid over the picture's own colour. */}
      <linearGradient id="cg-lit" x1="0.05" y1="0" x2="0.95" y2="1">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.45" />
        <stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0" />
        <stop offset="1" stopColor="#000000" stopOpacity="0.4" />
      </linearGradient>
      <radialGradient id="cg-gold-glow">
        <stop offset="0" stopColor="#FFD678" stopOpacity="0.9" />
        <stop offset="1" stopColor="#FFD678" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="cg-cyan-glow">
        <stop offset="0" stopColor="#22E4FF" stopOpacity="0.7" />
        <stop offset="1" stopColor="#22E4FF" stopOpacity="0" />
      </radialGradient>
      <filter id="cg-card-shadow" x="-30%" y="-30%" width="160%" height="170%">
        <feDropShadow dx="0" dy="10" stdDeviation="11" floodColor="#000000" floodOpacity="0.6" />
      </filter>
    </defs>
  );
}

/** A picture's colour as CSS: a player colour, a natural one, or the picture's main colour darkened or lit. */
function glyphCss(c: GlyphColour, main: GlyphColour): string {
  if (c === "dark") return `color-mix(in srgb, ${glyphCss(main, main)} 42%, black)`;
  if (c === "light") return `color-mix(in srgb, ${glyphCss(main, main)} 35%, white)`;
  return typeof c === "number" ? `var(--jz-player-${c})` : c;
}

/** A picture as a die-cut sticker (the signed mockup's), centred on 0, 0 at `size` px across (a 100-unit picture scaled
 *  down): a soft cast shadow and a white cut edge round all its parts, a thin dark outline, each part in its colour lit
 *  from the top left with a gloss, then its own details. */
function Sticker({ id, size, turn, flip, dim, clip }: { id: number; size: number; turn: number; flip?: boolean | undefined; dim: boolean; clip: string }) {
  const g = commonGroundGlyph(id);
  const k = size / 100;
  const edge = "color-mix(in srgb, #140C1E 60%, transparent)";
  return (
    <g transform={`rotate(${turn}) scale(${flip ? -k : k} ${k}) translate(-50 -50)`} opacity={dim ? 0.3 : 1} strokeLinejoin="round" strokeLinecap="round">
      <clipPath id={clip}>
        {g.parts.map((p, i) => (
          <path key={i} d={p.d} />
        ))}
      </clipPath>
      <g transform="translate(2.5 5)" fill="rgba(60,40,30,0.32)" stroke="rgba(60,40,30,0.32)" strokeWidth={16}>
        {g.parts.map((p, i) => (
          <path key={i} d={p.d} />
        ))}
      </g>
      <g fill="#FFFFFF" stroke="#FFFFFF" strokeWidth={13}>
        {g.parts.map((p, i) => (
          <path key={i} d={p.d} />
        ))}
      </g>
      {/* the outline under the fills, so only the picture's outer edge (and where parts meet in another colour) shows */}
      {g.parts.map((p, i) => (
        <path key={i} d={p.d} style={{ fill: edge, stroke: edge }} strokeWidth={4} />
      ))}
      {g.parts.map((p, i) => (
        <path key={i} d={p.d} style={{ fill: glyphCss(p.c, g.colour) }} />
      ))}
      <g clipPath={`url(#${clip})`} pointerEvents="none">
        <rect x={0} y={0} width={100} height={100} fill="url(#cg-lit)" />
        <ellipse cx={34} cy={26} rx={25} ry={11} transform="rotate(-31 34 26)" fill="rgba(255,255,255,0.45)" />
      </g>
      {g.details.map((d, i) => (
        <path
          key={i}
          d={d.d}
          style={{ fill: d.f !== undefined ? glyphCss(d.f, g.colour) : "none", stroke: d.s !== undefined ? glyphCss(d.s, g.colour) : "none" }}
          strokeWidth={d.w ?? 0}
        />
      ))}
    </g>
  );
}

interface CardMarks {
  /** Ring the shared picture: gold (found) or cyan (the one that was there). */
  ring?: "gold" | "cyan";
  ringA?: number;
  dimOthers?: boolean;
  lock?: boolean;
  /** The picture just found, outlined on the card that stays (commonGroundRev 2). */
  hit?: number | null;
  /** A wrong tap's picture (red ring and cross). */
  wrong?: number | null;
  glow?: number;
}

/** One card at cx, cy (radius r px), its pictures from the deal's layout. `onTap` makes them buttons. */
function Card({
  puzzle,
  index,
  cx,
  cy,
  r,
  shared,
  marks,
  onTap,
  uid,
}: {
  puzzle: CommonGroundPuzzleData;
  index: number;
  cx: number;
  cy: number;
  r: number;
  shared: number;
  marks: CardMarks;
  onTap?: ((s: number) => void) | undefined;
  uid: string;
}) {
  const places = useMemo(() => commonGroundLayout(puzzle, index), [puzzle, index]);
  const ringA = marks.ringA ?? 1;
  return (
    <g data-card={index}>
      {marks.glow ? <circle cx={cx} cy={cy} r={r * 1.3} fill="url(#cg-gold-glow)" opacity={0.7 * marks.glow} /> : null}
      <circle cx={cx} cy={cy} r={r} fill="#1B1210" filter="url(#cg-card-shadow)" />
      <circle cx={cx} cy={cy} r={r} fill="url(#cg-rim)" />
      <circle cx={cx} cy={cy} r={r - 5} fill="url(#cg-face)" stroke="rgba(90,60,20,0.35)" strokeWidth={1.5} />
      {marks.lock ? <circle cx={cx} cy={cy} r={r - 5} fill="rgba(20,10,20,0.22)" data-card-locked="" /> : null}
      {places.map((p) => {
        const isShared = p.s === shared;
        const sx = cx + p.x * r;
        const sy = cy + p.y * r;
        const sz = p.size * 2 * r;
        // The 22 px floor is for the live board's fingers; a small card (the intro, the tile) scales it down.
        const floor = Math.min(TAP_MIN_PX, r * 0.3);
        const ringR = Math.max(floor, sz * 0.72);
        // commonGroundRev 2: a tap circle ends halfway to the nearest picture, so a tap on one never counts as its neighbour.
        const reach = commonGroundPlay(puzzle) ? Math.min(...places.map((q) => (q === p ? Infinity : Math.hypot(q.x - p.x, q.y - p.y) * r))) / 2 : Infinity;
        const hit = Math.min(reach, Math.max(floor, sz * 0.6));
        const cross = Math.max(Math.min(16, r * 0.2), sz * 0.5) / 2;
        const tap = onTap
          ? {
              onPointerDown: (e: React.PointerEvent) => {
                e.preventDefault();
                onTap(p.s);
              },
              // A keyboard's Space (the desktop cursor) arrives as a click with no pointer.
              onClick: (e: React.MouseEvent) => {
                if (e.detail === 0) onTap(p.s);
              },
            }
          : {};
        return (
          <g
            key={p.s}
            transform={`translate(${sx} ${sy})`}
            data-symbol={p.s}
            role={onTap ? "button" : "img"}
            aria-label={commonGroundGlyphName(p.s)}
            style={onTap ? { cursor: "pointer" } : undefined}
            {...tap}
          >
            <circle r={hit} fill="transparent" />
            {marks.ring && isShared ? <circle r={sz * 1.1} fill={marks.ring === "gold" ? "url(#cg-gold-glow)" : "url(#cg-cyan-glow)"} opacity={0.8 * ringA} /> : null}
            <Sticker id={p.s} size={sz} turn={p.turn} flip={p.flip} dim={Boolean(marks.dimOthers && !isShared)} clip={`cgc-${uid}-${index}-${p.s}`} />
            {marks.ring && isShared ? (
              <circle
                r={ringR}
                fill="none"
                stroke={marks.ring === "gold" ? "var(--jz-gold)" : "var(--jz-cyan)"}
                strokeWidth={3.5}
                strokeDasharray={marks.ring === "gold" ? undefined : "7 5"}
                opacity={ringA}
                data-shared-ring={marks.ring}
              />
            ) : null}
            {marks.hit === p.s ? <circle r={ringR} fill="none" stroke="var(--jz-gold)" strokeWidth={3.5} pointerEvents="none" data-hit-mark="" /> : null}
            {marks.wrong === p.s ? (
              <g stroke="var(--jz-red)" strokeWidth={4} strokeLinecap="round" fill="none" data-wrong-mark="">
                <circle r={ringR} />
                <path d={`M${-cross} ${-cross}L${cross} ${cross}M${cross} ${-cross}L${-cross} ${cross}`} />
              </g>
            ) : null}
          </g>
        );
      })}
      <circle cx={cx} cy={cy} r={r - 5} fill="url(#cg-sheen)" pointerEvents="none" />
    </g>
  );
}

/** A small deterministic jitter for the bolt (display only; the same frame draws the same bolt). */
function jitter(seed: number): () => number {
  let x = (seed * 2654435761) >>> 0 || 1;
  return () => {
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    return x / 0x100000000;
  };
}

/** The bolt that jumps between the shared picture on each card. */
function Bolt({ from, to, alpha, gold, t }: { from: [number, number]; to: [number, number]; alpha: number; gold: boolean; t: number }) {
  const r = jitter(Math.floor(t * 18) + 3);
  const pts: [number, number][] = [from];
  for (let k = 1; k < 9; k++) {
    const u = k / 9;
    pts.push([from[0] + (to[0] - from[0]) * u + (r() - 0.5) * 18, from[1] + (to[1] - from[1]) * u + (r() - 0.5) * 8]);
  }
  pts.push(to);
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
  return (
    <g opacity={alpha} fill="none" strokeLinecap="round" strokeLinejoin="round" pointerEvents="none" data-bolt={gold ? "gold" : "cyan"}>
      <path d={d} strokeWidth={8} stroke={gold ? "rgba(255,200,90,0.35)" : "rgba(34,228,255,0.3)"} />
      <path d={d} strokeWidth={3} stroke={gold ? "#FFE6A0" : "#9AF4FF"} />
      <path d={d} strokeWidth={1.2} stroke="#FFFFFF" />
    </g>
  );
}

/** The column's rule between the arena and the row after it (styles.css: 12 px). */
const ARENA_TO_CHIP = 12;
/** A few pixels spare, so rounding never takes the figure slot's room. */
const SLACK = 6;

/** Where the two cards sit in a w × h box: stacked and centred (the gallery's sizing). */
export function commonGroundCardBox(w: number, h: number): { r: number; cx: number; cy: [number, number] } {
  const r = Math.max(60, Math.min((w - 28) / 2, (h - 30) / 4));
  return { r, cx: w / 2, cy: [h / 2 - r - 7, h / 2 + r + 7] };
}

/** The pair of cards in one SVG: the live board (stacked), the reveal and the intro (side by side). */
export function Pair({
  puzzle,
  index,
  w,
  h,
  side,
  diag,
  marks,
  onTap,
  bolt,
  uid,
  label,
}: {
  puzzle: CommonGroundPuzzleData;
  index: number;
  w: number;
  h: number;
  side?: boolean;
  /** Corner to corner, overlapping a little (the tile). */
  diag?: boolean;
  marks: [CardMarks, CardMarks];
  onTap?: ((s: number) => void) | undefined;
  bolt?: { alpha: number; gold: boolean; t: number } | null;
  uid: string;
  label: string;
}) {
  const a = puzzle.cards[index] ?? [];
  const b = puzzle.cards[index + 1] ?? [];
  const shared = a.length && b.length ? commonSymbol(a, b) : -1;
  let r: number;
  let centres: [number, number][];
  if (diag) {
    r = Math.min(w, h) * 0.29;
    centres = [
      [w * 0.33, h * 0.33],
      [w * 0.67, h * 0.67],
    ];
  } else if (side) {
    r = Math.min((w - 20) / 4, (h - 8) / 2);
    centres = [
      [w / 2 - r - 5, h / 2],
      [w / 2 + r + 5, h / 2],
    ];
  } else {
    const box = commonGroundCardBox(w, h);
    r = box.r;
    centres = [
      [box.cx, box.cy[0]],
      [box.cx, box.cy[1]],
    ];
  }
  const sharedAt = (i: 0 | 1): [number, number] => {
    const p = commonGroundLayout(puzzle, index + i).find((q) => q.s === shared);
    const [cx, cy] = centres[i]!;
    return p ? [cx + p.x * r, cy + p.y * r] : [cx, cy];
  };
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="group" aria-label={label} className="cg-svg" data-pair={index}>
      <Defs />
      {([0, 1] as const).map((i) => (
        <Card key={`${index + i}`} puzzle={puzzle} index={index + i} cx={centres[i]![0]} cy={centres[i]![1]} r={r} shared={shared} marks={marks[i]} onTap={onTap} uid={uid} />
      ))}
      {bolt && bolt.alpha > 0 ? <Bolt from={sharedAt(0)} to={sharedAt(1)} alpha={bolt.alpha} gold={bolt.gold} t={bolt.t} /> : null}
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  The stage                                                                  */
/* -------------------------------------------------------------------------- */

function Stage({ puzzle, phaseStartedAt, roundNow, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: CommonGroundPuzzleData | null = puzzle.type === "commonground" ? puzzle : null;
  const taps = useRef<CommonGroundTap[]>([]);
  const [n, setN] = useState(0);
  const [, setTick] = useState(0);
  const sent = useRef(false);
  const live = useInFrame();
  const clock = () => (roundNow ? roundNow() : serverNow()) - phaseStartedAt;

  const replay = useMemo(() => (data ? replayCommonGround(data, taps.current) : null), [data, n]); // eslint-disable-line react-hooks/exhaustive-deps
  const lastTap = taps.current[taps.current.length - 1];
  const lastWrong = replay && replay.outcomes[replay.outcomes.length - 1] === "wrong" ? lastTap : undefined;

  // The board's free space: the stage column's height (it takes the play space by flex, never its content's) less the
  // chip under the cards, the frame's tray pad round the board and its figure slot above them (the frame shows its big figure only where the board
  // group leaves the slot's room: planCentre). The arena is then drawn at exactly the cards' height, so the group is the
  // cards and the chip and nothing else.
  const columnRef = useRef<HTMLDivElement | null>(null);
  const chipRef = useRef<HTMLParagraphElement | null>(null);
  const [space, setSpace] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const column = columnRef.current;
    if (!live || !column) return;
    const measure = () => {
      const w = column.clientWidth;
      const chip = chipRef.current?.offsetHeight ?? 26;
      const h = Math.floor(column.clientHeight - chip - ARENA_TO_CHIP - 2 * BOARD_TRAY_PAD - (FIGURE_SLOT_H + 2 * FIGURE_GAP) - SLACK);
      if (w <= 0 || h <= 0) return;
      setSpace((s) => (s && s.w === w && s.h === h ? s : { w, h }));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(column);
    return () => ro.disconnect();
  }, [live]);

  // Redraw when a lock ends (the red mark and the dim lift on their own).
  const lockedUntil = replay?.lockedUntil ?? 0;
  const play = commonGroundPlay(data);
  useEffect(() => {
    const left = lockedUntil - clock();
    if (left <= 0) return;
    const id = setTimeout(() => setTick((k) => k + 1), left + 16);
    // commonGroundRev 2 counts the lock down in tenths.
    const tenths = play ? setInterval(() => setTick((k) => k + 1), 100) : undefined;
    const stop = setTimeout(() => clearInterval(tenths), left);
    return () => {
      clearTimeout(id);
      clearTimeout(stop);
      clearInterval(tenths);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lockedUntil]);
  // The found picture's outline lifts by itself; it never holds up a tap.
  const foundAt = play && replay?.right ? replay.shownAt : -COMMON_GROUND_HIT_MS;
  useEffect(() => {
    const left = foundAt + COMMON_GROUND_HIT_MS - clock();
    if (left <= 0) return;
    const id = setTimeout(() => setTick((k) => k + 1), left + 16);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [foundAt]);

  const send = () => {
    if (sent.current) return;
    sent.current = true;
    onSubmit(encodeCommonGroundTaps(taps.current));
  };
  useEffect(() => {
    if (locked) send();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locked]);

  // The finish on the board: its clock in seconds, held at its end.
  const [finish, setFinish] = useState<Finish>(null);
  const run = (kind: "win" | "loss", reduced: boolean, seconds: number) => {
    if (reduced || typeof requestAnimationFrame === "undefined") {
      setFinish({ kind, t: 99 });
      return;
    }
    const start = performance.now();
    const step = () => {
      const t = (performance.now() - start) / 1000;
      setFinish({ kind, t: t >= seconds ? 99 : t });
      if (t < seconds) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  // The board's own finish and the gold or red figure carry the outcome (the signed mockup has no tally card).
  useBoardFinish({
    replacesTally: true,
    win: (ctx) => {
      const { reduced } = ctx;
      // The frame's light on the board's edge as well as the game's own moment (Joe's frame rule; attentionFx.ts).
      lightBoardFinish(ctx);
      soundCue("commonground.win");
      run("win", reduced, WIN_SECONDS);
      return reduced ? BOARD_FINISH_REDUCED_MS : Math.round(WIN_SECONDS * 1000);
    },
    loss: (ctx) => {
      const { reduced } = ctx;
      // The frame's light on the board's edge as well as the game's own moment (Joe's frame rule; attentionFx.ts).
      lightBoardFinish(ctx);
      soundCue("commonground.loss");
      run("loss", reduced, LOSS_SECONDS);
      return reduced ? BOARD_FINISH_REDUCED_MS : Math.round(LOSS_SECONDS * 1000);
    },
  });

  const right = replay?.right ?? 0;
  const wrong = replay?.wrong ?? 0;
  const goal = data?.fullAt ?? 0;
  const kind = finish?.kind ?? null;
  const figureShown = useFrameFigure(
    data
      ? {
          value: right,
          of: goal,
          unit: "pairs",
          sub: kind === "loss" ? "time’s up" : wrong ? `${wrong} wrong` : "clean",
          ...(kind === "win" ? { tone: "gold" as const } : kind === "loss" ? { tone: "warn" as const } : {}),
        }
      : null,
  );

  if (!data || !replay) return null;

  const tap = (s: number) => {
    if (locked || sent.current || finish) return;
    const last = taps.current[taps.current.length - 1]?.t ?? 0;
    const t = Math.max(last, Math.round(clock()));
    if (t < replay.lockedUntil) return; // the lock: an honest phone doesn't send these (the server ignores them anyway)
    const before = replay.right;
    taps.current = [...taps.current, { s, t }];
    const after = replayCommonGround(data, taps.current);
    setN((k) => k + 1);
    onDraftAnswer?.(encodeCommonGroundTaps(taps.current));
    if (after.right > before) {
      soundCue("commonground.pair");
      // The full count reached: the round is done (more pairs add nothing; a wrong tap could only cost).
      if (after.right >= data.fullAt) send();
    } else if (after.outcomes[after.outcomes.length - 1] === "wrong") soundCue("commonground.wrong");
  };

  const shownLock = !finish && clock() < replay.lockedUntil;
  const index = Math.min(kind === "win" ? Math.max(0, right - 1) : right, data.cards.length - 2);
  const ft = finish?.t ?? 0;
  let marks: [CardMarks, CardMarks];
  let bolt: { alpha: number; gold: boolean; t: number } | null = null;
  if (kind === "win") {
    // The pair just found: its picture gold on both cards, the bolt, then the cards glow.
    const a = Math.min(1, ft / 0.5);
    const glow = ft > 0.8 ? Math.min(1, (ft - 0.8) / 0.4) : 0;
    marks = [
      { ring: "gold", ringA: a, glow },
      { ring: "gold", ringA: a, glow },
    ];
    if (ft > 0.35) bolt = { alpha: Math.min(1, (ft - 0.35) / 0.3), gold: true, t: ft };
  } else if (kind === "loss") {
    const a = Math.min(1, Math.max(0, (ft - 0.3) / 0.5));
    marks = [
      { ring: "cyan", ringA: a, dimOthers: a > 0.5 },
      { ring: "cyan", ringA: a, dimOthers: a > 0.5 },
    ];
    if (ft > 0.7) bolt = { alpha: Math.min(1, (ft - 0.7) / 0.4) * 0.8, gold: false, t: ft };
  } else {
    const w = shownLock && lastWrong ? lastWrong.s : null;
    const onCard = (i: 0 | 1) => (w !== null && (data.cards[index + i] ?? []).includes(w) ? w : null);
    const hit = right > 0 && clock() < foundAt + COMMON_GROUND_HIT_MS ? commonSymbol(data.cards[right - 1]!, data.cards[right]!) : null;
    marks = [
      { lock: shownLock, wrong: onCard(0), hit },
      { lock: shownLock, wrong: onCard(1) },
    ];
  }

  const w = live && space ? space.w : 340;
  const h = live && space ? space.h : 600;
  const twin = live && !figureShown ? <span data-figure-twin="" className="cg-twin">{`${right} / ${goal} pairs`}</span> : null;
  return (
    <div ref={columnRef} data-common-ground-stage="" data-stage-column="2" data-locked={shownLock ? "" : undefined} data-result={kind ?? undefined} className="cg-stage">
      <div data-game-arena="fixed" data-live={live ? "" : undefined} className="cg-arena" style={live && space ? { height: space.h } : undefined}>
        {/* Inside the arena (absolutely placed, so the board's box leaves it out): a column row would take the slot's room. */}
        {twin}
        <Pair puzzle={data} index={index} w={w} h={h} marks={marks} onTap={kind ? undefined : tap} bolt={bolt} uid="live" label="Two cards" />
      </div>
      <p ref={chipRef} className="cg-chip" aria-live="polite" data-lock-chip={shownLock ? "" : undefined} data-blank={!shownLock && (kind || right > 0) ? "" : undefined}>
        {shownLock
          ? play
            ? `Not on both cards. Locked: ${(Math.max(1, Math.ceil((replay.lockedUntil - clock()) / 100)) / 10).toFixed(1)} s`
            : "Not on both cards, wait 0.8 s"
          : !kind && right === 0 ? "Tap the one picture on both cards" : "\u00a0"}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Reveal, intro, finish                                                      */
/* -------------------------------------------------------------------------- */

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "commonground") return null;
  const r = replayCommonGround(puzzle, decodeForDisplay(myAnswer), puzzle.timeLimitMs);
  const reached = r.right >= puzzle.fullAt;
  // commonGroundRev 2 shows the pair that took longest; the older stamp the last one reached.
  const slowest = commonGroundPlay(puzzle) ? commonGroundSlowest(r) : null;
  const index = slowest ? slowest.pair : Math.min(reached ? Math.max(0, r.right - 1) : r.right, puzzle.cards.length - 2);
  const ring = reached || slowest ? ("gold" as const) : ("cyan" as const);
  return (
    <div data-common-ground-reveal="" className="cg-reveal">
      <p className="cg-reveal-line">
        {r.right} of {puzzle.fullAt} pairs · {r.wrong ? `${r.wrong} wrong ${r.wrong === 1 ? "tap" : "taps"}` : "no wrong taps"}
      </p>
      {slowest ? (
        <p className="cg-reveal-line" data-slowest-pair={slowest.pair}>
          Slowest pair: {(slowest.ms / 1000).toFixed(1)} s, the {commonGroundGlyphName(commonSymbol(puzzle.cards[index]!, puzzle.cards[index + 1]!))}
        </p>
      ) : null}
      <Pair
        puzzle={puzzle}
        index={index}
        w={320}
        h={160}
        side
        marks={[
          { ring, dimOthers: true },
          { ring, dimOthers: true },
        ]}
        uid="reveal"
        label={slowest ? "The pair you took longest over" : reached ? "The last pair you found" : "The pair on the cards at the end"}
      />
    </div>
  );
}

const INTRO = dealCommonGround(COMMON_GROUND_INTRO_SEED, "normal");

/** The intro's still: the example deal's first pair side by side, the shared picture ringed gold. */
export function CommonGroundIntroExample() {
  return (
    <div className="cg-intro" data-common-ground-intro="">
      <Pair
        puzzle={INTRO}
        index={0}
        w={300}
        h={150}
        side
        marks={[{ ring: "gold" }, { ring: "gold" }]}
        uid="intro"
        label="Example: the ringed picture is on both cards"
      />
    </div>
  );
}

/** Stage 12's puzzle finish: pairs found, from the stage's draft or the stored log (display only). */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "commonground") return null;
  const r = replayCommonGround(puzzle, decodeForDisplay(answer), puzzle.timeLimitMs);
  return count(Math.min(r.right, puzzle.fullAt), puzzle.fullAt, "pairs found", { one: "pair found" });
}

export const commonGroundPuzzle: PuzzleDefinition = {
  key: "commonground",
  name: gameDisplayName("commonground"),
  category: "attention",
  timeLimitMs: INTRO.timeLimitMs,
  revealMs: 7000,
  // The room's deal is the server's (generate.server.ts); this one is the intro's fixed example.
  generate: () => INTRO,
  check: (answer, puzzle) =>
    puzzle.type === "commonground" && replayCommonGround(puzzle, decodeForDisplay(answer), puzzle.timeLimitMs).right >= puzzle.fullAt,
  revealHeading: "Your pairs",
  IntroExample: CommonGroundIntroExample,
  Stage,
  Reveal,
  achieved,
};
