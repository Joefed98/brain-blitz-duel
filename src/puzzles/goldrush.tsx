/**
 * goldrushRev 2 (22 Dec 2026, the surface depot) and 3 (23 Dec 2026, the deep dig) play on their own stage, goldrush2.tsx;
 * the rest of this file is rev 1's.
 *
 * Gold Rush's stage, reveal and intro example (goldrushRev 1, Retro, Dec 2026; docs/arcade-standard/goldrush.md), to
 * the signed round-3 mockup (docs/mockups/new-games-dec-2026/games/goldrush.md).
 *
 * The controls (kind 10, one event a tick, the sim's own input format):
 *  - the pad (right thumb): a key held is a direction held (1 up, 2 right, 3 down, 4 left); the digger keeps moving
 *    while it is held, a cell at a time, digging through dirt; lifting it sends 0 (release);
 *  - Prop and TNT (left of the pad): arm the tool for the next move (5, 6; a second tap disarms). The prop goes in as
 *    he steps off a cell under a rock; the TNT clears a 3 × 3 where he moves next;
 *  - at an open chamber the tool keys become Exit (7: bank the pack) and Deeper (8: down the hatch, gems worth more);
 *  - a swipe on the cave is a direction held until the finger lifts;
 *  - keys (a computer): arrows / WASD held move, P the prop, T the TNT, E Exit, R Deeper.
 */
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import {
  goldrushCheckpoint,
  goldrushGameFor,
  goldrushInChamber,
  goldrushOpen,
  GR_ARM_PROP,
  GR_ARM_TNT,
  GR_CHECKPOINT_INTERVAL,
  GR_DOWN,
  GR_INPUT,
  GR_LEFT,
  GR_RELEASE,
  GR_RIGHT,
  GR_TAKE_EXIT,
  GR_TAKE_HATCH,
  GR_UP,
  type GoldrushState,
} from "@/lib/arcade/goldrush";
import { drawGoldrush, GOLDRUSH_BG, GOLDRUSH_PROP_ICON, GOLDRUSH_TNT_SPRITE, GOLDRUSH_WORLD_H, GOLDRUSH_WORLD_W, goldrushPlayGame, goldrushScene } from "@/lib/arcade/goldrush.renderer";
import { GOLDRUSH_REV_DEEP, GOLDRUSH_REV_DEPOT, goldrush2Score } from "@/lib/arcade/goldrush2";
import { goldrushSounds } from "@/lib/fx/gameSounds";
import { goldrushDealOf, GOLDRUSH_TIME_MS, encodeGoldrushRun, replayGoldrushRun, type GoldrushResult } from "@/lib/duel/goldrush";
import { replayGoldrush2Run, replayGoldrush3Run, type Goldrush2Result } from "@/lib/duel/goldrush2";
import type { PuzzleInstructions } from "@/lib/duel/instructions";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { GoldrushPuzzleData } from "@/lib/duel/types";
import { Goldrush2IntroExample, Goldrush2Stage } from "./goldrush2";
import type { Goldrush2State } from "@/lib/arcade/goldrush2";
import { GOLDRUSH_FINISH_MS } from "@/lib/arcade/goldrushDeep.renderer";
import { arcadeRoundEnd, scoreOutcome } from "@/lib/roundEnd/types";
import { GoldrushBox } from "./goldrushBox";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

export const GOLDRUSH_NAME = "Gold Rush";
/** A swipe this many world px from where the finger went down is a direction. */
export const GOLDRUSH_SWIPE_PX = 18;
/** How long the finishes play in the world before the reveal (ms). */
export const GOLDRUSH_WIN_HOLD_MS = 3200;
export const GOLDRUSH_LOSS_HOLD_MS = 2800;

const send = (a: number): PointerPayload => ({ k: GR_INPUT, a, b: 0, c: 0 });

/* ───────────────────────── the control band ───────────────────────── */

/** A pixel icon as SVG rects (the mockup's tool icons). */
function PixelIcon({ rows, pal, k }: { rows: readonly string[]; pal: Readonly<Record<string, string>>; k: number }) {
  const cells = useMemo(() => {
    const out: { x: number; y: number; fill: string }[] = [];
    rows.forEach((row, y) => [...row].forEach((ch, x) => ch !== "." && pal[ch] && out.push({ x, y, fill: pal[ch]! })));
    return out;
  }, [rows, pal]);
  return (
    <svg width={rows[0]!.length * k} height={rows.length * k} viewBox={`0 0 ${rows[0]!.length} ${rows.length}`} shapeRendering="crispEdges" aria-hidden="true" style={{ flex: "none", imageRendering: "pixelated" }}>
      {cells.map((c) => (
        <rect key={`${c.x},${c.y}`} x={c.x} y={c.y} width={1} height={1} fill={c.fill} />
      ))}
    </svg>
  );
}

function Chevron({ rot }: { rot: number }) {
  return (
    <svg width={22} height={22} viewBox="0 0 22 22" aria-hidden="true" style={{ transform: `rotate(${rot}deg)` }}>
      <path d="M5 14l6-6 6 6" fill="none" stroke="currentColor" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Arrow({ dir, colour }: { dir: -1 | 1; colour: string }) {
  return (
    <svg width={22} height={22} viewBox="0 0 22 22" aria-hidden="true" style={{ flex: "none" }}>
      <path d={dir < 0 ? "M14 4 7 11l7 7" : "M8 4l7 7-7 7"} fill="none" stroke={colour} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

interface BandView {
  armed: number;
  props: number;
  tnt: number;
  choice: boolean;
  deeper: boolean;
  pack: number;
  depth: number;
  held: number;
  over: boolean;
}

function bandOf(s: GoldrushState | null, held: number): BandView {
  if (!s) return { armed: 0, props: 2, tnt: 1, choice: false, deeper: true, pack: 0, depth: 0, held, over: false };
  return {
    armed: s.armed,
    props: s.props,
    tnt: s.tnt,
    choice: goldrushOpen(s) && goldrushInChamber(s) && !s.ended,
    deeper: s.cave.hatch >= 0,
    pack: s.pack,
    depth: s.depth,
    held,
    over: s.ended !== 0,
  };
}

const KEY_STYLE = {
  position: "absolute",
  width: 50,
  height: 50,
  borderRadius: 13,
  display: "grid",
  placeItems: "center",
  touchAction: "none",
} as const;

function ControlBand({ live, push, heldRef }: { live: { current: GoldrushState | null }; push: (p: PointerPayload) => void; heldRef: { current: number } }) {
  const [view, setView] = useState<BandView>(() => bandOf(live.current, 0));
  const [tall, setTall] = useState(true);
  useEffect(() => {
    const read = () => {
      const next = bandOf(live.current, heldRef.current);
      setView((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
    };
    const id = setInterval(read, 100);
    const measure = () => setTall(typeof window === "undefined" || window.innerHeight >= 760);
    measure();
    window.addEventListener("resize", measure);
    return () => {
      clearInterval(id);
      window.removeEventListener("resize", measure);
    };
  }, [live, heldRef]);

  // One finger per key: the key it went down on is held until that finger lifts.
  const fingers = useRef(new Map<number, number>());
  const down = (dir: number) => (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    fingers.current.set(e.pointerId, dir);
    heldRef.current = dir;
    push(send(dir));
  };
  const up = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!fingers.current.has(e.pointerId)) return;
    fingers.current.delete(e.pointerId);
    const still = [...fingers.current.values()].at(-1);
    heldRef.current = still ?? 0;
    push(send(still ?? GR_RELEASE));
  };
  const key = (dir: number, left: number, top: number, rot: number, label: string) => {
    const on = view.held === dir;
    const exit = view.choice && dir === GR_LEFT;
    const deeper = view.choice && view.deeper && dir === GR_RIGHT;
    return (
      <button
        type="button"
        aria-label={label}
        data-goldrush-key={dir}
        onPointerDown={down(dir)}
        onPointerUp={up}
        onPointerCancel={up}
        onContextMenu={(e) => e.preventDefault()}
        style={{
          ...KEY_STYLE,
          left,
          top,
          color: on ? "#06080f" : "#eef2ff",
          background: on ? "linear-gradient(180deg,#ffe7a8,#e2c07a)" : "linear-gradient(180deg,#2a2656,#17143a)",
          border: `${exit || deeper ? 3 : 2}px solid ${exit ? "#3dff8a" : deeper ? "#ffb547" : on ? "#fff3cf" : "rgba(255,255,255,0.26)"}`,
          boxShadow: on ? "0 1px 0 #7a5a20, 0 0 16px rgba(226,192,122,0.7)" : exit ? "0 4px 0 #05040e, 0 0 14px rgba(61,255,138,0.55)" : deeper ? "0 4px 0 #05040e, 0 0 14px rgba(255,181,71,0.55)" : "0 4px 0 #05040e, inset 0 1px 0 rgba(255,255,255,0.14)",
          transform: on ? "translateY(3px)" : undefined,
        }}
      >
        <Chevron rot={rot} />
      </button>
    );
  };
  const tool = (which: number, name: string, icon: ReactNode, n: number) => {
    const armed = view.armed === which;
    const line = which === GR_ARM_PROP ? (armed ? "armed" : "brace") : armed ? "armed" : "3×3";
    return (
      <button
        type="button"
        data-goldrush-tool={which === GR_ARM_PROP ? "prop" : "tnt"}
        aria-pressed={armed}
        aria-label={`${name}: ${n} left${armed ? ", armed" : ""}`}
        disabled={n === 0 && !armed}
        onPointerDown={(e) => {
          e.preventDefault();
          push(send(which));
        }}
        style={{
          position: "relative",
          flex: "1 1 0",
          minWidth: 0,
          height: 60,
          borderRadius: 14,
          display: "flex",
          alignItems: "center",
          gap: 7,
          padding: "0 8px",
          touchAction: "none",
          opacity: n === 0 && !armed ? 0.45 : 1,
          background: armed ? "linear-gradient(180deg,#ffd27a,#c98a3a)" : "linear-gradient(180deg,#232048,#141230)",
          border: `2px solid ${armed ? "#fff0c8" : "rgba(255,255,255,0.2)"}`,
          boxShadow: armed ? "0 2px 0 #6a4410, 0 0 18px rgba(255,190,90,0.7)" : "0 4px 0 #05040e, inset 0 1px 0 rgba(255,255,255,0.12)",
        }}
      >
        {icon}
        <span style={{ display: "flex", flexDirection: "column", minWidth: 0, textAlign: "left" }}>
          <b style={{ fontSize: 15, lineHeight: "17px", fontWeight: 900, color: armed ? "#1a0e04" : "#fff", whiteSpace: "nowrap" }}>{name}</b>
          <span style={{ fontSize: 12, lineHeight: "14px", fontWeight: 700, color: armed ? "#3a2408" : "var(--jz-text-2)", whiteSpace: "nowrap" }}>{line}</span>
        </span>
        <span style={{ position: "absolute", right: 6, top: -8, minWidth: 22, height: 22, borderRadius: 11, background: "#e2c07a", color: "#06080f", fontSize: 13, fontWeight: 900, display: "grid", placeItems: "center", padding: "0 5px", boxShadow: "0 2px 0 #7a5a20" }}>×{n}</span>
      </button>
    );
  };
  const card = (exit: boolean) => (
    <button
      type="button"
      data-goldrush-choice={exit ? "exit" : "deeper"}
      onPointerDown={(e) => {
        e.preventDefault();
        push(send(exit ? GR_TAKE_EXIT : GR_TAKE_HATCH));
      }}
      style={{ display: "flex", alignItems: "center", gap: 8, height: 48, borderRadius: 12, padding: "0 10px", background: "rgba(4,6,12,0.72)", border: `2px solid ${exit ? "#3dff8a" : "#ffb547"}`, touchAction: "none" }}
    >
      {exit ? <Arrow dir={-1} colour="#3dff8a" /> : null}
      <span style={{ display: "flex", flexDirection: "column", minWidth: 0, flex: "1 1 auto", textAlign: "left" }}>
        <b style={{ fontSize: 16, lineHeight: "18px", fontWeight: 900, color: exit ? "#3dff8a" : "#ffb547", whiteSpace: "nowrap" }}>{exit ? "Exit" : "Deeper"}</b>
        <span style={{ fontSize: 12, lineHeight: "14px", fontWeight: 700, color: "var(--jz-text-2)", whiteSpace: "nowrap" }}>{exit ? `bank ${view.pack} gems` : "gems ×1.5, more rocks"}</span>
      </span>
      {exit ? null : <Arrow dir={1} colour="#ffb547" />}
    </button>
  );
  const hint: [string, string | null, string][] =
    view.armed === GR_ARM_PROP ? [["Prop ", "armed", ": it goes in"], ["as you step off a rock's cell", null, ""]]
    : view.armed === GR_ARM_TNT ? [["TNT ", "armed", ": move to"], ["blast the 3×3 ahead", null, ""]]
    : [["Move into dirt ", "to dig", ""], ["Tap a tool, then move", null, ""]];
  return (
    <div data-goldrush-band="" className="w-full shrink-0" style={{ height: tall ? 158 : 152, padding: "0 12px", display: "flex", alignItems: "flex-end", gap: 10, opacity: view.over ? 0.5 : 1 }}>
      <div style={{ flex: "1 1 auto", minWidth: 0, display: "flex", flexDirection: "column", gap: 7, justifyContent: "center" }}>
        {view.choice ? (
          <>
            {card(true)}
            {view.deeper ? card(false) : null}
          </>
        ) : (
          <>
            <div style={{ display: "flex", gap: 8 }}>
              {tool(GR_ARM_PROP, "Prop", <PixelIcon rows={GOLDRUSH_PROP_ICON.rows} pal={GOLDRUSH_PROP_ICON.pal} k={3} />, view.props)}
              {tool(GR_ARM_TNT, "TNT", <PixelIcon rows={GOLDRUSH_TNT_SPRITE.rows} pal={GOLDRUSH_TNT_SPRITE.pal} k={3.4} />, view.tnt)}
            </div>
            {hint.map(([a, b, c], i) => (
              <div key={i} style={{ fontSize: 13, lineHeight: "16px", fontWeight: 700, color: "rgba(255,255,255,0.88)", whiteSpace: "nowrap" }}>
                {a}
                {b ? <b style={{ color: "var(--jz-gold)", fontWeight: 800 }}>{b}</b> : null}
                {c}
              </div>
            ))}
          </>
        )}
      </div>
      <div style={{ position: "relative", flex: "none", width: 150, height: 150 }}>
        <div aria-hidden="true" style={{ position: "absolute", left: 52, top: 52, width: 46, height: 46, borderRadius: "50%", background: "radial-gradient(circle at 40% 35%,#3a3478,#120f2c)", border: "2px solid rgba(61,230,255,0.35)" }} />
        {key(GR_UP, 50, 0, 0, "Up")}
        {key(GR_DOWN, 50, 100, 180, "Down")}
        {key(GR_LEFT, 0, 50, -90, "Left")}
        {key(GR_RIGHT, 100, 50, 90, "Right")}
      </div>
    </div>
  );
}

/* ───────────────────────── the stage ───────────────────────── */

const KEY_DIRS: Record<string, number> = {
  ArrowUp: GR_UP, w: GR_UP, W: GR_UP,
  ArrowRight: GR_RIGHT, d: GR_RIGHT, D: GR_RIGHT,
  ArrowDown: GR_DOWN, s: GR_DOWN, S: GR_DOWN,
  ArrowLeft: GR_LEFT, a: GR_LEFT, A: GR_LEFT,
};

function GoldrushStage(props: PuzzleStageProps) {
  const data = goldrushDealOf(props.puzzle);
  if (data?.goldrushRev === GOLDRUSH_REV_DEPOT || data?.goldrushRev === GOLDRUSH_REV_DEEP) return <Goldrush2Stage data={data} stage={props} />;
  return <GoldrushStage1 {...props} />;
}

function GoldrushStage1({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data = goldrushDealOf(puzzle);
  const level = data?.level ?? null;
  // The latest state, read by the control band (display only; the stage's own loop owns the run).
  const live = useRef<GoldrushState | null>(null);
  const held = useRef(0);
  const game = useMemo(() => {
    const g = goldrushPlayGame(level);
    return {
      ...g,
      init: (seed: number) => {
        const s = g.init(seed);
        live.current = s;
        return s;
      },
      step: (s: GoldrushState, input: ArcadeInputEvent | null) => {
        const n = g.step(s, input);
        live.current = n;
        return n;
      },
    };
  }, [level]);
  const swipe = useRef<{ x: number; y: number; dir: number } | null>(null);
  const keysHeld = useRef<string[]>([]);

  return (
    <ArcadeCanvasStage
      diagKey="goldrush"
      label={`${GOLDRUSH_NAME}: hold the pad to dig through the cave; Prop and TNT are the tools; climb out with the gems`}
      background={GOLDRUSH_BG}
      fitWorld
      renderAtCanvasSize
      scene={goldrushScene}
      sounds={goldrushSounds}
      endHoldMs={(state: GoldrushState) => (state.ended === 1 ? GOLDRUSH_WIN_HOLD_MS : state.ended === 2 ? GOLDRUSH_LOSS_HOLD_MS : 0)}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={GOLDRUSH_WORLD_W}
      worldH={GOLDRUSH_WORLD_H}
      game={game}
      checkpoint={goldrushCheckpoint}
      interval={GR_CHECKPOINT_INTERVAL}
      encodeRun={encodeGoldrushRun}
      inputKind={GR_INPUT}
      discrete
      pointer={(kind, x, y) => {
        if (kind === "down") {
          swipe.current = { x, y, dir: 0 };
          return null;
        }
        const sw = swipe.current;
        if (!sw) return null;
        if (kind === "up") {
          swipe.current = null;
          held.current = 0;
          return sw.dir ? send(GR_RELEASE) : null;
        }
        const dx = x - sw.x;
        const dy = y - sw.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < GOLDRUSH_SWIPE_PX) return null;
        const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? GR_RIGHT : GR_LEFT) : dy > 0 ? GR_DOWN : GR_UP;
        // A new direction from where the turn was made, so a finger can steer round corners.
        swipe.current = { x, y, dir };
        if (dir === sw.dir) return null;
        held.current = dir;
        return send(dir);
      }}
      keys={(kind, key, push, _state, event) => {
        const dir = KEY_DIRS[key];
        if (dir) {
          if (kind === "down") {
            if (event.repeat) return true;
            keysHeld.current = [...keysHeld.current.filter((k) => KEY_DIRS[k] !== dir), key];
            held.current = dir;
            push(send(dir));
          } else {
            keysHeld.current = keysHeld.current.filter((k) => KEY_DIRS[k] !== dir);
            const still = keysHeld.current.at(-1);
            held.current = still ? KEY_DIRS[still]! : 0;
            push(send(still ? KEY_DIRS[still]! : GR_RELEASE));
          }
          return true;
        }
        const tool = key === "p" || key === "P" ? GR_ARM_PROP : key === "t" || key === "T" ? GR_ARM_TNT : key === "e" || key === "E" ? GR_TAKE_EXIT : key === "r" || key === "R" ? GR_TAKE_HATCH : 0;
        if (!tool) return false;
        if (kind === "down" && !event.repeat) push(send(tool));
        return true;
      }}
      footer={(push) => <ControlBand live={live} push={push} heldRef={held} />}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/** The reveal's headline for a replayed run. */
export function goldrushLine(r: Pick<GoldrushResult, "escaped" | "gemsOut" | "pack" | "reached" | "why">): string {
  if (r.escaped) return `Out with ${r.gemsOut} gem${r.gemsOut === 1 ? "" : "s"} from depth ${r.reached}`;
  const how = r.why === 1 ? "Crushed" : r.why === 3 ? "The lamp went out" : r.why === 2 ? "Out of lives" : "Out of time";
  return `${how} at depth ${r.reached}${r.pack ? `: a pack of ${r.pack} lost` : ""}`;
}

/** goldrushRev 2's and 3's: the value banked and what was lost with it. */
export function goldrush2Line(r: Pick<Goldrush2Result, "banked" | "trips" | "aboard" | "lostValue">): string {
  const gone = r.aboard + r.lostValue;
  return `${r.banked} banked in ${r.trips} ${r.trips === 1 ? "trip" : "trips"}${gone ? `, ${gone} lost on the way` : ""}`;
}

function GoldrushReveal({ puzzle, myAnswer }: Pick<PuzzleRevealProps, "puzzle" | "myAnswer">) {
  const data = goldrushDealOf(puzzle);
  if (!data || !myAnswer) return null;
  const depot = data.goldrushRev === GOLDRUSH_REV_DEEP ? replayGoldrush3Run : data.goldrushRev === GOLDRUSH_REV_DEPOT ? replayGoldrush2Run : null;
  if (depot) {
    const run = depot(data.seed, myAnswer, data.level ?? null);
    return (
      <div className="grid w-full grid-cols-3 text-center text-sm font-semibold tabular-nums">
        <span>Banked<br />{run.banked}</span>
        <span>Still aboard<br />{run.aboard}</span>
        <span>Lost in transit<br />{run.lostValue}</span>
      </div>
    );
  }
  const line = goldrushLine(replayGoldrushRun(data.seed, myAnswer, data.level ?? null));
  return <p className="text-center text-sm font-bold" style={{ color: "var(--jz-text-2)" }}>{line}</p>;
}

/**
 * Everything a PuzzleDefinition needs but key, category and generate (`generateGoldrush(roomSeed, level)` from
 * src/lib/duel/goldrush.server.ts). `timeLimitMs` is the round's clock (the 90 s run + 3 s).
 */
export const goldrushPuzzleParts = {
  name: GOLDRUSH_NAME,
  timeLimitMs: GOLDRUSH_TIME_MS,
  revealMs: 6_000,
  /** Graded by the server's replay, never by the phone. */
  check: () => false,
  revealHeading: "Your run",
  instructions: {
    goal: "Bring the most valuable haul back to the depot before time runs out.",
    how: [
      { action: "Flick anywhere", detail: "to dig one tile that way; keep your finger down to keep going. Deeper layers dig slower, open tunnels are quicker." },
      { action: "Gems", detail: "are worth 2, 6, 15 or 30, more the deeper they lie. They score only once you drive back to the depot." },
      { action: "TNT", detail: "goes off three seconds after you tap, and clears soil and rock one tile each way. Get out of the square." },
      { action: "Rocks", detail: "shake when nothing holds them up, then fall. One landing on you destroys the digger." },
    ],
    score: "Banked: a point for every point of gem value you bring back to the depot, up to 200. Total 200.",
  } satisfies PuzzleInstructions,
  IntroExample: Goldrush2IntroExample,
  Stage: GoldrushStage,
  Reveal: GoldrushReveal,
  RunPicture: GoldrushReveal,
};

export { GoldrushStage, GoldrushReveal, Goldrush2IntroExample };

/** The round end of the signed December 2026 pictures (docs/build-dec-2026/README.md): 150 or more banked wins. Display only; older deals keep their own end. */
export const goldrushRoundEnd = arcadeRoundEnd<Goldrush2State>({
  outcome: (s) => (s.rev === GOLDRUSH_REV_DEEP ? scoreOutcome(goldrush2Score(s)) : null),
  finishMs: { win: GOLDRUSH_FINISH_MS, loss: GOLDRUSH_FINISH_MS },
  marquee: true,
  // The signed result lines, where the load stored as still aboard bears them out; else the reveal's own line.
  line: ({ extra, score }) =>
    typeof extra["aboard"] !== "number" ? null
    : score >= 150 ? (extra["aboard"] === 0 ? "Last haul banked" : null)
    : extra["aboard"] > 0 ? "Cargo lost at zero" : null,
  Box: GoldrushBox,
});

/** The seed is dealt on the server from the level's proved list; every run is replayed there for scoring. */
export const goldrushPuzzle: PuzzleDefinition = {
  key: "goldrush",
  category: "arcade",
  ...goldrushPuzzleParts,
  name: gameDisplayName("goldrush"),
  generate: () => ({ type: "goldrush", seed: 1, goldrushRev: 3 }) satisfies GoldrushPuzzleData,
  roundEnd: goldrushRoundEnd,
};
