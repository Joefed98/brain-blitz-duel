import { withArcadeFx } from "@/lib/arcade/arcadeFx.renderer";
import { useGameLookRef } from "@/lib/skins/equipped";
import { lookKey } from "@/lib/arcade/skins/look";
import { useDesktopPresentation } from "@/lib/desktopPresentation";
import { setArcadeTextTurn } from "@/lib/arcade/arcadeFx.renderer";
import { POOL_FX, POOL_FX_V6 } from "@/lib/arcade/sportsFx.renderer";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { devWarp } from "@/lib/arcade/devWarp";
import { POOL_PRESENT, drawPoolPowerBarV6, drawPoolV6, poolV6HoldMs, poolV6Reset } from "@/lib/arcade/poolV6.renderer";

import { finishPlaqueHoldMs } from "@/lib/arcade/finishPlaque.renderer";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import type { ArcadeGame, ArcadeInputEvent } from "@/lib/arcade/engine";
import {
  poolCheckpoint,
  poolGameFor,
  poolIsSpot,
  poolLevelOf,
  POOL_LEVEL_BLACK_AT,
  POOL_SPOTS,
  POOL_LEVEL_FOUL,
  poolFoulPts,
  poolPenalty,
  poolPreviewFor,
  poolRevOf,
  poolShot2,
  poolShotC,
  poolSpinClamp,
  poolSpinCode,
  poolStdParts,
  POOL_AIM,
  POOL_BLACK,
  POOL_CB,
  POOL_CL,
  POOL_CR,
  POOL_CT,
  POOL_CUE,
  POOL_H,
  POOL_INPUT_SHOT,
  POOL_REV,
  POOL_REV_AGREED,
  POOL_REV_CUE,
  POOL_V8_TRIAL,
  POOL_REV_ZONES,
  POOL_RUN_TICKS_V4,
  poolSetName,
  POOL_SET_SPOTS,
  POOL_SPIN_SAFE,
  POOL_W,
  type PoolState,
} from "@/lib/arcade/pool";
import { drawPool, drawPoolBallAt, drawPoolCueStick, drawPoolFinish, drawPoolHud, poolShowsFinish, drawPoolPowerPanel, poolSceneFor, POOL_BG, type PoolAim } from "@/lib/arcade/pool.renderer";
import { paintPoolHallTable } from "@/lib/arcade/poolHall.renderer";
import { SPORTS_CHECKPOINT_INTERVAL } from "@/lib/arcade/sportsKit";
import { preloadSportsSprites } from "@/lib/arcade/sportsSprites";
import { poolSounds } from "@/lib/fx/gameSounds";
import { encodePoolRun, replayPoolRun } from "@/lib/duel/pool";
import { usePoolCue } from "@/puzzles/poolCueStage";
import { poolKey } from "@/lib/gameFrame/stageKeys";
import type { PoolPuzzleData } from "@/lib/duel/types";

import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import type { StoredRun } from "@/lib/roundEnd/storedRun";
import { POOL_FINISH_MS, poolEndCause } from "@/lib/arcade/poolEnd";
import { PoolBox } from "@/puzzles/poolBox";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

/** A pull shorter than this share of the meter is a cancel. */
const MIN_PULL = 0.04;
/** Aim rotation (world px): within this of the ball a drag turns the cue one-for-one; further out, finer. */
const FINE_FROM = 110;
const FINE_MIN = 0.3;
/** A touch nearer the ball than this does not turn the cue (the angle there is unsteady). */
const DEAD_R = 12;
/** A tap (moved less than this, world px, and quicker than TAP_MS) points the cue straight at the tapped spot. */
const TAP_MOVE = 6;
const TAP_MS = 300;

interface Spin {
  /** Side (right +) and top (+) or back (−), each −100…100 inside the safe circle. */
  x: number;
  y: number;
}

/**
 * Fixed intro still (the Sports overhaul: concept C): the walnut table with brass pockets on the green felt, the cue
 * behind the cue ball lined up through the ghost ball, the black dimmed with its lock (not yet: pot your seven first),
 * pulled back, and under it the gauge and the tip's spot.
 */
/** The intro's still: the table on its side (CSS px). */
const POOL_INTRO = { w: 216, h: 122 } as const;
function paintPoolIntro(c: HTMLCanvasElement): void {
  const ctx = c.getContext("2d");
  if (!ctx) return;
  const pad = 30;
  const k = c.width / (POOL_CB - POOL_CT + pad * 2);
  ctx.setTransform(0, k, -k, 0, (POOL_CB + pad) * k, (c.height - (POOL_CR - POOL_CL) * k) / 2 - POOL_CL * k);
  paintPoolHallTable(ctx);
  // World px: the white to the left-hand red, the red to the corner; the cue behind the white.
  const white = { x: 262, y: 600 };
  const ghost = { x: 118, y: 262 };
  const red = { x: 106, y: 234 };
  const pocket = { x: POOL_CL + 4, y: POOL_CT + 4 };
  const line = (from: { x: number; y: number }, to: { x: number; y: number }, colour: string) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
  };
  line(white, ghost, "#FFFFFF");
  line(red, pocket, "#F2C75C");
  const d = Math.hypot(ghost.x - white.x, ghost.y - white.y);
  drawPoolCueStick(ctx, white.x, white.y, (ghost.x - white.x) / d, (ghost.y - white.y) / d, 0.4);
  for (const [id, at] of [
    [3, red],
    [10, { x: 290, y: 330 }],
    [13, { x: 230, y: 150 }],
    [POOL_BLACK, { x: 180, y: 470 }],
    [POOL_CUE, white],
  ] as const)
    drawPoolBallAt(ctx, id, at.x, at.y, 17);
}

function IntroExample() {
  // Today's table (poolRev 9's), painted by the game's own renderer, turned on its side as the reveal shows it.
  const table = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    preloadSportsSprites("pool", ["table"]);
    const c = table.current;
    if (c) paintPoolIntro(c);
  }, []);
  const segs = Array.from({ length: 12 }, (_, i) => i);
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <canvas ref={table} width={POOL_INTRO.w * 3} height={POOL_INTRO.h * 3} aria-hidden="true" style={{ width: POOL_INTRO.w, height: POOL_INTRO.h }} />
      {/* poolRev 9: the gauge the pull fills, and the cue ball the tip's spot is set on. */}
      <svg viewBox="0 0 196 34" width={196} height={34} aria-hidden="true">
        <rect x={34} y={9} width={82} height={16} rx={8} fill="#120C0A" stroke="#C99A4E" />
        {segs.map((k) => (
          <rect key={k} x={41 + k * 5.8} y={12.5} width={3.6} height={9} rx={1} fill="#F2C75C" opacity={k < 7 ? 1 : 0.22} />
        ))}
        <circle cx={146} cy={17} r={15} fill="#F6EFDD" stroke="#B98A4A" />
        <path d="M146 6v22M135 17h22" stroke="rgba(0,0,0,0.14)" />
        <circle cx={150} cy={11} r={2.8} fill="#D8262C" />
      </svg>
    </div>
  );
}

/** The large cue ball: place the tip's contact (the red dot) anywhere inside the safe circle. */
function SpinPicker({ value, onChange, onClose }: { value: Spin; onChange: (s: Spin) => void; onClose: () => void }) {
  const face = useRef<SVGSVGElement | null>(null);
  const dragging = useRef<number | null>(null);
  // The ball's radius in the 240 viewBox, and the safe circle inside it.
  const BALL = 110;
  const SAFE = 82;
  const place = (clientX: number, clientY: number) => {
    const box = face.current?.getBoundingClientRect();
    if (!box || box.width <= 0) return;
    const fx = ((clientX - box.left) / box.width) * 240 - 120;
    const fy = ((clientY - box.top) / box.height) * 240 - 120;
    const p = poolSpinClamp(Math.round((fx / SAFE) * POOL_SPIN_SAFE), Math.round((-fy / SAFE) * POOL_SPIN_SAFE));
    onChange(p);
  };
  const dotX = 120 + (value.x / POOL_SPIN_SAFE) * SAFE;
  const dotY = 120 - (value.y / POOL_SPIN_SAFE) * SAFE;
  const words = [value.y > 8 ? "top" : value.y < -8 ? "back" : "", Math.abs(value.x) > 8 ? `${value.x > 0 ? "right" : "left"} side` : ""].filter(Boolean).join(" and ");
  const label = words ? words[0]!.toUpperCase() + words.slice(1) : "Centre";
  const node = (
    <div
      data-pool-spin-picker
      role="dialog"
      aria-label="Spin"
      className="fixed inset-0 z-50 flex touch-none select-none flex-col items-center justify-center gap-4 bg-black/75 px-4"
      style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom))", paddingTop: "max(16px, env(safe-area-inset-top))" }}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <p className="text-center text-[15px] font-bold text-[#F3F1EC]">Spin: {label}</p>
      <svg
        ref={face}
        viewBox="0 0 240 240"
        className="h-auto w-[min(72vw,280px)]"
        style={{ touchAction: "none" }}
        aria-label="Place the dot where the cue strikes the ball"
        onPointerDown={(event) => {
          event.preventDefault();
          dragging.current = event.pointerId;
          event.currentTarget.setPointerCapture(event.pointerId);
          place(event.clientX, event.clientY);
        }}
        onPointerMove={(event) => {
          if (dragging.current === event.pointerId) place(event.clientX, event.clientY);
        }}
        onPointerUp={(event) => {
          if (dragging.current === event.pointerId) dragging.current = null;
        }}
        onPointerCancel={() => {
          dragging.current = null;
        }}
      >
        <defs>
          <radialGradient id="pool-spin-big" cx="38%" cy="32%" r="72%">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="0.55" stopColor="#ECE8DD" />
            <stop offset="1" stopColor="#8F8A7E" />
          </radialGradient>
        </defs>
        <circle cx={120} cy={124} r={BALL} fill="rgba(0,0,0,0.45)" />
        <circle cx={120} cy={120} r={BALL} fill="url(#pool-spin-big)" />
        <circle cx={120} cy={120} r={SAFE} fill="none" stroke="rgba(0,0,0,0.28)" strokeWidth={1.5} strokeDasharray="5 5" />
        <line x1={120} y1={120 - SAFE} x2={120} y2={120 + SAFE} stroke="rgba(0,0,0,0.14)" />
        <line x1={120 - SAFE} y1={120} x2={120 + SAFE} y2={120} stroke="rgba(0,0,0,0.14)" />
        <circle cx={dotX} cy={dotY} r={11} fill="#D22B2B" stroke="#FFFFFF" strokeWidth={2} />
      </svg>
      <p className="text-center text-[13px] font-semibold text-[#BDBDCC]">Top follows through, back draws back, side bends off the cushions.</p>
      <div className="flex gap-3">
        <button type="button" className="press h-12 min-w-[112px] rounded-xl border border-white/15 bg-[#16161C] px-4 text-[15px] font-bold text-[#F3F1EC]" onClick={() => onChange({ x: 0, y: 0 })}>
          Centre
        </button>
        <button type="button" className="press h-12 min-w-[112px] rounded-xl border border-white/25 bg-[#24242C] px-4 text-[15px] font-bold text-[#F3F1EC]" onClick={onClose}>
          Done
        </button>
      </div>
    </div>
  );
  return typeof document !== "undefined" ? createPortal(node, document.body) : node;
}

/** The angle (radians) from the cue ball to the nearest ball still to play, or null. */
function defaultAim(s: PoolState): number | null {
  const cue = s.balls.find((b) => b.id === POOL_CUE && !b.down);
  if (!cue) return null;
  const spotsUp = s.balls.some((b) => !b.down && poolIsSpot(b.id));
  let best: number | null = null;
  let bestD = Infinity;
  for (const b of s.balls) {
    if (b.down || (spotsUp ? !poolIsSpot(b.id) : b.id !== POOL_BLACK)) continue;
    const dx = (b.x - cue.x) / 256;
    const dy = (b.y - cue.y) / 256;
    const d = Math.hypot(dx, dy);
    if (d < bestD) {
      bestD = d;
      best = Math.atan2(dy, dx);
    }
  }
  return best;
}

const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: PoolPuzzleData | null = puzzle.type === "pool" ? puzzle : null;
  const rev = poolRevOf(data?.poolRev);
  // The level's aim preview (stage 3 of the Sports overhaul; display only): Easy long, Hard short, Expert the ghost ball.
  // poolRev 6 (the signed Sports redesign): Easy long, every other level the line to the first ball and its ghost ball.
  const preview = poolPreviewFor(rev, poolLevelOf((data as { level?: unknown } | null)?.level) ?? "normal");
  const v6 = rev >= POOL_REV_ZONES;
  // poolRev 9: the one cue action, from behind the white or from above (poolCueStage.tsx).
  const v9 = rev >= POOL_REV_CUE;
  useEffect(() => {
    if (!v6) return;
    poolV6Reset();
    return () => {
      poolV6Reset();
      POOL_PRESENT.aimFor = null;
    };
  }, [v6, data?.seed]);
  /** The cue's angle round the ball for the shot it was set on (presentation until a shot is sent). */
  const aim = useRef<{ shots: number; angle: number } | null>(null);
  const drag = useRef<{ angle: number; x: number; y: number; moved: number; at: number } | null>(null);
  const pull = useRef(0);
  const [spin, setSpin] = useState<Spin>({ x: 0, y: 0 });
  const spinRef = useRef<Spin>(spin);
  spinRef.current = spin;
  const [picking, setPicking] = useState(false);
  const last = useRef<PoolState | null>(null);
  const panel = useRef<HTMLCanvasElement | null>(null);
  const pullStart = useRef<{ id: number; x: number } | null>(null);
  useEffect(() => {
    preloadSportsSprites("pool", ["table"]);
  }, []);

  /** The cue's angle this shot: the player's, else straight at the nearest ball still to play. */
  const currentAngle = (s: PoolState): number | null => {
    if (aim.current && aim.current.shots === s.shots) return aim.current.angle;
    const a = defaultAim(s);
    if (a !== null) aim.current = { shots: s.shots, angle: a };
    return a;
  };

  const rig = usePoolCue({
    on: v9,
    state: () => last.current,
    ready: () => ready(),
    angle: (s) => currentAngle(s),
    setAngle: (s, angle) => {
      aim.current = { shots: s.shots, angle };
    },
    keyPull: pull,
    tip: spin,
    setTip: setSpin,
    shoot: (angle, power) => {
      const payload = shotPayload(angle, power);
      // The tip goes back to the middle for the next shot.
      setSpin({ x: 0, y: 0 });
      return payload;
    },
  });

  /**
   * poolRev 6: the aim to draw for a state (the cue's angle, the pull, the spin and the level's preview), noting the state
   * for the controls. The 2D draw calls it; the 3D view, which draws without the game's draw, calls it through
   * POOL_PRESENT.aimFor.
   */
  const v6Aim = (s: PoolState): PoolAim | null => {
    last.current = s;
    const a = s.phase === POOL_AIM && !s.over ? currentAngle(s) : null;
    const sp = spinRef.current;
    const held = v9 ? rig.pull() : { power: pull.current };
    const view: PoolAim | null = a !== null ? { dx: Math.cos(a), dy: Math.sin(a), ...held, spinX: sp.x, spinY: sp.y, ...(preview !== "normal" ? { preview } : {}) } : null;
    POOL_PRESENT.aim = view;
    return view;
  };
  if (v6) POOL_PRESENT.aimFor = v6Aim;

  // The player's own equipped skin and world theme (wave 2; display only, src/lib/skins/equipped.ts).
  const [look, lookRef] = useGameLookRef("pool");
  const scene = useMemo(() => poolSceneFor(look, rev), [look, rev]);
  const turnedRef = useRef(false);
  turnedRef.current = useDesktopPresentation().rotate;
  // The sim, with a draw that paints the table, the cue and the aim the player is lining up (presentation only).
  const game = useMemo<ArcadeGame<PoolState, ArcadeInputEvent | null>>(() => {
    // devWarp: development only (review shots, scripts/shots/pool-v6-shots.ts); production plays the game as is.
    const base = devWarp("pool", poolGameFor(data?.poolRev, undefined, (data as { level?: unknown } | undefined)?.level));
    if ((data?.poolRev ?? 1) >= POOL_REV_ZONES)
      return {
        ...base,
        // poolRev 6 in 2D (the 3D view off, or the software tier): the table from above with the zone and the signed HUD.
        // The 3D view (src/lib/three/games/pool3d.ts) reads the same aim from POOL_PRESENT and draws the same HUD.
        draw: (ctx, s) => {
          const view = v6Aim(s);
          const turned = turnedRef.current;
          setArcadeTextTurn(turned ? -Math.PI / 2 : 0);
          withArcadeFx(POOL_FX_V6, (c, st: PoolState) => drawPoolV6(c, st, view, performance.now(), lookRef.current, turned))(ctx, s, { width: POOL_W, height: POOL_H });
          setArcadeTextTurn(0);
        },
      };
    return {
      ...base,
      draw: (ctx, s) => {
        last.current = s;
        const a = s.phase === POOL_AIM && !s.over ? currentAngle(s) : null;
        const sp = spinRef.current;
        const view: PoolAim | null = a !== null ? { dx: Math.cos(a), dy: Math.sin(a), power: pull.current, spinX: sp.x, spinY: sp.y, ...(preview !== "normal" ? { preview } : {}) } : null;
        // The desktop rotate mode turns the table (desktopModes.ts): its numbers and pop-ups are drawn turned back
        // so they read upright, and its HUD chips go on the upright strip (`hud` below), never on the turned table.
        const turned = turnedRef.current;
        setArcadeTextTurn(turned ? -Math.PI / 2 : 0);
        withArcadeFx(POOL_FX, (c, st: PoolState) => drawPool(c, st, view, turned, lookRef.current))(ctx, s, { width: POOL_W, height: POOL_H });
        setArcadeTextTurn(0);
        if (poolShowsFinish(s)) drawPoolFinish(ctx, s, turned);
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.poolRev, (data as { level?: unknown } | undefined)?.level]);

  const paintPanel = () => {
    const node = panel.current;
    if (!node) return;
    const box = node.getBoundingClientRect();
    const ratio = Math.min(2, typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1);
    const w = Math.max(1, Math.round(box.width));
    const h = Math.max(1, Math.round(box.height));
    if (node.width !== Math.round(w * ratio) || node.height !== Math.round(h * ratio)) {
      node.width = Math.round(w * ratio);
      node.height = Math.round(h * ratio);
    }
    const ctx = node.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (v6) drawPoolPowerBarV6(ctx, w, h, pull.current);
    else drawPoolPowerPanel(ctx, w, h, pull.current);
  };

  useEffect(() => {
    paintPanel();
    const node = panel.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => paintPanel());
    ro.observe(node);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ready = () => {
    const s = last.current;
    return !locked && s !== null && !s.over && s.phase === POOL_AIM;
  };

  /**
   * The shot's payload on the round's revision: poolRev 2 and 3 send the dot as it is; poolRev 1 its nearest of 5 × 5.
   * The aim goes at the input's full reach (±4096, about a hundredth of a degree), so the shot leaves on the line drawn.
   */
  const shotPayload = (angle: number, power: number): PointerPayload => {
    const a = Math.round(Math.cos(angle) * 4096);
    const b = Math.round(Math.sin(angle) * 4096);
    const p = Math.max(1, Math.round(power * 1000));
    const sp = spinRef.current;
    if (rev >= 2) return { k: POOL_INPUT_SHOT, a, b, ...poolShot2(p, sp.x, sp.y) };
    return { k: POOL_INPUT_SHOT, a, b, c: poolShotC(p, poolSpinCode(Math.round(sp.y / 50), Math.round(sp.x / 50))) };
  };

  const footer = (send: (payload: PointerPayload) => void) => v9 ? rig.footer() : (
    <div data-home-bar-clear="32" data-game-controls="power" className="flex h-[76px] w-full shrink-0 touch-none select-none items-stretch gap-3 px-1">
      <canvas role="img"
        ref={panel}
        className="h-full min-w-0 flex-1"
        style={{ touchAction: "none" }}
        aria-label={v6 ? "Power: drag along the bar, let go to shoot" : "Power: pull the cue back to the left, let go to shoot"}
        onPointerDown={(event) => {
          event.preventDefault();
          if (!ready()) return;
          pullStart.current = { id: event.pointerId, x: event.clientX };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const start = pullStart.current;
          if (!start || start.id !== event.pointerId) return;
          const width = event.currentTarget.getBoundingClientRect().width * 0.85;
          // poolRev 6's slim bar fills left to right: a drag either way along it sets the power (poolRev 5: to the left).
          const dx = v6 ? Math.abs(event.clientX - start.x) : start.x - event.clientX;
          pull.current = Math.max(0, Math.min(1, dx / Math.max(40, width)));
          paintPanel();
        }}
        onPointerUp={(event) => {
          const start = pullStart.current;
          if (!start || start.id !== event.pointerId) return;
          pullStart.current = null;
          const power = pull.current;
          pull.current = 0;
          paintPanel();
          const s = last.current;
          if (!s || power < MIN_PULL || !ready()) return;
          const angle = currentAngle(s);
          if (angle === null) return;
          send(shotPayload(angle, power));
        }}
        onPointerCancel={() => {
          pullStart.current = null;
          pull.current = 0;
          paintPanel();
        }}
      />
      <button
        type="button"
        data-pool-spin
        aria-label={`Spin: ${spin.x === 0 && spin.y === 0 ? "centre" : "set"}`}
        className={v6 ? "press flex h-[64px] w-[64px] shrink-0 items-center justify-center self-center rounded-full" : "press flex h-[64px] w-[64px] shrink-0 items-center justify-center self-center rounded-full border border-white/15 bg-[#0E0E12]"}
        onClick={() => setPicking(true)}
      >
        {v6 ? (
          // poolRev 6 (the signed mockup): the cue ball itself, 58 px, the red dot ringed in white where the tip strikes.
          <svg viewBox="0 0 58 58" width={58} height={58} aria-hidden="true">
            <defs>
              <radialGradient id="pool-spin-ball-v6" cx="38%" cy="32%" r="72%">
                <stop offset="0" stopColor="#FFFFFF" />
                <stop offset="0.6" stopColor="#E4DFD2" />
                <stop offset="1" stopColor="#B9B2A2" />
              </radialGradient>
            </defs>
            <circle cx={29} cy={31} r={28} fill="rgba(0,0,0,0.35)" />
            <circle cx={29} cy={29} r={28} fill="url(#pool-spin-ball-v6)" />
            <circle cx={29 + (spin.x / POOL_SPIN_SAFE) * 17} cy={29 - (spin.y / POOL_SPIN_SAFE) * 17} r={6} fill="#D8262C" stroke="rgba(255,255,255,0.8)" strokeWidth={2} />
          </svg>
        ) : (
        <svg viewBox="0 0 40 40" width={44} height={44} aria-hidden="true">
          <defs>
            <radialGradient id="pool-spin-ball" cx="38%" cy="34%" r="70%">
              <stop offset="0" stopColor="#FFFFFF" />
              <stop offset="0.6" stopColor="#E9E5DA" />
              <stop offset="1" stopColor="#9F9A8E" />
            </radialGradient>
          </defs>
          <circle cx={20} cy={20} r={17} fill="url(#pool-spin-ball)" />
          <line x1={20} y1={6} x2={20} y2={34} stroke="rgba(0,0,0,0.12)" />
          <line x1={6} y1={20} x2={34} y2={20} stroke="rgba(0,0,0,0.12)" />
          <circle cx={20 + (spin.x / POOL_SPIN_SAFE) * 11} cy={20 - (spin.y / POOL_SPIN_SAFE) * 11} r={4} fill="#D22B2B" />
        </svg>
        )}
      </button>
    </div>
  );

  return (
    <div ref={rig.root} data-stage-column="2" className={v9 ? "flex min-h-0 w-full flex-1 flex-col" : "flex min-h-0 w-full flex-1 flex-col gap-2"}>
      <ArcadeCanvasStage
        diagKey="pool"
        label={gameDisplayName("pool")}
        background={POOL_BG}
        fitWorld
        scene={scene}
        sceneKey={() => lookKey(lookRef.current)}
        hud={{ height: 32, worldW: POOL_W, draw: (ctx, s) => drawPoolHud(ctx, s, lookRef.current) }}
        seed={data?.seed ?? 1}
        enabled={data !== null}
        locked={locked}
        worldW={POOL_W}
        worldH={POOL_H}
        game={game}
        view3d={v6 ? "pool" : undefined}
        look3d={lookRef}
        overlayBelowWorld={v6}
        wholeSlot={v9}
        {...(v9 ? { secondPointer: rig.second, cancelPointer: rig.cancel, discreteTick: rig.tick, overlay: rig.overlay } : {})}
        endHoldMs={(s) => (v6 ? poolV6HoldMs(s as PoolState) : finishPlaqueHoldMs("pool"))}
        sounds={poolSounds}
        checkpoint={poolCheckpoint}
        interval={SPORTS_CHECKPOINT_INTERVAL}
        encodeRun={encodePoolRun}
        discrete
        inputKind={POOL_INPUT_SHOT}
        pointer={(kind, x, y, stamp) => {
          if (v9) return rig.pointer(kind, x, y, stamp);
          // Dragging anywhere on the table turns the cue round the cue ball by the finger's own turn round it, scaled
          // down further out (finer); a quick tap points it straight at the tapped spot. Nothing is sent. The angle is
          // a continuous float (no step, no rounding) and turns from the first pixel of a drag (1 Nov 2026: it used to
          // wait for 6 px, so a slow drag's start was lost and the cue jumped into motion); the mouse takes the same path.
          const s = last.current;
          if (!s || s.phase !== POOL_AIM || s.over) {
            drag.current = null;
            return null;
          }
          // poolRev 6 in 3D: the finger's point on the screen taken back to the table through the camera.
          if (v6 && POOL_PRESENT.three && POOL_PRESENT.toSim) {
            const q = POOL_PRESENT.toSim(x, y);
            if (!q) return null;
            x = q.x;
            y = q.y;
          }
          const cue = s.balls.find((b) => b.id === POOL_CUE && !b.down);
          if (!cue) return null;
          const dx = x - cue.x / 256;
          const dy = y - cue.y / 256;
          const dist = Math.hypot(dx, dy);
          const at = Math.atan2(dy, dx);
          const now = typeof performance !== "undefined" ? performance.now() : 0;
          if (kind === "down") {
            drag.current = { angle: at, x, y, moved: 0, at: now };
            currentAngle(s);
            return null;
          }
          const d = drag.current;
          if (!d) return null;
          d.moved += Math.hypot(x - d.x, y - d.y);
          d.x = x;
          d.y = y;
          if (kind === "move") {
            const base = currentAngle(s);
            if (base !== null && dist > DEAD_R) {
              const gain = Math.max(FINE_MIN, Math.min(1, FINE_FROM / dist));
              aim.current = { shots: s.shots, angle: wrapAngle(base + wrapAngle(at - d.angle) * gain) };
            }
            d.angle = at;
            return null;
          }
          // Up: a tap points the cue at the spot.
          if (d.moved < TAP_MOVE && now - d.at < TAP_MS && dist > DEAD_R) aim.current = { shots: s.shots, angle: at };
          drag.current = null;
          return null;
        }}
        footer={footer}
        keys={(kind, key, send, s, event) => v9 && key.toLowerCase() === "v" ? (kind === "down" && !event.repeat && rig.toggleView(), true) : ready() && poolKey(kind, key, event.shiftKey, { angle: () => currentAngle(s), setAngle: (angle) => { aim.current = { shots: s.shots, angle }; }, pull, repaint: paintPanel, spin: () => spinRef.current, setSpin, shoot: (angle, power) => { send(shotPayload(angle, power)); if (v9) setSpin({ x: 0, y: 0 }); }, minPull: MIN_PULL })}
        onSubmit={(answer) => onSubmit(answer)}
        onDraftAnswer={onDraftAnswer}
      />
      {picking ? <SpinPicker value={spin} onChange={setSpin} onClose={() => setPicking(false)} /> : null}
    </div>
  );
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "pool") return null;
  const result = replayPoolRun(puzzle.seed, myAnswer ?? "", puzzle.poolRev, (puzzle as { level?: unknown }).level);
  const parts = poolStdParts(result.state);
  const lines = parts ? parts.map((part) => `${part.label}: ${part.detail}`) : [];
  const penalty = poolPenalty(result.state);
  if (parts && penalty > 0 && result.state.acted === 1) lines.splice(parts.length, 0, `Fouls: ${result.fouls} → −${penalty}`);
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">
        {result.spots} of 7 {result.state.rev >= 4 ? poolSetName(result.state.set ?? POOL_SET_SPOTS) : "spots"}
        {result.black ? " · black down" : result.blackEarly ? " · black too soon" : ""}
      </p>
      {lines.map((line) => (
        <p key={line} className="shrink-0 text-center font-mono text-sm text-muted-foreground">
          {line}
        </p>
      ))}
      <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">Same layout for everyone</p>
    </div>
  );
}

/**
 * The intro's line for a level beyond Normal (null at Normal: today's intro, unchanged). poolRev 6 (`rev`, the signed
 * Sports redesign) has a line at every level: its preview and its own foul cost.
 */
export function poolLevelLine(level: unknown, rev?: unknown): string | null {
  const lv = poolLevelOf(level);
  if (poolRevOf(typeof rev === "number" ? rev : undefined) >= POOL_REV_AGREED) {
    const at = lv ?? "normal";
    const cost = poolFoulPts({ rev: poolRevOf(rev as number), ...(lv ? { level: lv } : {}) });
    if (at === "easy") return `Easy: ${POOL_V8_TRIAL.easy.need} of your 7 before the black, a full-length preview; a foul costs ${cost}.`;
    if (at === "normal") return `Normal: all 7 before the black, a shorter preview; a foul costs ${cost}.`;
    if (at === "hard") return `Hard: the balls lie closer and the preview is shorter again; a foul costs ${cost}.`;
    return `Expert: the tightest table, only the line to the first ball, and a foul costs ${cost}.`;
  }
  if (poolRevOf(typeof rev === "number" ? rev : undefined) >= POOL_REV_ZONES) {
    const at = lv ?? "normal";
    const cost = poolFoulPts(lv ? { level: lv, rev: POOL_REV_ZONES } : { rev: POOL_REV_ZONES });
    if (at === "easy") return `Easy: a full-length preview, the black opens at ${POOL_SPOTS - POOL_LEVEL_BLACK_AT.easy} of your 7, a foul costs ${cost}.`;
    return `${at[0]!.toUpperCase()}${at.slice(1)}: the line to the first ball and its ghost ball; a foul costs ${cost}.`;
  }
  if (lv === "easy") return `Easy: a full-length preview, the black opens at ${POOL_SPOTS - POOL_LEVEL_BLACK_AT.easy} of your 7, a foul costs ${POOL_LEVEL_FOUL.easy}.`;
  if (lv === "hard") return `Hard: the preview shows less of the object ball's line; a foul costs ${POOL_LEVEL_FOUL.hard}.`;
  if (lv === "expert") return `Expert: only the ghost ball shows, no lines past it, and a foul costs ${POOL_LEVEL_FOUL.expert}.`;
  return null;
}

/**
 * The box's line, from the stored counts: which pocket, and how a black was lost, are not stored. Fouls take points off
 * the parts and are no part of their own, so the line counts them: the parts and the score then agree.
 */
function poolResultLine({ extra, line }: StoredRun): string | null {
  // Easy opens the black at five of the seven, so the count is the stored one.
  const down = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven"][Number(extra["spots"])];
  const own = extra["black"] === 1 ? (down ? `${down} down, then the black` : null) : extra["spots"] === POOL_SPOTS ? "Seven down, but not the black" : null;
  const fouls = Number(extra["fouls"]) || 0;
  return fouls > 0 ? `${own ?? line}, less ${fouls} ${fouls === 1 ? "foul" : "fouls"}` : own;
}

/** The seed is dealt on the server from the proven bank; every run is replayed there for scoring. */
export const poolPuzzle: PuzzleDefinition = {
  key: "pool",
  name: gameDisplayName("pool"),
  category: "arcade",
  // poolRev 4 runs 90 s (rooms deal it); older stored rounds replay on the server from their logs at their own 120 s.
  timeLimitMs: (POOL_RUN_TICKS_V4 / 60) * 1000 + 3000,
  revealMs: 6_000,
  generate: () => ({ type: "pool", seed: 1, poolRev: POOL_REV }) satisfies PoolPuzzleData,
  check: () => false,
  revealHeading: "Your run",
  // The level's own line on the intro (stage 3 of the Sports overhaul): what its aim preview shows and a foul's cost.
  introLine: (puzzle) => (puzzle.type === "pool" ? poolLevelLine((puzzle as { level?: unknown }).level, puzzle.poolRev) : null),
  IntroExample,
  Stage,
  Reveal,
  // The round's end (December 2026): the finish plays on the table itself, then the scoreboard. Older rounds end as before.
  roundEnd: arcadeRoundEnd<PoolState>({
    outcome: (s) => {
      if (s.rev < POOL_REV_CUE) return null;
      const cause = poolEndCause(s);
      // The black potted too soon has no signed finish of its own: the plain loss, at the pocket it fell in.
      return cause === "win" ? { result: "win" } : { result: "loss", cause: cause === "soon" ? "clock" : cause };
    },
    finishMs: POOL_FINISH_MS,
    Box: PoolBox,
    boxParts: ["Your balls", "Position", "Black"],
    line: poolResultLine,
  }),
};
