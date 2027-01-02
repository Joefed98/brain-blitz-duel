/**
 * The Divide's stage, reveal and intro example (divideRev 1 to 3, Joulz; docs/arcade-standard/divide.md), built to the
 * signed mockups (round 4, gallery #752; the December 2026 look from divideRev 2).
 *
 * The control: a swipe anywhere. A swipe on the board or on the gold swipe strip under it sets the spark's heading (the
 * sim turns it on the next cell's centre); a turn can follow a turn in the same stroke (the stroke re-anchors after each
 * one). A tap stops the spark on your own land. On a computer the arrow keys steer and the space bar stops. Each swipe is
 * one input event (kind DIVIDE_INPUT, `a` = 1 up, 2 right, 3 down, 4 left, 5 stop); the server replays them.
 *
 * divideRev 3 (1 Jan 2027) reads the thumb sooner and more surely (`thumb` below): a turn after 12 px on a phone, never on a
 * stroke too near a diagonal to be sure of, and a thumb that keeps going the same way asks once.
 */
import { FitText } from "@/components/app/FitText";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CardStill } from "@/components/puzzles/CardStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import {
  divideCheckpoint, divideGameFor, divideScore, DIVIDE_BEACONS, DIVIDE_CHECKPOINT_INTERVAL, DIVIDE_DOWN, DIVIDE_INPUT, DIVIDE_LEFT, DIVIDE_REV_DEALT, DIVIDE_RIGHT,
  DIVIDE_TAP, DIVIDE_UP, type DivideState,
} from "@/lib/arcade/divide";
import {
  divideArtGame, divideEndHoldMs, divideScene, divideSceneKey, drawDivide, drawDivideRunPicture, DIVIDE_BG, divideWorldAt,
} from "@/lib/arcade/divide.renderer";
import { DIVIDE_FINISH_LOSS_MS, DIVIDE_FINISH_WIN_MS } from "@/lib/arcade/divide2.renderer";
import { DivideBox } from "@/components/joulz/DivideBox";
import { partName } from "@/components/joulz/JoulzBox";
import { divideBoxLine } from "@/components/joulz/lines";
import { arcadeRoundEnd, scoreOutcome } from "@/lib/roundEnd/types";
import { columnOver, scrollerOf } from "@/components/duel/fitPicture";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { divideSounds } from "@/lib/fx/gameSounds";
import { DIVIDE_REV_CAGE, DIVIDE_REV_DEEP } from "@/lib/arcade/divide";
import { divideDealOf, divideFieldOf, divideRunSummary, encodeDivideRun, DIVIDE_TIME_MS, type DivideRunSummary } from "@/lib/duel/divide";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps, RunPictureProps } from "./types";
import type { DividePuzzleData } from "@/lib/duel/types";
import { gameDisplayName } from "@/lib/duel/gameNames";

export const DIVIDE_NAME = "The Divide";
/** A stroke this long (CSS px on the strip, world px on the board) is a swipe. */
const SWIPE_PX = 14;
const SWIPE_WORLD = 22;
const KEY_DIRS: Record<string, number> = { ArrowUp: DIVIDE_UP, ArrowRight: DIVIDE_RIGHT, ArrowDown: DIVIDE_DOWN, ArrowLeft: DIVIDE_LEFT };
const HEADINGS = ["", "up", "right", "down", "left"] as const;

/** The heading a stroke of (dx, dy) asks for (its larger axis). */
export function divideSwipeDir(dx: number, dy: number): number {
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? DIVIDE_RIGHT : DIVIDE_LEFT;
  return dy > 0 ? DIVIDE_DOWN : DIVIDE_UP;
}

/** A tracker for one stroke: a swipe once it has run far enough, then again from there; a tap if it never did. */
function stroke(threshold: number) {
  let at: { x: number; y: number } | null = null;
  let swiped = false;
  return {
    down(x: number, y: number) {
      at = { x, y };
      swiped = false;
    },
    move(x: number, y: number): number {
      if (!at) return 0;
      const dx = x - at.x;
      const dy = y - at.y;
      if (Math.hypot(dx, dy) < threshold) return 0;
      at = { x, y };
      swiped = true;
      return divideSwipeDir(dx, dy);
    },
    up(x: number, y: number): number {
      if (!at) return 0;
      const dir = this.move(x, y);
      const tapped = !swiped && !dir;
      at = null;
      return dir || (tapped ? DIVIDE_TAP : 0);
    },
  };
}

/** divideRev 3's stroke: how far the thumb goes for a turn (world px), how much its longer way must lead, and a tap's longest. */
const THUMB_WORLD = 16;
const THUMB_LEAD = 1.25;
const THUMB_TAP_MS = 300;

/**
 * divideRev 3's tracker, with the older one's shape. A turn is read from where the thumb last went the way it is going, so a
 * corner in a long stroke is felt THUMB_WORLD px after it; a stroke between two ways waits until one leads.
 */
function thumb() {
  let at: { x: number; y: number } | null = null;
  let since = 0;
  let last = 0;
  return {
    down(x: number, y: number, ms = 0) {
      at = { x, y };
      since = ms;
      last = 0;
    },
    move(x: number, y: number): number {
      if (!at) return 0;
      const dx = Math.abs(x - at.x);
      const dy = Math.abs(y - at.y);
      const long = Math.max(dx, dy);
      if (long < THUMB_WORLD || long < Math.min(dx, dy) * THUMB_LEAD) return 0;
      const dir = divideSwipeDir(x - at.x, y - at.y);
      at = { x, y };
      if (dir === last) return 0;
      last = dir;
      return dir;
    },
    up(x: number, y: number, ms = 0): number {
      if (!at) return 0;
      let dir = this.move(x, y);
      // Let go on a slant: the longer way is the turn (2 Jan 2027: it was no turn at all).
      if (!dir && !last && Math.max(Math.abs(x - at.x), Math.abs(y - at.y)) >= THUMB_WORLD) dir = divideSwipeDir(x - at.x, y - at.y);
      const tapped = !dir && !last && ms - since <= THUMB_TAP_MS;
      at = null;
      return dir || (tapped ? DIVIDE_TAP : 0);
    },
  };
}
export const divideThumb = thumb;

/* ============================ The intro still ============================ */

/** The intro still: a fixed board, you out on a wire about to cage a spark (an autopilot for the picture only). */
const STILL_SEED = 27;
const STILL_TICK = 558;
const STILL_TURNS: readonly (readonly [number, number])[] = [
  [31, DIVIDE_UP], [80, DIVIDE_RIGHT], [208, DIVIDE_LEFT], [256, DIVIDE_UP], [347, DIVIDE_LEFT], [483, DIVIDE_DOWN], [505, DIVIDE_RIGHT],
];
let still: DivideState | null = null;
function introState(): DivideState {
  if (still) return still;
  const game = divideGameFor("normal", DIVIDE_REV_CAGE);
  let s = game.init(STILL_SEED);
  for (let t = 1; t <= STILL_TICK && !s.ended; t++) {
    const p = STILL_TURNS.find(([at]) => at === t);
    const input: ArcadeInputEvent | null = p ? { t, k: DIVIDE_INPUT, a: p[1], b: 0, c: 0, d: 0 } : null;
    s = game.step(s, input);
  }
  return (still = s);
}

function DivideIntroExample() {
  const world = divideWorldAt(DIVIDE_REV_DEALT);
  return (
    <CardStill
      width={world.w}
      height={world.h}
      shownW={220}
      caption="Swipe to lay a wire and loop back to your land. Cut big, and shut sparks in small pockets to cage them."
      draw={(ctx, size) => drawDivide(ctx, introState(), size, { reveal: false })}
    />
  );
}

/* ============================ The swipe strip ============================ */

interface StripView {
  dir: number;
  out: boolean;
  ended: boolean;
  acted: boolean;
}

/** The compass's arrow for a heading (unit vector). */
const ARROWS: [number, number, number][] = [[DIVIDE_UP, 0, -1], [DIVIDE_RIGHT, 1, 0], [DIVIDE_DOWN, 0, 1], [DIVIDE_LEFT, -1, 0]];

/** The gold swipe strip under the board: the thumb rests here (a swipe anywhere steers; one started here never covers the
 * spark). A compass shows the heading; at the start a ghost thumb shows where the hand sits. */
function SwipeStrip({ view, send, locked }: { view: StripView; send: (payload: PointerPayload) => void; locked: boolean }) {
  const s = useRef(stroke(SWIPE_PX));
  const fire = (dir: number) => {
    if (dir && !locked) send({ k: DIVIDE_INPUT, a: dir, b: 0, c: 0 });
  };
  const heading = view.ended ? "Run over" : !view.acted ? "" : view.dir ? `Heading ${HEADINGS[view.dir]}` : view.out ? "Stopped" : "At home";
  return (
    <div data-game-controls="divide-strip" className="relative flex h-[62px] w-full shrink-0 items-center justify-center px-3 pb-2.5 pt-1">
      <div
        data-divide-strip=""
        role="group"
        aria-label="Swipe strip: swipe to steer, tap to stop on your land"
        className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl"
        style={{
          touchAction: "none",
          background: "linear-gradient(180deg, color-mix(in srgb, var(--jz-gold) 18%, var(--jz-bg)) 0%, var(--jz-bg) 100%)",
          border: "1.6px solid color-mix(in srgb, var(--jz-gold) 70%, transparent)",
        }}
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          s.current.down(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => fire(s.current.move(e.clientX, e.clientY))}
        onPointerUp={(e) => fire(s.current.up(e.clientX, e.clientY))}
        onPointerCancel={() => s.current.down(NaN, NaN)}
      >
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-1 top-1 h-[42%] rounded-[13px]" style={{ background: "color-mix(in srgb, var(--jz-gold) 6%, transparent)" }} />
        <span className="pointer-events-none absolute left-3.5 text-[13px] font-extrabold" style={{ color: "var(--jz-gold)" }}>
          Swipe
        </span>
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none">
          {Array.from({ length: 9 }, (_, i) =>
            [-1, 1].map((sg) => (
              <line key={`${i}${sg}`} x1={`calc(50% + ${sg * (44 + i * 9)}px)`} x2={`calc(50% + ${sg * (44 + i * 9)}px)`} y1="30%" y2="70%" stroke="var(--jz-gold)" strokeWidth={1.6} strokeLinecap="round" opacity={0.18 - i * 0.015} />
            )),
          )}
        </svg>
        <svg aria-hidden="true" width={40} height={40} viewBox="-20 -20 40 40" className="pointer-events-none relative">
          <circle r={19} fill="var(--jz-bg)" stroke="color-mix(in srgb, var(--jz-gold) 40%, transparent)" strokeWidth={1.4} />
          {ARROWS.map(([d, ax, ay]) => {
            const on = d === view.dir && !view.ended;
            const x = ax * 11;
            const y = ay * 11;
            const px = -ay;
            const py = ax;
            return (
              <path
                key={d}
                d={`M${x - ax * 4 + px * 5} ${y - ay * 4 + py * 5}L${x + ax * 4} ${y + ay * 4}L${x - ax * 4 - px * 5} ${y - ay * 4 - py * 5}`}
                fill="none"
                stroke={on ? "var(--jz-gold)" : "color-mix(in srgb, var(--jz-gold) 35%, transparent)"}
                strokeWidth={on ? 3 : 2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}
        </svg>
        <span data-divide-heading="" className="pointer-events-none absolute right-3.5 text-[13px] font-semibold text-muted-foreground">
          {heading}
        </span>
      </div>
      {!view.acted && !view.ended ? (
        <svg aria-hidden="true" width={52} height={62} viewBox="0 0 70 84" className="pointer-events-none absolute" style={{ left: "60%", top: -20 }}>
          <path d="M18 84C10 64 8 44 16 26C22 12 44 10 50 26C56 42 54 64 48 84Z" fill="color-mix(in srgb, var(--jz-white) 16%, transparent)" stroke="color-mix(in srgb, var(--jz-white) 75%, transparent)" strokeWidth={2} strokeDasharray="5 4" />
          <circle cx={33} cy={38} r={22} fill="none" stroke="var(--jz-gold)" strokeWidth={2} opacity={0.8} />
        </svg>
      ) : null}
    </div>
  );
}

/** divideRev 2's rail under the field: a thin gauge in the 16 px under the play column. It takes no room (the -8 px undoes the
 * column's gap) and no touches. */
const RAIL_TICKS = 20;
function TickRail() {
  return (
    <div aria-hidden="true" data-divide-rail="" className="pointer-events-none relative -mt-2 h-0 w-full shrink-0">
      <svg width={234} height={11} viewBox="0 0 234 11" className="absolute left-1/2 top-[2.5px] block -translate-x-1/2">
        <rect x={0.6} y={0.6} width={232.8} height={9.8} rx={4.9} fill="color-mix(in srgb, var(--jz-cyan) 8%, var(--jz-bg))" stroke="color-mix(in srgb, var(--jz-gold) 42%, transparent)" strokeWidth={1} />
        {Array.from({ length: RAIL_TICKS }, (_, i) => {
          const off = Math.abs(i - (RAIL_TICKS - 1) / 2) / (RAIL_TICKS / 2);
          return <rect key={i} x={12 + i * 11 - 0.8} y={3} width={1.7} height={5} rx={0.6} fill="var(--jz-gold)" opacity={off < 0.62 ? 1 - off * 0.35 : 0.44} />;
        })}
      </svg>
    </div>
  );
}

/* ============================ The stage ============================ */

function DivideStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data = divideDealOf(puzzle);
  const level = data?.level ?? null;
  const rev = data?.divideRev ?? DIVIDE_REV_DEALT;
  const game = useMemo(() => divideArtGame(level, rev), [level, rev]);
  /** The December 2026 look: the field fills the screen and the swipe strip has gone (a swipe anywhere steers, as before). */
  const signed = rev >= DIVIDE_REV_DEEP;
  const world = divideWorldAt(rev);
  const board = useRef(rev >= DIVIDE_REV_CAGE ? thumb() : stroke(SWIPE_WORLD));
  const [view, setView] = useState<StripView>({ dir: 0, out: false, ended: false, acted: false });
  const viewKey = useRef("");

  // The strip's readout follows the sim on every frame, the ended state included (display only; it reads, never writes).
  const watch = (s: DivideState): void => {
    const key = `${s.dir}|${s.trail.length > 0}|${s.ended}|${s.acted}`;
    if (key !== viewKey.current) {
      viewKey.current = key;
      setView({ dir: s.dir, out: s.trail.length > 0, ended: s.ended !== 0, acted: Boolean(s.acted) });
    }
  };
  const sounds = useMemo(
    () => () => {
      const base = divideSounds();
      return {
        frame(s: DivideState, running: boolean) {
          base.frame(s, running);
          watch(s);
        },
        stop: base.stop,
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const pointer = (kind: "down" | "move" | "up", x: number, y: number, at?: number): PointerPayload | null => {
    if (kind === "down") {
      board.current.down(x, y, at);
      return null;
    }
    const dir = kind === "move" ? board.current.move(x, y) : board.current.up(x, y, at);
    return dir ? { k: DIVIDE_INPUT, a: dir, b: 0, c: 0 } : null;
  };

  return (
    <ArcadeCanvasStage
      fingers="next"
      diagKey="divide"
      sounds={sounds}
      label={`${DIVIDE_NAME}: ${rev >= DIVIDE_REV_CAGE ? "swipe to lay a wire off your land and back to claim what you cut off; a spark on your wire lights it, a spark in a small pocket is caged" : "swipe to steer your spark off your land and back to claim what you enclose; a red spark touching your wire cuts it"}`}
      background={DIVIDE_BG}
      fitWorld
      fillSlot={signed}
      renderAtCanvasSize
      scene={divideScene}
      sceneKey={divideSceneKey}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={world.w}
      worldH={world.h}
      game={game}
      checkpoint={divideCheckpoint}
      interval={DIVIDE_CHECKPOINT_INTERVAL}
      encodeRun={encodeDivideRun}
      discrete
      inputKind={DIVIDE_INPUT}
      pointer={pointer}
      keys={(kind, key, send) => {
        const dir = KEY_DIRS[key] ?? (key === " " || key === "Spacebar" ? DIVIDE_TAP : 0);
        if (!dir) return false;
        if (kind === "down") send({ k: DIVIDE_INPUT, a: dir, b: 0, c: 0 });
        return true;
      }}
      footer={signed ? () => <TickRail /> : (send) => <SwipeStrip view={view} send={send} locked={locked} />}
      view3d={signed ? undefined : "divide"}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
      endHoldMs={divideEndHoldMs}
    />
  );
}

/* ============================ The reveal ============================ */

/** The reveal's headline for a replayed run. */
export function divideLine(r: Pick<DivideRunSummary, "pct" | "won" | "cuts" | "beacons" | "loops" | "cages" | "biggest">): string {
  if (r.cages !== undefined) {
    const lost = r.cuts ? `${r.cuts} ${r.cuts === 1 ? "life" : "lives"} lost` : "no lives lost";
    return `${r.pct}% claimed · biggest cut ${r.biggest}% · ${r.cages} spark${r.cages === 1 ? "" : "s"} caged · ${lost}`;
  }
  const cuts = r.cuts ? `${r.cuts} cut${r.cuts === 1 ? "" : "s"}` : "no cuts";
  return `${r.won ? "Target reached" : "Target missed"} · ${r.pct}% claimed · ${r.loops.length} loop${r.loops.length === 1 ? "" : "s"} · ${cuts}`;
}

/** The board's smallest height (CSS px): below this it stops reading, so the reveal scrolls instead. */
const BOARD_MIN_H = 220;

/**
 * The reveal's picture of the run (the #745 B reveal, as the signed mockup): the land and beacons line, then the finished
 * board with every loop numbered in the order it closed and its gain, the near misses ringed "Close!" and the cuts marked
 * (the stored log replayed through the real sim, divideRunSummary; drawDivideRunPicture). The board sizes from the space
 * left, so the reveal doesn't scroll on a phone. Never a grade: the score is the replay's.
 */
export function DivideRunPicture({ puzzle, myAnswer }: RunPictureProps) {
  const data = divideDealOf(puzzle);
  const rev = data?.divideRev ?? DIVIDE_REV_DEALT;
  const card = useRef<HTMLDivElement | null>(null);
  const picture = useRef<HTMLCanvasElement | null>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const [fit, setFit] = useState(0);
  const summary = useMemo(() => (data ? divideRunSummary(data.seed, myAnswer ?? "", data.level ?? null, data.divideRev) : null), [data?.seed, data?.level, data?.divideRev, myAnswer]);

  useLayoutEffect(() => {
    const node = card.current;
    if (!node) return;
    const w = Math.max(200, Math.round(node.clientWidth));
    const world = divideWorldAt(rev);
    setBox({ w, h: Math.round((w * world.h) / world.w) });
  }, [fit, summary, rev]);
  useLayoutEffect(() => {
    if (!box) return;
    const scroller = scrollerOf(card.current);
    if (!scroller) return;
    const over = columnOver(picture.current);
    if (over > 0 && box.h > BOARD_MIN_H) {
      // Narrower with it, so the cells stay square.
      const h = Math.max(BOARD_MIN_H, box.h - over - 1);
      setBox({ w: Math.round((box.w * h) / box.h), h });
    }
  }, [box]);
  useEffect(() => {
    const scroller = scrollerOf(card.current);
    if (!scroller || typeof ResizeObserver === "undefined") return;
    let last = `${scroller.clientWidth}x${scroller.clientHeight}`;
    const watch = new ResizeObserver(() => {
      const now = `${scroller.clientWidth}x${scroller.clientHeight}`;
      if (now === last) return;
      last = now;
      setFit((n) => n + 1);
    });
    watch.observe(scroller);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    const pic = picture.current;
    if (!pic || !summary || !box) return;
    const ratio = arcadeCanvasRatio();
    pic.width = Math.round(box.w * ratio);
    pic.height = Math.round(box.h * ratio);
    const ctx = pic.getContext("2d");
    if (!ctx) return;
    const paint = () => {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      drawDivideRunPicture(ctx, { state: summary.state, nearMarks: summary.nearMarks, cutMarks: summary.cutMarks }, { width: box.w, height: box.h });
    };
    paint();
    void document.fonts?.ready.then(paint);
  }, [summary, box]);
  if (!summary) return null;
  const target = summary.state.lv.target;
  return (
    <div ref={card} data-fits-itself="" data-divide-run-picture="" className="flex w-full shrink-0 flex-col gap-2">
      <div
        data-divide-info=""
        className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-[15px] font-extrabold"
        style={{ background: "color-mix(in srgb, var(--jz-bg) 72%, transparent)", border: "1px solid color-mix(in srgb, var(--jz-gold) 25%, transparent)" }}
      >
        <span data-divide-land="" className="whitespace-nowrap text-foreground">{`Land ${summary.pct}% · target ${target}%`}</span>
        <span data-divide-beacons="" className="whitespace-nowrap" style={{ color: "var(--jz-gold)" }}>{`Beacons ${summary.beacons}/${DIVIDE_BEACONS}`}</span>
      </div>
      <canvas
        ref={picture}
        role="img"
        data-divide-board=""
        className="block shrink-0 self-center rounded-xl"
        style={box ? { width: box.w, height: box.h } : { width: 240, height: 408 }}
        aria-label={`Your board: ${summary.pct}% claimed of a ${target}% target in ${summary.loops.length} ${summary.loops.length === 1 ? "loop" : "loops"}, ${summary.beacons} of ${DIVIDE_BEACONS} beacons, ${summary.cages === undefined ? `${summary.cuts} ${summary.cuts === 1 ? "cut" : "cuts"}` : `${summary.cages} ${summary.cages === 1 ? "spark" : "sparks"} caged, ${summary.cuts} ${summary.cuts === 1 ? "life" : "lives"} lost`}`}
      />
      <div className="sr-only" data-divide-loops="">
        {summary.loops.map((lp, i) => `Loop ${i + 1}: +${Math.max(1, Math.round((lp.n * 100) / divideFieldOf(summary.state)))}%`).join(", ")}
      </div>
    </div>
  );
}

/** The game's own reveal: the line, the board, then the score's parts, small. */
function DivideReveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  const data = divideDealOf(puzzle);
  const result = useMemo(() => (data ? divideRunSummary(data.seed, myAnswer ?? "", data.level ?? null, data.divideRev) : null), [data?.seed, data?.level, data?.divideRev, myAnswer]);
  if (!data || !result) return null;
  return (
    <div data-divide-reveal="" className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <p className="text-center text-sm font-semibold text-muted-foreground">{divideLine(result)}</p>
      <DivideRunPicture puzzle={puzzle} myAnswer={myAnswer ?? ""} />
      {/* One column when the player's own text size is larger (em follows it): two would lie over the map. */}
      <div data-divide-parts="" className="grid w-full shrink-0 grid-cols-2 gap-x-4 gap-y-1 max-[19.9em]:grid-cols-1">
        {result.parts.map((part) => (
          <p key={part.key} className="flex items-baseline justify-between gap-2 text-sm text-muted-foreground">
            <FitText className="min-w-0 flex-1">{partName({ name: part.label })}</FitText>
            <span className="shrink-0 whitespace-nowrap tabular-nums text-foreground">{`${part.points}/${part.max}`}</span>
          </p>
        ))}
      </div>
    </div>
  );
}

/** The Divide's registry entry: the deal is the server's (`generateDivide`, src/lib/duel/divide.server.ts). */
export const dividePuzzle: PuzzleDefinition = {
  key: "divide",
  category: "arcade",
  name: gameDisplayName("divide"),
  timeLimitMs: DIVIDE_TIME_MS,
  revealMs: 6_000,
  /** Graded by the server's replay, never by the phone. */
  check: () => false,
  revealHeading: "Your board",
  /** The finish is drawn by divide2.renderer.ts on the round end's moment; divideRev 1's rounds end as they did. */
  roundEnd: arcadeRoundEnd<DivideState>({
    // divideRev 3 ends the moment three quarters is claimed: that is the win. divideRev 2 had no win on its page, so 150 or
    // more is its win (Joe, 24 Dec 2026), even with the last life gone.
    outcome: (s) => (s.rev >= DIVIDE_REV_CAGE ? (s.ended === 1 ? { result: "win" } : { result: "loss", cause: s.ended === 2 ? "lives" : "clock" }) : s.rev >= DIVIDE_REV_DEEP ? scoreOutcome(divideScore(s), s.ended === 2 ? "lives" : "clock") : null),
    finishMs: { win: DIVIDE_FINISH_WIN_MS, loss: DIVIDE_FINISH_LOSS_MS },
    Box: DivideBox,
    line: divideBoxLine,
    boxParts: ["Cuts", "Cages", "Gold beacons", "Time", "Lives left"],
  }),
  IntroExample: DivideIntroExample,
  Stage: DivideStage,
  Reveal: DivideReveal,
  RunPicture: DivideRunPicture,
  generate: () => ({ type: "divide", seed: 1, divideRev: DIVIDE_REV_DEALT }) satisfies DividePuzzleData,
};

export { DivideStage, DivideReveal, DivideIntroExample };
