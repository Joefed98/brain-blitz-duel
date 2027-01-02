import { btViewY, btWorldX, btWorldY } from "@/lib/arcade/bastionView";
import { heldHorizontal } from "@/lib/desktop";
import {
  basCheckpoint,
  bastionGame,
  BAS_BG,
  BAS_CHECKPOINT_INTERVAL,
  BAS_COLOURS,
  BAS_GOLD,
  BAS_HEALTH,
  BAS_WORLD_H,
  BAS_WORLD_W,
} from "@/lib/arcade/bastion";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type PointerEvent } from "react";

import { BAS_TURRET_X, BAS_TURRET_Y, BAS_STEP_DEG_X256, type BasState } from "@/lib/arcade/bastion";
import { encodeBastionRun, encodeBastionTankRun, encodeBastionValleyRun, isBastionTank, isBastionValley, replayBastionRun, replayBastionTankRun, replayBastionValleyRun } from "@/lib/duel/bastion";
import { valleyArmour, valleyCheckpoint, valleyTankCount, BASTION_REV_ARMOUR, BASTION_REV_PARTS, VALLEY, VALLEY_CHECKPOINT_INTERVAL, type ValleyState } from "@/lib/arcade/bastionValley";
import { BASTION_FINISH_MS, bastionOutcome } from "@/lib/arcade/bastionFinish.renderer";
import { fieldArtVersion, onFieldArt, preloadFieldArt } from "@/lib/arcade/bastionField.renderer";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { BastionBox } from "@/components/puzzles/boxes/BastionBox";
import { bastionArmourArtGames, bastionPartsArtGames, bastionValleyArtGames, paintValleySummary, valleyEndHoldMs, valleyScene, valleySceneKey, valleySummaryRows, VALLEY_SUMMARY_H, VALLEY_SUMMARY_W } from "@/lib/arcade/bastionValley.renderer";
import {
  bastionLadderLevelOf,
  bastionTankCheckpoint,
  BT2_BASE,
  BT2_CHECKPOINT_INTERVAL,
  BT2_INPUT_AIM,
  BT2_INPUT_FIRE,
  BT2_INPUT_RELOAD,
  BT2_INPUT_TAP,
  BT2_TANKS,
  BT2_WORLD_H,
  BT2_WORLD_W,
  type BastionTankState,
} from "@/lib/arcade/bastionTank";
import { bastionScene, bastionSceneKey, bastionSummaryHeight, bastionSummaryRows, bastionTankArtGameFor, BT2_ART_BG, BT_SUMMARY_W, paintBastionSummary, type BtSummaryData } from "@/lib/arcade/bastionTank.renderer";
import { bastionEndHoldMs, bastionWaveTallies } from "@/lib/arcade/bastionLook";
import { BASTION_REV_LADDER, bastionBaseMax, bastionPlanOf, bastionTotalHp, BT2_WAVE_COUNT, BT3_DRONES } from "@/lib/arcade/bastionTank";
import { bastionTankLedger } from "@/lib/duel/bastionLedger";
import { canvasRatio } from "@/lib/battery";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { bastionTankSounds, bastionValleySounds } from "@/lib/fx/gameSounds";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { BASTION_TIME_MS, type BastionPuzzleData } from "@/lib/duel/types";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { ArcadeControlButton } from "@/components/puzzles/ArcadeControlButton";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps, RunPictureProps } from "./types";

/** The original Bastion's intro still (unstamped rounds): the turret, a circle, a square and the base bar. */
export function LegacyIntroExample() {
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <svg
        viewBox="0 0 168 130"
        width={168}
        height={130}
        aria-hidden="true"
        style={{ background: BAS_BG, borderRadius: 10 }}
      >
        <circle cx={50} cy={34} r={10} fill={BAS_COLOURS[0]} />
        <rect x={104} y={46} width={22} height={22} fill={BAS_COLOURS[1]} />
        <line x1={84} y1={104} x2={98} y2={88} stroke={BAS_GOLD} strokeWidth={6} strokeLinecap="round" />
        <path d="M68 108 A16 16 0 0 1 100 108 Z" fill={BAS_GOLD} />
        <circle cx={108} cy={77} r={2.5} fill={BAS_GOLD} />
        <rect x={8} y={97} width={152} height={1.5} fill={BAS_GOLD} />
        {Array.from({ length: BAS_HEALTH }, (_, i) => (
          <rect key={i} x={60 + i * 10} y={116} width={8} height={5} fill={BAS_GOLD} />
        ))}
      </svg>
      <p className="text-center text-xs text-muted-foreground">Touch where you want to aim - it always fires.</p>
    </div>
  );
}

const ARROWS_KEY = "duelz-bastion-arrows";
export const ARROW_DEG_PER_TICK = 3;
const AIM_RADIUS = 180;

/** Aim point on a circle round the turret; 0° = left, 90° = up, 180° = right. */
function aimPoint(deg: number) {
  const rad = (deg * Math.PI) / 180;
  return {
    a: Math.round(BAS_TURRET_X - Math.cos(rad) * AIM_RADIUS),
    b: Math.round(BAS_TURRET_Y - Math.sin(rad) * AIM_RADIUS),
    c: 1,
  };
}

function LegacyStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: BastionPuzzleData | null = puzzle.type === "bastion" ? puzzle : null;
  const [arrows, setArrows] = useState(false);
  const arrowsRef = useRef(false);
  arrowsRef.current = arrows;
  const holding = useRef<-1 | 0 | 1>(0);
  const deg = useRef<number | null>(null);
  const keyHold = useRef(heldHorizontal());

  useEffect(() => {
    setArrows(window.localStorage.getItem(ARROWS_KEY) === "1");
  }, []);

  const toggle = () => {
    const next = !arrows;
    setArrows(next);
    holding.current = 0;
    deg.current = null;
    window.localStorage.setItem(ARROWS_KEY, next ? "1" : "0");
  };

  const tickInput = (state: BasState) => {
    // Desktop keys: ←/→ (A/D) are the two rotate buttons, in either mode.
    const keyDir = keyHold.current.dir();
    const dir = arrowsRef.current && holding.current !== 0 ? holding.current : keyDir;
    if (dir === 0) {
      if (!arrowsRef.current) deg.current = null;
      return null;
    }
    const current = deg.current ?? (state.angleFp * BAS_STEP_DEG_X256) / 65536;
    const next = Math.min(180, Math.max(0, current + dir * ARROW_DEG_PER_TICK));
    deg.current = next;
    return aimPoint(next);
  };

  const startHold = (dir: -1 | 1) => (_event: PointerEvent<HTMLButtonElement>) => { holding.current = dir; };
  const stopHold = () => { holding.current = 0; };

  const arrowBtn =
    "absolute bottom-3 flex h-[72px] w-[72px] select-none items-center justify-center rounded-2xl border-2 border-primary/70 bg-background/40 text-3xl text-primary active:bg-primary/30";

  return (
    <ArcadeCanvasStage
      diagKey="bastion"
      label={gameDisplayName("bastion")}
      background={BAS_BG}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={BAS_WORLD_W}
      worldH={BAS_WORLD_H}
      game={bastionGame}
      checkpoint={basCheckpoint}
      interval={BAS_CHECKPOINT_INTERVAL}
      encodeRun={encodeBastionRun}
      tickInput={tickInput}
      keys={(kind, key) => keyHold.current.key(kind, key)}
      pointer={(kind, x, y) => (arrowsRef.current ? null : { a: x, b: y, c: kind === "up" ? 0 : 1 })}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
      overlay={
        <>
          <button
            type="button"
            onClick={toggle}
            className={`absolute right-2 top-12 rounded-full border px-3 py-1 text-xs font-semibold ${arrows ? "border-primary bg-primary text-primary-foreground" : "border-primary/60 bg-background/50 text-primary"}`}
            aria-pressed={arrows}
          >
            Arrows
          </button>
          {arrows && (
            <>
               <ArcadeControlButton type="button" aria-label="Rotate left" className={`${arrowBtn} left-3 before:content-['◀']`} onPressStart={startHold(-1)} onPressEnd={stopHold} />
               <ArcadeControlButton type="button" aria-label="Rotate right" className={`${arrowBtn} right-3 before:content-['▶']`} onPressStart={startHold(1)} onPressEnd={stopHold} />
            </>
          )}
        </>
      }
    />
  );
}

export function bastionLine(r: {
  destroyed: number;
  health: number;
  survived: boolean;
  endedSeconds: number;
}): string {
  const head = `${r.destroyed} destroyed · base ${r.health} / ${BAS_HEALTH}`;
  return r.survived ? `${head} · survived` : `${head} · base fell at ${r.endedSeconds.toFixed(1)}s`;
}

function LegacyReveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "bastion") return null;
  const result = replayBastionRun(puzzle.seed, myAnswer ?? "");
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">
        {bastionLine(result)}
      </p>
      <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
        Same waves for everyone
      </p>
    </div>
  );
}

/* ============================== bastionRev 2 ============================== */

const noArt = () => 0;
/** The field's pictures: asked for at once; the number changes as they arrive, so a picture drawn once draws again. */
function useFieldArt(): number {
  useEffect(preloadFieldArt, []);
  return useSyncExternalStore(onFieldArt, fieldArtVersion, noArt);
}

/** The intro still: the dealt game's own art (bastionRev 8's River Valley at Normal) on a proved seed a few seconds in. */
function IntroExample() {
  const art = useFieldArt();
  return (
    <ArtStill
      game={bastionValleyArtGames.normal}
      key={art}
      worldW={BT2_WORLD_W}
      worldH={BT2_WORLD_H}
      seed={7}
      ticks={900}
      input={null}
      caption="Drag to aim and lift to fire. Tracks stop a tank, the turret silences it, the hull destroys it."
    />
  );
}

/** The crosshair floats this far above the finger (world px) so the thumb never hides the target (60, then 100, until 3 Nov 2026; 120 since Joe's phone notes; input mapping only, every revision). */
const FINGER_LIFT = 120;
/** A swipe down this far (world px), mostly vertical and quick, reloads instead of firing. */
const SWIPE_DOWN_PX = 70;
const SWIPE_MS = 420;
/** A tap: a short press that barely moves (the fast-reload tap while reloading). */
const TAP_MS = 320;
const TAP_PX = 18;

interface Gesture {
  x0: number;
  y0: number;
  t0: number;
  lastX: number;
  lastY: number;
  lastT: number;
  /** The crosshair before this press (a reload swipe puts it back). */
  aimX: number;
  aimY: number;
}

/** What the gun's input reads of a run: whether it is reloading. */
type GunState = { reloadAt: number };
/**
 * The gun's controls, the same for every tank game: drag, lift, swipe and tap, or the mouse and keys. The tank games
 * before bastionRev 8 are drawn through bastionView.ts, so what is sent goes back through it; River Valley (`flat`) is
 * drawn where it is played.
 */
function useGun(flat: boolean) {
  const live = useRef<GunState | null>(null);
  // The crosshair in the view (bastionView.ts: what the player sees); the aim sent is its exact world point.
  const aim = useRef({ x: 195, y: flat ? 470 : btViewY(470) });
  const actions = useRef<PointerPayload[]>([]);
  const gesture = useRef<Gesture | null>(null);
  const mouse = useRef(false);
  const seq = useRef(1);
  const clampAim = (x: number, y: number) => {
    aim.current = { x: Math.max(0, Math.min(BT2_WORLD_W, x)), y: Math.max(0, Math.min(BT2_WORLD_H, y)) };
  };
  const worldAim = () => {
    const x = flat ? aim.current.x : btWorldX(aim.current.x, aim.current.y);
    const y = flat ? aim.current.y : btWorldY(aim.current.y);
    return { a: Math.round(Math.max(0, Math.min(BT2_WORLD_W, x))), b: Math.round(Math.max(0, Math.min(BT2_WORLD_H, y))) };
  };
  const aimPayload = (down: boolean): PointerPayload => ({ k: BT2_INPUT_AIM, ...worldAim(), c: down ? 1 : 0 });
  // Every action gets its own `c` (clamped to 0 when recorded) so two alike in a row are both sent.
  const act = (k: number) => {
    if (actions.current.length < 4) actions.current.push({ k, ...worldAim(), c: k === BT2_INPUT_AIM ? 0 : seq.current++ });
  };
  return {
    /** The phone took the touch (a call, the home swipe): nothing is fired, and the crosshair goes back. */
    cancel: () => {
      const g = gesture.current;
      if (!g) return null;
      gesture.current = null;
      clampAim(g.aimX, g.aimY);
      return aimPayload(false);
    },
    tickInput: (state: GunState): PointerPayload | null => {
      live.current = state;
      return actions.current.shift() ?? null;
    },
    hover: (x: number, y: number): PointerPayload | null => {
      // A mouse: the crosshair sits on the pointer.
      mouse.current = true;
      clampAim(x, y);
      return aimPayload(false);
    },
    keys: (kind: "down" | "up", key: string): boolean => {
      if (kind !== "down") return key === "r" || key === "R" || key === " ";
      if (key === "r" || key === "R") act(BT2_INPUT_RELOAD);
      else if (key === " ") act(BT2_INPUT_TAP);
      else return false;
      return true;
    },
    pointer: (kind: "down" | "move" | "up", x: number, y: number): PointerPayload | null => {
      const now = performance.now();
      if (kind === "down") {
        gesture.current = { x0: x, y0: y, t0: now, lastX: x, lastY: y, lastT: now, aimX: aim.current.x, aimY: aim.current.y };
        clampAim(x, mouse.current ? y : y - FINGER_LIFT);
        return aimPayload(true);
      }
      const g = gesture.current;
      if (!g) return null;
      if (kind === "move") {
        if (mouse.current) clampAim(x, y);
        else {
          // Small, slow movements move the crosshair less than the finger (fine aim); quick ones one to one.
          const dx = x - g.lastX;
          const dy = y - g.lastY;
          const speed = Math.hypot(dx, dy) / Math.max(1, now - g.lastT);
          const gain = Math.max(0.45, Math.min(1, 0.4 + speed * 0.9));
          clampAim(aim.current.x + dx * gain, aim.current.y + dy * gain);
        }
        g.lastX = x;
        g.lastY = y;
        g.lastT = now;
        return aimPayload(true);
      }
      gesture.current = null;
      const dx = x - g.x0;
      const dy = y - g.y0;
      const ms = now - g.t0;
      const state = live.current;
      const reloading = !!state && state.reloadAt >= 0;
      if (!mouse.current && dy > SWIPE_DOWN_PX && Math.abs(dx) < dy * 0.6 && ms < SWIPE_MS) {
        // A swipe down: reload early, and the crosshair goes back where it was.
        clampAim(g.aimX, g.aimY);
        act(BT2_INPUT_AIM);
        act(BT2_INPUT_RELOAD);
      } else if (reloading && !mouse.current) {
        // A lift that is no tap is a shot let go a moment early: the gun keeps it if the reload is nearly done.
        act(ms < TAP_MS && Math.hypot(dx, dy) < TAP_PX ? BT2_INPUT_TAP : BT2_INPUT_FIRE);
      } else act(BT2_INPUT_FIRE);
      return null;
    },
  };
}

function TankStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: BastionPuzzleData | null = puzzle.type === "bastion" ? puzzle : null;
  const rev = data?.bastionRev;
  // bastionRev 4: the puzzle's stored level picks the game (the deal stamps it; none = Normal).
  const level = (data as { level?: unknown } | null)?.level;
  const game = useMemo(() => bastionTankArtGameFor(rev, level), [rev, level]);
  const gun = useGun(false);
  return (
    <ArcadeCanvasStage
      diagKey="bastion"
      label={gameDisplayName("bastion")}
      background={BT2_ART_BG}
      // The Action redesign build (18 Dec 2026; display only): the 3D world from the wall where the 3D engine draws
      // (gate.ts) on the ladder's skyline (bastionRev 5 on); today's 2D renderer otherwise and for older stamps.
      view3d={(rev ?? 0) >= BASTION_REV_LADDER ? "bastion" : undefined}
      fitWorld
      scene={bastionScene}
      sceneKey={bastionSceneKey}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={BT2_WORLD_W}
      worldH={BT2_WORLD_H}
      game={game}
      sounds={bastionTankSounds}
      checkpoint={bastionTankCheckpoint}
      interval={BT2_CHECKPOINT_INTERVAL}
      encodeRun={encodeBastionTankRun}
      endHoldMs={bastionEndHoldMs}
      tickInput={gun.tickInput}
      hover={gun.hover}
      keys={gun.keys}
      pointer={gun.pointer}
      cancelPointer={gun.cancel}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/** bastionRev 8 (22 Dec 2026): River Valley, drawn on the sim's own screen places, so a touch is the point it hits. */
function ValleyStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: BastionPuzzleData | null = puzzle.type === "bastion" ? puzzle : null;
  const game = ((data?.bastionRev ?? 0) >= BASTION_REV_ARMOUR ? bastionArmourArtGames : (data?.bastionRev ?? 0) >= BASTION_REV_PARTS ? bastionPartsArtGames : bastionValleyArtGames)[bastionLadderLevelOf((data as { level?: unknown } | null)?.level)];
  const gun = useGun(true);
  useEffect(preloadFieldArt, []);
  return (
    <ArcadeCanvasStage
      diagKey="bastion"
      label={gameDisplayName("bastion")}
      background="transparent"
      // The signed look in 3D (bastionValley3d.ts) where the 3D engine draws; today's 2D painter otherwise.
      view3d="bastion"
      // Its canvas runs on to the screen's foot, where the gun stands.
      view3dFill
      fitWorld
      scene={valleyScene}
      sceneKey={valleySceneKey}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={BT2_WORLD_W}
      worldH={BT2_WORLD_H}
      game={game}
      sounds={bastionValleySounds}
      checkpoint={valleyCheckpoint}
      interval={VALLEY_CHECKPOINT_INTERVAL}
      encodeRun={encodeBastionValleyRun}
      endHoldMs={valleyEndHoldMs}
      tickInput={gun.tickInput}
      hover={gun.hover}
      keys={gun.keys}
      pointer={gun.pointer}
      cancelPointer={gun.cancel}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

function Stage(props: PuzzleStageProps) {
  const rev = props.puzzle.type === "bastion" ? props.puzzle.bastionRev : undefined;
  return isBastionValley(rev) ? <ValleyStage {...props} /> : isBastionTank(rev) ? <TankStage {...props} /> : <LegacyStage {...props} />;
}

function Reveal(props: PuzzleRevealProps) {
  const { puzzle, myAnswer } = props;
  if (puzzle.type !== "bastion") return null;
  if (!isBastionTank(puzzle.bastionRev)) return <LegacyReveal {...props} />;
  if (isBastionValley(puzzle.bastionRev)) return <ValleyReveal seed={puzzle.seed} answer={myAnswer ?? ""} level={(puzzle as { level?: unknown }).level} rev={puzzle.bastionRev} />;
  return <TankReveal seed={puzzle.seed} answer={myAnswer ?? ""} rev={puzzle.bastionRev} level={(puzzle as { level?: unknown }).level} />;
}

/** The arcade reveal's run picture (PuzzleDefinition.RunPicture): the tank shooter's only; the original turret has none. */
function RunPicture({ puzzle, myAnswer }: RunPictureProps) {
  if (puzzle.type !== "bastion" || !isBastionTank(puzzle.bastionRev)) return null;
  if (isBastionValley(puzzle.bastionRev)) return <ValleyReveal seed={puzzle.seed} answer={myAnswer} level={(puzzle as { level?: unknown }).level} rev={puzzle.bastionRev} />;
  return <TankReveal seed={puzzle.seed} answer={myAnswer} rev={puzzle.bastionRev} level={(puzzle as { level?: unknown }).level} />;
}

/** The reveal's picture data from a stored run (the real sim, tick by tick; display only). */
export function bastionSummaryOf(seed: number, answer: string, rev?: number | null, level?: unknown): { data: BtSummaryData; destroyedHp: number; totalHp: number; weak: number; fast: number; drones: number } {
  const { ledger, state } = bastionTankLedger(seed, answer, rev, level);
  const iron = state.rev >= 3;
  const baseMax = bastionBaseMax(state.rev, state.lvl);
  return {
    data: { rev: state.rev, waves: bastionWaveTallies(ledger, bastionPlanOf(state), BT2_WAVE_COUNT), drones: iron ? ledger.drones : [], base: state.base, ...(state.rev >= 4 ? { baseMax } : {}), fell: state.ended === 2 },
    destroyedHp: state.destroyedHp,
    totalHp: bastionTotalHp(state.rev, state.lvl),
    weak: state.weak,
    fast: state.fast,
    drones: state.drones ?? 0,
  };
}

/**
 * Iron Wall's own reveal (Action overhaul stage 2, 15 Nov 2026): the numbers the score is made of, big, then the run
 * in one picture (paintBastionSummary: each wave's tanks and what became of them, the drones and the base), drawn from
 * the stored log replayed through the real sim. No score or grade is worked out here; the stored score is the reveal's.
 */
function TankReveal({ seed, answer, rev, level }: { seed: number; answer: string; rev?: number | null | undefined; level?: unknown }) {
  const run = useMemo(() => bastionSummaryOf(seed, answer, rev, level), [seed, answer, rev, level]);
  const paint = useMemo(() => (ctx: CanvasRenderingContext2D) => paintBastionSummary(ctx, run.data), [run]);
  const stats: { value: string; label: string }[] = [
    { value: `${run.destroyedHp} / ${run.totalHp}`, label: "Armour knocked out" },
    { value: `${run.weak}`, label: run.weak === 1 ? "Weak-spot hit" : "Weak-spot hits" },
    { value: `${run.fast}`, label: run.fast === 1 ? "Fast reload" : "Fast reloads" },
  ];
  if (run.data.rev >= 3) stats.push({ value: `${run.drones} / ${BT3_DRONES}`, label: "Drones down" });
  const rows = bastionSummaryRows(run.data);
  return <RunSummary stats={stats} rows={rows} paint={paint} w={BT_SUMMARY_W} h={bastionSummaryHeight(run.data.rev)} />;
}

/** bastionRev 8's: the armour, the tanks and the base's health, then the five waves in one picture. */
function ValleyReveal({ seed, answer, level, rev }: { seed: number; answer: string; level?: unknown; rev?: number | null | undefined }) {
  const state: ValleyState = useMemo(() => replayBastionValleyRun(seed, answer, level, rev).state, [seed, answer, level, rev]);
  const art = useFieldArt();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- painted again as each picture arrives
  const paint = useMemo(() => (ctx: CanvasRenderingContext2D) => paintValleySummary(ctx, state), [state, art]);
  const stats = [
    { value: `${state.destroyedHp} / ${valleyArmour(state.lvl, state.rev)}`, label: "Armour destroyed" },
    { value: `${state.kills} / ${valleyTankCount(state.lvl, state.rev)}`, label: "Tanks destroyed" },
    { value: `${state.health} / ${VALLEY.health}`, label: "Base health" },
  ];
  return <RunSummary stats={stats} rows={valleySummaryRows(state)} paint={paint} w={VALLEY_SUMMARY_W} h={VALLEY_SUMMARY_H} />;
}

/** The numbers, big, over the run's picture (`paint` draws it w × h, scaled to the column). */
function RunSummary({ stats, rows, paint, w, h: height }: { stats: readonly { value: string; label: string }[]; rows: readonly string[]; paint: (ctx: CanvasRenderingContext2D) => void; w: number; h: number }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(w);
  useLayoutEffect(() => {
    const node = box.current;
    if (!node) return;
    const measure = () => setWidth(Math.max(240, Math.round(node.clientWidth || w)));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(measure);
    watch.observe(node);
    return () => watch.disconnect();
  }, [w]);
  const cssH = Math.round((height * width) / w);
  useLayoutEffect(() => {
    const node = canvas.current;
    const ctx = node?.getContext("2d");
    if (!node || !ctx) return;
    const ratio = canvasRatio();
    node.width = Math.round(width * ratio);
    node.height = Math.round(cssH * ratio);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, node.width, node.height);
    const k = (width * ratio) / w;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    paint(ctx);
  }, [paint, width, cssH, w]);
  return (
    <div ref={box} data-bastion-run="" className="reveal-run">
      <div className="reveal-stats" data-reveal-stats="">
        {stats.map((stat) => (
          <div key={stat.label} className="reveal-stat" data-reveal-stat={stat.label}>
            <span className="reveal-stat-value">{stat.value}</span>
            <span className="reveal-stat-label">{stat.label}</span>
          </div>
        ))}
      </div>
      <canvas ref={canvas} className="reveal-run-picture" style={{ height: cssH }} role="img" aria-label={rows.join(", ")} data-bastion-rows={rows.join("|")} />
    </div>
  );
}

/** The seed is generated on the server; every run is replayed there for scoring. */
export const bastionPuzzle: PuzzleDefinition = {
  key: "bastion",
  name: gameDisplayName("bastion"),
  category: "arcade",
  timeLimitMs: BASTION_TIME_MS,
  revealMs: 6_000,
  generate: () => ({ type: "bastion", seed: 1, bastionRev: BASTION_REV_ARMOUR }) satisfies BastionPuzzleData,
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  RunPicture,
  // River Valley's (every round dealt now). The older stamps are never dealt, and their states read the same `ended`.
  roundEnd: arcadeRoundEnd<ValleyState>({ outcome: bastionOutcome, finishMs: BASTION_FINISH_MS, Box: BastionBox, boxParts: ["Armour", "Base health"] }),
};
