import { ActionEdge } from "@/components/puzzles/ActionEdge";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { gameDisplayName } from "@/lib/duel/gameNames";
import {
  VERTIGO_REV_DEALT, VERTIGO_REV_DRAG, VERTIGO_REV_RACE, VG_BACK, VG_CHECKPOINT_INTERVAL, VG_INPUT, VG_STEER_MAX, VG_U, vgCheckpoint, vgCourseShare, vgLevelOf, type VgState,
} from "@/lib/arcade/vertigo";
import { VG_BG, drawVertigo, vertigoArtGame, vgNewView, vgSetLiveView, vgStill, type VgView } from "@/lib/arcade/vertigo.renderer";
import { VgThumbs } from "@/lib/arcade/vertigoDrag";
import { useVertigoSteer, useVertigoTilt } from "@/lib/arcade/vertigoSteer";
import { vgArenaScene } from "@/lib/arcade/vertigoScene.renderer";
import { encodeVertigoRun, replayVertigoRun } from "@/lib/duel/vertigo";
import { VERTIGO_TIME_MS, type VertigoPuzzleData } from "@/lib/duel/types";
import { puzzleLevel } from "@/lib/levels/levels";
import { levelNote } from "@/lib/levels/levelNotes";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { CardStill } from "@/components/puzzles/CardStill";
import { vertigoSounds } from "@/lib/fx/gameSounds";
import { drawingLive, finishPlaqueHoldMs } from "@/lib/arcade/finishPlaque.renderer";
import { onVertigoArt, preloadVertigoArt, vertigoArtVersion } from "@/lib/arcade/vertigoArt.renderer";
import { VERTIGO_FINISH_MS, vertigoOutcome } from "@/lib/arcade/vertigoFinish.renderer";
import { vgStoneScene } from "@/lib/arcade/vertigoStone.renderer";
import { VertigoBox } from "@/components/puzzles/boxes/VertigoBox";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

/** The world the pointer maps into (the stage fills its slot; the renderer draws at the canvas's own size). */
export const VG_WORLD_W = 390;
export const VG_WORLD_H = 730;
/** vertigoRev 1 and 2's strip: its slide (CSS px) across its whole width moves the steering this far (sim units): the deck's width on Easy. */
const STEER_PER_STRIP = 2800;
/** A touch that moves less than this (px) and lifts within TAP_MS is a hop; a flick up of SWIPE_PX is a boost. */
const TAP_PX = 10;
const TAP_MS = 260;
const SWIPE_PX = 26;

const noArt = () => 0;
/** The look's pictures: asked for at once; the number changes as they arrive, so a picture drawn once draws again. */
function useVertigoArt(): number {
  useEffect(preloadVertigoArt, []);
  return useSyncExternalStore(onVertigoArt, vertigoArtVersion, noArt);
}

/** The intro still: the oracle's run a little way in, riding the course. */
function IntroExample() {
  const state = useMemo(() => vgStill(1, "normal", 260), []);
  const tilts = useVertigoSteer() === "tilt";
  const art = useVertigoArt();
  return (
    <CardStill
      key={art}
      width={VG_WORLD_W}
      height={VG_WORLD_H}
      draw={(ctx, size) => drawVertigo(ctx, state, size, null)}
      caption={`The ball rolls itself: ${tilts ? "tilt the phone" : "drag anywhere"} to steer, tap to hop a gap, ${tilts ? "swipe" : "flick"} up to spend a boost.`}
    />
  );
}

/** What the thumbs have asked for since the last tick: steering (sim units), a hop, a boost. */
interface Pending {
  a: number;
  hop: boolean;
  boost: boolean;
}

interface Touch {
  id: number;
  x0: number;
  y0: number;
  x: number;
  at: number;
  moved: number;
  boosted: boolean;
}

/**
 * One touch read as the game's gestures: a quick tap hops, a flick up boosts (once a touch), and on the strip
 * (`steers`) a sideways slide steers. `ring`: where the thumb is, for the strip's mark.
 */
function useThumb(pending: React.RefObject<Pending>, over: boolean, steers: boolean) {
  const touch = useRef<Touch | null>(null);
  const [ring, setRing] = useState<{ x: number; boost: boolean } | null>(null);
  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    if (over || touch.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const r = e.currentTarget.getBoundingClientRect();
    touch.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, at: performance.now(), moved: 0, boosted: false };
    if (steers) setRing({ x: e.clientX - r.left, boost: false });
  };
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const t = touch.current;
    if (!t || t.id !== e.pointerId) return;
    const dx = e.clientX - t.x;
    t.x = e.clientX;
    t.moved = Math.max(t.moved, Math.hypot(e.clientX - t.x0, e.clientY - t.y0));
    const p = pending.current;
    const r = e.currentTarget.getBoundingClientRect();
    if (p && steers) p.a += (dx * STEER_PER_STRIP) / r.width;
    // A flick up: spend a boost (once a touch).
    const up = t.y0 - e.clientY;
    if (!t.boosted && up > SWIPE_PX && up > Math.abs(e.clientX - t.x0)) {
      t.boosted = true;
      if (p) p.boost = true;
    }
    if (steers) setRing({ x: e.clientX - r.left, boost: t.boosted });
  };
  const up = (e: React.PointerEvent<HTMLDivElement>) => {
    const t = touch.current;
    if (!t || t.id !== e.pointerId) return;
    touch.current = null;
    if (e.type === "pointerup" && !t.boosted && t.moved < TAP_PX && performance.now() - t.at < TAP_MS && pending.current) pending.current.hop = true;
    if (steers) setRing(null);
  };
  return { ring, handlers: { onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up } };
}

/** vertigoRev 1 and 2's bottom touch strip (the signed mockup's 88 px band): one thumb, drag to steer, tap to hop, swipe up to boost. */
function TouchStrip({ pending, over, launch, noTilt }: { pending: React.RefObject<Pending>; over: boolean; launch: boolean; noTilt: boolean }) {
  const { ring, handlers } = useThumb(pending, over, true);
  return (
    <div className="flex h-[88px] shrink-0 items-stretch px-3 pb-2.5" data-game-controls="strip">
      <div
        data-vertigo-strip=""
        role="group"
        aria-label="Touch strip: drag to steer, tap to hop, swipe up to boost"
        className="relative flex-1 select-none rounded-[22px] border-[1.5px]"
        style={{
          touchAction: "none",
          borderColor: "rgb(127 233 255 / 0.28)",
          background: "linear-gradient(180deg, rgb(255 255 255 / 0.08), rgb(255 255 255 / 0.02))",
          opacity: over ? 0.35 : 1,
        }}
        {...handlers}
      >
        <span className="pointer-events-none absolute inset-x-0 top-1.5 text-center text-xs font-semibold text-muted-foreground">
          {noTilt ? "No motion from this phone: drag here to steer" : launch ? "Rest a thumb here" : "Drag to steer · tap to hop · swipe up to boost"}
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-[22px] h-[52px] w-[52px] rounded-full border-[2.5px]"
          style={{
            left: `calc(${ring ? `${ring.x}px` : "50%"} - 26px)`,
            borderColor: ring?.boost ? "var(--jz-gold-ink)" : "rgb(127 233 255 / 0.9)",
            background: ring ? "rgb(127 233 255 / 0.12)" : "transparent",
            opacity: ring || launch ? 1 : 0.45,
          }}
        />
      </div>
    </div>
  );
}

/** With tilt steering (vertigoSteer.ts): the whole play area takes the tap and the flick up; nothing is drawn. */
function TiltTouches({ pending, over }: { pending: React.RefObject<Pending>; over: boolean }) {
  const { handlers } = useThumb(pending, over, false);
  return (
    <div
      data-vertigo-tilt=""
      role="group"
      aria-label="Tilt the phone to steer, tap anywhere to hop, swipe up to boost"
      className="absolute inset-0 select-none"
      style={{ touchAction: "none" }}
      {...handlers}
    />
  );
}

/**
 * vertigoRev 3's drag (vertigoDrag.ts reads it): the whole play area takes the thumbs. Nothing is drawn, but that this phone
 * gives no motion for the tilt that was chosen.
 */
function DragTouches({ pending, over, noTilt }: { pending: React.RefObject<Pending>; over: boolean; noTilt: boolean }) {
  const thumbs = useRef<VgThumbs | null>(null);
  thumbs.current ??= new VgThumbs(pending.current);
  useEffect(() => {
    if (over) thumbs.current?.clear();
  }, [over]);
  const end = (e: React.PointerEvent<HTMLDivElement>) => thumbs.current?.up(e.pointerId, e.timeStamp, e.type !== "pointerup");
  return (
    <div
      data-vertigo-drag=""
      role="group"
      aria-label="Drag anywhere to steer, tap to hop, flick up to boost"
      className="absolute inset-0 select-none"
      style={{ touchAction: "none" }}
      onPointerDown={(e) => {
        if (over || !thumbs.current?.down(e.pointerId, e.clientX, e.clientY, e.timeStamp)) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => thumbs.current?.move(e.pointerId, e.clientX, e.clientY, e.timeStamp, e.currentTarget.getBoundingClientRect().width)}
      onPointerUp={end}
      onPointerCancel={end}
    >
      {noTilt ? (
        <span className="pointer-events-none absolute inset-x-3 bottom-3 text-center text-xs font-semibold text-foreground" style={{ textShadow: "0 1px 3px rgb(0 0 0 / 0.8)" }}>
          No motion from this phone: drag anywhere to steer
        </span>
      ) : null}
    </div>
  );
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: VertigoPuzzleData | null = puzzle.type === "vertigo" ? puzzle : null;
  const level = vgLevelOf(data?.level);
  const rev = data?.vertigoRev ?? 1;
  const race = rev >= VERTIGO_REV_RACE;
  const view = useMemo(() => vgNewView(), []);
  useEffect(() => (race ? preloadVertigoArt() : undefined), [race]);
  const pending = useRef<Pending>({ a: 0, hop: false, boost: false });
  const game = useMemo(() => {
    const art = vertigoArtGame(view, level, rev);
    return { ...art, draw: (ctx: CanvasRenderingContext2D, s: VgState, size: { width: number; height: number }) => {
      drawingLive(() => art.draw(ctx, s, size));
    } };
  }, [view, level, rev]);
  // The controls' look follows the moment (a few renders a run): the launch pad and the end.
  const [moment, setMomentState] = useState<"launch" | "run" | "over">("launch");
  const momentRef = useRef(moment);
  const sounds = useMemo(
    () => () => {
      const inner = vertigoSounds();
      return {
        frame: (s: VgState, running: boolean) => {
          const m = s.ended ? "over" : s.tick < 40 ? "launch" : "run";
          if (m !== momentRef.current) setMomentState((momentRef.current = m));
          inner.frame(s, running);
        },
        stop: () => inner.stop(),
      };
    },
    [],
  );

  useEffect(() => {
    vgSetLiveView(view);
    return () => vgSetLiveView(null);
  }, [view]);

  /** Each tick: what the thumbs (or the keys) asked for since the last, as one input. */
  const take = (): PointerPayload | null => {
    const p = pending.current;
    const a = Math.round(Math.max(-VG_STEER_MAX, Math.min(VG_STEER_MAX, p.a)));
    const b = p.hop ? 1 : 0;
    const c = p.boost ? 1 : 0;
    p.a -= a;
    p.hop = false;
    p.boost = false;
    if (!a && !b && !c) return null;
    return { k: VG_INPUT, a, b, c };
  };
  // Tilt on a phone (vertigoSteer.ts): the same steering change a thumb's slide makes, one a tick.
  const tilt = useVertigoTilt();
  const drags = rev >= VERTIGO_REV_DRAG;
  const keyHeld = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });

  return (
    <ArcadeCanvasStage
      diagKey="vertigo"
      label={`${gameDisplayName("vertigo")}: ${tilt.on ? "tilt the phone" : drags ? "drag anywhere" : "drag in the strip"} to steer, tap to hop, ${drags && !tilt.on ? "flick" : "swipe"} up to boost`}
      background={VG_BG}
      fitWorld
      fillSlot
      scene={race ? vgStoneScene : vgArenaScene}
      renderAtCanvasSize
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={VG_WORLD_W}
      worldH={VG_WORLD_H}
      endHoldMs={() => finishPlaqueHoldMs("vertigo")}
      game={game}
      view3d="vertigo"
      {...(race ? { ghost: progressReading } : {})}
      sounds={sounds}
      checkpoint={vgCheckpoint}
      interval={VG_CHECKPOINT_INTERVAL}
      encodeRun={encodeVertigoRun}
      discrete
      inputKind={VG_INPUT}
      pointer={() => null}
      discreteTick={(s) => {
        // Desktop: held Left / Right steer at the ball's own lateral pace.
        const k = keyHeld.current;
        if (k.left !== k.right) pending.current.a += (k.left ? -1 : 1) * Math.round(VG_U / 12);
        // Held on a checkpoint after a fall, tilt waits: a lean left over from the fall must not carry it off again.
        if (tilt.on && s.phase !== VG_BACK) pending.current.a += tilt.steer();
        return take();
      }}
      keys={(kind, k) => {
        // Desktop: Left / Right steer, Space or Up hops, Shift or W spends a boost.
        const used = ["ArrowLeft", "ArrowRight", "ArrowUp", " ", "Shift", "w", "W", "a", "d", "A", "D"].includes(k);
        if (!used) return false;
        const held = kind === "down";
        if (k === "ArrowLeft" || k === "a" || k === "A") keyHeld.current.left = held;
        else if (k === "ArrowRight" || k === "d" || k === "D") keyHeld.current.right = held;
        else if (held && (k === " " || k === "ArrowUp")) pending.current.hop = true;
        else if (held) pending.current.boost = true;
        return true;
      }}
      overlay={
        tilt.on ? (
          <>
            <TiltTouches pending={pending} over={moment === "over"} />
            {race ? <ActionEdge /> : null}
          </>
        ) : drags ? (
          <>
            <DragTouches pending={pending} over={moment === "over"} noTilt={tilt.lost} />
            {race ? <ActionEdge /> : null}
          </>
        ) : undefined
      }
      footer={tilt.on || drags ? undefined : () => <TouchStrip pending={pending} over={moment === "over"} launch={moment === "launch"} noTilt={tilt.lost} />}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/** The race strip's reading (vertigoRev 2): the share of the course reached; no position (live ghosts come later). */
const progressReading = (s: VgState) => ({ gx: 0, gy: 0, pr: vgCourseShare(s, 1000) });

/** The run in a line; `finishTick` on vertigoRev 2 only. */
export function vertigoLine(r: { finished: boolean; coursePct: number; gems: number; gemsTotal: number; finishTick?: number | null; race?: boolean }): string {
  if (r.race) return r.finished ? `Through the gate in ${(Math.floor(((r.finishTick ?? 0) * 100) / 60) / 100).toFixed(2)} s` : `${r.coursePct}% of the course`;
  return `${r.finished ? "Through the gate" : `${r.coursePct}% of the course`} · ${r.gems} of ${r.gemsTotal} gems`;
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "vertigo") return null;
  const result = replayVertigoRun(puzzle.seed, myAnswer ?? "", puzzle.vertigoRev, puzzle.level);
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">{vertigoLine({ ...result, race: (puzzle.vertigoRev ?? 1) >= 2 })}</p>
      {result.parts.map((part) => (
        <p key={part.key} className="shrink-0 text-center font-mono text-sm text-foreground">{`${part.label}: ${part.detail}`}</p>
      ))}
      <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">{`${(puzzle.vertigoRev ?? 1) >= 2 ? `${result.falls} ${result.falls === 1 ? "fall" : "falls"}, ` : ""}${result.hops} hops, ${result.boosts} boosts`}</p>
    </div>
  );
}

/** One course for everyone in a room; every run is replayed on the server for scoring. */
export const vertigoPuzzle: PuzzleDefinition = {
  key: "vertigo",
  name: gameDisplayName("vertigo"),
  category: "arcade",
  timeLimitMs: VERTIGO_TIME_MS,
  revealMs: 6_000,
  generate: () => ({ type: "vertigo", seed: 1, vertigoRev: VERTIGO_REV_DEALT }) satisfies VertigoPuzzleData,
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  introLine: (puzzle) => levelNote("vertigo", puzzleLevel(puzzle)),
  // The race (every round dealt now). The first revision is never dealt; its plaque stays.
  roundEnd: arcadeRoundEnd<VgState>({ outcome: vertigoOutcome, finishMs: VERTIGO_FINISH_MS, Box: VertigoBox, boxParts: ["Course", "Speed"] }),
};
