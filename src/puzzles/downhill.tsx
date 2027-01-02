/**
 * Downhill's stage, reveal and intro example (downhillRev 1, 2: the race, and since 23 Dec 2026 3: the long mountain; Sports; docs/arcade-standard/downhill.md).
 *
 * The controls (Joe's gallery #724): a lean (kind 7, −64 … 64) sent on ticks where it changes, and a pole push, tuck
 * or stand (kind 10) sent on the tick it is asked for:
 *  - drag: wherever the finger goes down, its sideways movement from there leans the skier (full lean 70 world px
 *    away); lifting the finger runs straight again (and stands up from a tuck);
 *  - swipe down: a quick flick of DOWNHILL_SWIPE_PX down within DOWNHILL_SWIPE_TICKS, mostly vertical, is a pole push
 *    (it counts only while the skis run flat; the rings round his boots show the beat);
 *  - hold still: a finger kept within DOWNHILL_HOLD_PX for DOWNHILL_HOLD_TICKS tucks (sliding to lean ends it);
 *  - keys (a computer): ← and → lean hard while held, ↑ or Space pushes, ↓ held tucks;
 *  - tilt (an option): the TILT pill asks for motion readings once (iPhone needs the tap) and sets "straight" at the
 *    angle the phone is held; tilting the phone then leans (src/lib/arcade/downhillTilt.ts). On the long mountain
 *    (downhillRev 3) a finger that pushes or holds still leaves the steering to the tilt, and takes it over only once
 *    it slides DOWNHILL_TAKE_PX sideways; a held key wins over the tilt while it lasts. On the older stamps any finger
 *    wins.
 *  - small leans keep the tuck on downhillRev 3 (DH3_TUCK_LEAN); a harder one stands him up, and he folds again as it
 *    eases while the finger still holds.
 *
 * The race (downhillRev 5, 31 Dec 2026) is on one thumb of its own, downhillThumb.ts: drag to lean, down and up for a push, down and held for
 * the tuck; what is above is how the older stamps were played.
 *
 * The world draws in 3D (src/lib/three/games/downhill3d.ts, the chase camera behind Captain Joulz) when the 3D switch
 * is on for Downhill and the device allows; otherwise, and always with reduced motion, Battery saver or no WebGL, the 2D
 * renderer draws. The sim, the input log and the pointer mapping are the same either way.
 */
import { showToChecks } from "@/lib/checkOverride";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { downhill as rivalRead } from "@/lib/live/rival/reads";
import { MAX_INPUT_EVENTS } from "@/lib/arcade/engine";
import { downhillCheckpoint, downhillClock, downhillGateCount, downhillLevelOf, downhillRace, downhillWorld, DH3_TUCK_LEAN, DH_CHECKPOINT_INTERVAL, DH_GOLD, DOWNHILL_REV, DOWNHILL_REV_V1, DOWNHILL_REV_V5, DOWNHILL_LEVELS_V4, DOWNHILL_REV_V3, downhillTime, DH_INPUT_ACT, DH_INPUT_LEAN, DH_LEAN_MAX, DH_PUSH, DH_STAND, DH_TUCK, type DownhillState } from "@/lib/arcade/downhill";
import { raceTakenRows } from "@/lib/arcade/downhillRaceShow";
import { RaceThumb } from "@/lib/arcade/downhillThumb";
import { saveDownhillBest } from "@/lib/arcade/downhillBest";
import { downhillSounds } from "@/lib/fx/gameSounds";
import { DH_HUD_H, DH_HUD_W } from "@/lib/arcade/downhillHud.renderer";
import { DOWNHILL_BG, DOWNHILL_WORLD_H, DOWNHILL_WORLD_W, downhillAmbient, downhillDayScene, downhillPlayGame, downhillScene } from "@/lib/arcade/downhill.renderer";
import { useDownhillTilt, type TiltStatus } from "@/lib/arcade/downhillTilt";
import { playCornerOf } from "@/lib/deskFrame/playCorner";
import { downhillDealOf, DOWNHILL5_TIME_MS, DOWNHILL_TIME_MS, encodeDownhillRun, replayDownhillRun, type DownhillResult } from "@/lib/duel/downhill";
import type { PuzzleInstructions } from "@/lib/duel/instructions";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { DownhillPuzzleData } from "@/lib/duel/types";
import { DownhillRunPicture } from "./downhillRunPicture";
import { DownhillRaceBoard, type DownhillRaceBoardHandle } from "./downhillRaceBoard";
import { DownhillTally, type DownhillTallyHandle } from "./downhillTally";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { downhill3HoldMs } from "@/lib/arcade/downhill3End";
import { loadDownhillFlat } from "@/lib/arcade/downhill3Skier.renderer";
import { loadDownhillRaceFlat } from "@/lib/arcade/downhillRaceFlat.renderer";
import { downhillRoundEnd } from "./downhillBox";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

export const DOWNHILL_NAME = "Downhill";
/** A drag this many world px sideways from where the finger went down is full lean. */
export const DOWNHILL_DRAG_FULL = 70;

const clampLean = (v: number) => Math.max(-DH_LEAN_MAX, Math.min(DH_LEAN_MAX, Math.round(v)));

/** The intro's still: a real frame of today's game (round a gate; scripts/shots/looks-stills.ts). */
function DownhillIntroExample() {
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <img src="/intro/downhill-v3.webp" width={210} height={280} alt="" aria-hidden="true" decoding="async" style={{ width: 210, height: 280, borderRadius: 10, display: "block" }} />
      <p className="text-center text-xs text-muted-foreground">Drag to lean and carve long bends. Swipe down and lift to push, drag down and hold to tuck. A missed gate adds two seconds.</p>
    </div>
  );
}

const TILT_LABEL: Record<TiltStatus, string> = {
  off: "Tilt",
  asking: "Asking",
  on: "Tilt on",
  denied: "No tilt",
  unsupported: "No tilt",
};

/** The TILT button over the arena's foot (one tap asks for motion readings; a second turns tilt off). */
function TiltButton({ status, onTap, icon = false }: { status: TiltStatus; onTap: () => void; icon?: boolean }) {
  // The pill is sized in the HUD's own units (DH_HUD_W x DH_HUD_H), so it sits in the strip beside the KM/H pill at
  // every arena size, exactly as the canvas HUD scales (display only).
  const ref = useRef<HTMLButtonElement | null>(null);
  const [k, setK] = useState<{ x: number; y: number }>({ x: 1, y: 1 });
  useEffect(() => {
    const host = ref.current?.parentElement;
    if (!host || typeof ResizeObserver === "undefined") return;
    const corner = icon && ref.current ? playCornerOf(ref.current, host) : null;
    const measure = () => {
      // The icon stands in the play area's own corner, past the world's box when that is narrower.
      if (corner && ref.current) {
        const past = corner.measure();
        ref.current.style.right = `${Math.round(-past.right)}px`;
        ref.current.style.top = `${Math.round(-past.top)}px`;
        return;
      }
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (w > 0 && h > 0) setK((old) => (Math.abs(old.x - w / DH_HUD_W) < 0.001 && Math.abs(old.y - h / DH_HUD_H) < 0.001 ? old : { x: w / DH_HUD_W, y: h / DH_HUD_H }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(host);
    if (corner) ro.observe(corner.area);
    return () => ro.disconnect();
  }, [icon]);
  if (status === "unsupported") return null;
  const on = status === "on";
  // downhillRev 3 has no words on its play area: a phone rocking, struck through when the phone refused.
  if (icon)
    return (
      <button
        ref={ref}
        type="button"
        data-downhill-tilt={status}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onTap();
        }}
        aria-pressed={on}
        aria-label={on ? "Tilt steering on: tap to turn it off" : status === "denied" ? "Tilt steering is not allowed on this phone" : "Steer by tilting the phone"}
        className="absolute right-0 top-0 z-10 grid place-items-center"
        style={{ height: 48, width: 48, background: "transparent" }}
      >
        <span className="grid place-items-center rounded-full" style={{ height: 34, width: 34, background: on ? "var(--jz-gold)" : "var(--jz-scrim)", color: on ? "var(--jz-on-gold)" : "var(--jz-text)", opacity: status === "asking" || status === "denied" ? 0.6 : 1 }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="8" y="4.5" width="8" height="15" rx="1.8" transform="rotate(18 12 12)" />
            <path d="M3.2 9.4a9.2 9.2 0 0 0 .2 5.8M20.8 14.6a9.2 9.2 0 0 0-.2-5.8" />
            {status === "denied" ? <path d="M4 4l16 16" /> : null}
          </svg>
        </span>
      </button>
    );
  return (
    <button
      ref={ref}
      type="button"
      data-downhill-tilt={status}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onTap();
      }}
      aria-pressed={on}
      aria-label={on ? "Tilt steering on: tap to turn it off" : "Steer by tilting the phone"}
      className="absolute right-0 top-0 z-10 flex items-start justify-end"
      style={{ minHeight: 44, minWidth: 88, background: "transparent", paddingTop: 8 * k.y, paddingRight: 6 * k.x }}
    >
      {/* The gallery's TILT pill at the strip's right end (a 44 px target round the strip's 26-unit pill). */}
      <span
        className="rounded-full font-extrabold uppercase"
        style={{
          fontSize: Math.max(10, 11 * k.x),
          letterSpacing: "0.08em",
          lineHeight: `${26 * k.x - 2}px`,
          paddingLeft: 10 * k.x,
          paddingRight: 10 * k.x,
          background: on ? "var(--jz-gold)" : "var(--jz-scrim)",
          color: on ? "var(--jz-on-gold)" : "var(--jz-text-2)",
          border: "1px solid var(--jz-line)",
        }}
      >
        {TILT_LABEL[status]}
      </span>
    </button>
  );
}

/** A swipe down this many world px within DOWNHILL_SWIPE_TICKS, mostly vertical, is a pole push. */
export const DOWNHILL_SWIPE_PX = 40;
export const DOWNHILL_SWIPE_TICKS = 12;
/** A finger held within this many world px of where it settled for DOWNHILL_HOLD_TICKS is a tuck. */
export const DOWNHILL_HOLD_PX = 6;
export const DOWNHILL_HOLD_TICKS = 30;
/** With tilt on, a finger takes the steering over once it has slid this many world px sideways (downhillRev 3). */
export const DOWNHILL_TAKE_PX = 18;
/** Tilt sends its lean at most once in this many ticks (30 a second). */
export const DOWNHILL_TILT_TICKS = 2;
/** A finger's lean goes out on the tick it moves; past this pace over a long run, every other tick, so the log never fills. */
const LOG_HEAD = 800;
const LOG_SHARE = MAX_INPUT_EVENTS - 2 * LOG_HEAD;

function DownhillStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data = downhillDealOf(puzzle);
  const level = data?.level ?? null;
  const rev = data?.downhillRev ?? DOWNHILL_REV_V1;
  const parAt = data?.parAt;
  const game = useMemo(() => downhillPlayGame(level, rev, parAt), [level, rev, parAt]);
  /** downhillRev 5: the race is on one thumb of its own (downhillThumb.ts), with a board for the splits and the missed gates. */
  const race = rev >= DOWNHILL_REV_V5;
  const [thumb] = useState(() => new RaceThumb());
  const board = useRef<DownhillRaceBoardHandle>(null);
  const flags = useMemo(() => {
    const deal = race && data ? game.init(data.seed) : null;
    return deal ? Math.max(...([1, 2] as const).map((way) => raceTakenRows({ ...deal, ski: { ...deal.ski!, way } }).length)) : 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the deal is the seed's
  }, [race, game, data?.seed]);
  /** The lean from each control, and whether the player has touched any control yet. */
  const drag = useRef<{ x0: number; lean: number; steers: boolean } | null>(null);
  const held = useRef(new Set<string>());
  const tiltLean = useRef<number | null>(null);
  const started = useRef(false);
  /** The sim tick the stage last stepped (gestures are timed in ticks). */
  const tickNow = useRef(0);
  /** The finger's recent points (world px, tick) for the swipe, and where it settled for the hold. */
  const trail = useRef<{ x: number; y: number; t: number }[]>([]);
  const hold = useRef<{ x: number; y: number; since: number; sent: boolean } | null>(null);
  /** Pole pushes and tuck / stand asked for, sent one a tick before the lean. */
  const acts = useRef<number[]>([]);
  const lastSwipe = useRef(-99);
  const tucked = useRef(false);
  /** What was last sent (downhillRev 3): the lean, its tick, whether an act followed it, and how many entries so far. */
  const sent = useRef({ lean: 0, at: -99, act: false, count: 0, tuckAt: -99 });
  const long = rev >= DOWNHILL_REV_V3;
  /** downhillRev 4: the gate flags over the play, one a gate, told of each gate as it is taken. */
  const world = downhillWorld(rev);
  const tally = useRef<DownhillTallyHandle>(null);
  const tilt = useDownhillTilt((lean) => {
    tiltLean.current = lean;
    started.current = true;
  });

  // Its three sheets of pictures for the flat view, asked for as the course opens.
  useEffect(() => {
    if (race) loadDownhillRaceFlat();
    else if (long) loadDownhillFlat();
  }, [long, race]);
  const sounds = useMemo(
    () => (): ReturnType<typeof downhillSounds> => {
      const inner = downhillSounds();
      return {
        ...inner,
        frame: (state, running) => {
          if (import.meta.env?.DEV) showToChecks("__DUELZ_DOWNHILL_STATE__", state);
          // The board hears of the finish too, which no tick follows.
          board.current?.show(state);
          if (state.ended) tally.current?.show(state);
          inner.frame(state, running);
        },
      };
    },
    [],
  );

  const tilting = () => tilt.status === "on" && tiltLean.current !== null;
  /** The lean the controls ask for now: a steering finger first, then keys, then tilt, else straight. */
  const wanted = (): number => {
    if (drag.current?.steers) return drag.current.lean;
    if (held.current.has("ArrowLeft") || held.current.has("ArrowRight")) return (held.current.has("ArrowRight") ? DH_LEAN_MAX : 0) - (held.current.has("ArrowLeft") ? DH_LEAN_MAX : 0);
    if (tilt.status === "on" && tiltLean.current !== null) return tiltLean.current;
    return 0;
  };

  const act = (a: number) => {
    if (acts.current.length < 3) acts.current.push(a);
  };

  const pointer = (kind: "down" | "move" | "up", x: number, y: number): PointerPayload | null => {
    if (race) {
      thumb.touch(kind, x, y);
      return { k: DH_INPUT_LEAN, a: 0, b: 0, c: 0 };
    }
    started.current = true;
    const t = tickNow.current;
    if (kind === "down") {
      drag.current = { x0: x, lean: 0, steers: !(long && tilting()) };
      trail.current = [{ x, y, t }];
      hold.current = { x, y, since: t, sent: false };
    } else if (drag.current) {
      // A finger that only pushes or tucks leaves the steering to the tilt; sliding sideways takes it over, from the lean it has.
      if (!drag.current.steers && Math.abs(x - drag.current.x0) >= DOWNHILL_TAKE_PX) {
        drag.current.steers = true;
        drag.current.x0 = x - ((tiltLean.current ?? 0) * DOWNHILL_DRAG_FULL) / DH_LEAN_MAX;
      }
      drag.current.lean = clampLean(((x - drag.current.x0) * DH_LEAN_MAX) / DOWNHILL_DRAG_FULL);
      trail.current.push({ x, y, t });
      while (trail.current.length > 1 && t - trail.current[0]!.t > DOWNHILL_SWIPE_TICKS) trail.current.shift();
      // A quick swipe down: a pole push (once a swipe).
      const first = trail.current[0]!;
      const dy = y - first.y;
      const dx = Math.abs(x - first.x);
      if (dy >= DOWNHILL_SWIPE_PX && dx * 2 <= dy && t - lastSwipe.current > DOWNHILL_SWIPE_TICKS) {
        lastSwipe.current = t;
        act(DH_PUSH);
        trail.current = [{ x, y, t }];
      }
      // Moving the finger resets the hold.
      const h = hold.current;
      if (h && Math.hypot(x - h.x, y - h.y) > DOWNHILL_HOLD_PX) hold.current = { x, y, since: t, sent: false };
      if (kind === "up") {
        drag.current = null;
        hold.current = null;
        trail.current = [];
        if (tucked.current) act(DH_STAND);
      }
    }
    // On the long mountain the tick sends the lean (tickInput); a touch only repeats what went last.
    return { k: DH_INPUT_LEAN, a: long ? sent.current.lean : wanted(), b: 0, c: 0 };
  };

  /** downhillRev 3's tick: the tuck held for as long as the finger (or the key) asks, and the lean paced so a whole run fits the log. */
  const longTick = (state: DownhillState): PointerPayload | null => {
    const lean = wanted();
    const hard = Math.abs(lean);
    const h = hold.current;
    const asks = (h !== null && state.tick - h.since >= DOWNHILL_HOLD_TICKS) || held.current.has("ArrowDown");
    // He folds as soon as the hold is long enough; stood up by a hard lean, he folds again once it has eased.
    if (asks && !tucked.current && acts.current.length === 0 && hard <= (h?.sent ? DH3_TUCK_LEAN - 6 : DH3_TUCK_LEAN) && state.tick - sent.current.tuckAt >= 12) {
      if (h) h.sent = true;
      sent.current.tuckAt = state.tick;
      act(DH_TUCK);
    }
    const last = sent.current;
    const easing = Math.abs(last.lean) > DH3_TUCK_LEAN && hard <= DH3_TUCK_LEAN;
    // The lean goes first when it is what lets him fold.
    const a = easing && acts.current[0] === DH_TUCK ? undefined : acts.current.shift();
    if (a !== undefined) {
      last.act = true;
      last.count++;
      return { k: DH_INPUT_ACT, a, b: 0, c: 0 };
    }
    const steersByTilt = !drag.current?.steers && tilting();
    const busy = last.count > LOG_HEAD + (LOG_SHARE * state.tick) / world.runTicks;
    const gap = steersByTilt || busy ? DOWNHILL_TILT_TICKS : 1;
    if (!last.act && (lean === last.lean || state.tick - last.at < gap)) return { k: DH_INPUT_LEAN, a: last.lean, b: 0, c: 0 };
    sent.current = { ...last, lean, at: state.tick, act: false, count: last.count + 1 };
    return { k: DH_INPUT_LEAN, a: lean, b: 0, c: 0 };
  };

  const tickInput = (state: DownhillState): PointerPayload | null => {
    tickNow.current = state.tick;
    tucked.current = state.tuck === 1;
    tally.current?.show(state);
    if (race) {
      thumb.tilt = tilting() ? tiltLean.current : null;
      return thumb.tick(state.tick);
    }
    if (!started.current) return null;
    if (long) return longTick(state);
    // A finger held still long enough tucks.
    const h = hold.current;
    if (h && !h.sent && !tucked.current && state.tick - h.since >= DOWNHILL_HOLD_TICKS) {
      h.sent = true;
      act(DH_TUCK);
    }
    const a = acts.current.shift();
    if (a !== undefined) return { k: DH_INPUT_ACT, a, b: 0, c: 0 };
    return { k: DH_INPUT_LEAN, a: wanted(), b: 0, c: 0 };
  };

  return (
    <ArcadeCanvasStage
      fingers="next"
      diagKey="downhill"
      rival={rivalRead}
      label={race ? `${DOWNHILL_NAME}: drag left or right to lean the skier through the gates; swipe down and lift to push with the poles, drag down and hold to tuck` : `${DOWNHILL_NAME}: drag left or right to lean the skier through the gates; swipe down to push, hold still to tuck`}
      // A missed gate's two seconds come off the clock the moment it is missed.
      clockTick={race ? downhillTime : undefined}
      background={DOWNHILL_BG}
      fitWorld
      scene={long ? downhillDayScene : downhillScene}
      ambient={downhillAmbient}
      sounds={sounds}
      // The finishes play out in the world before the reveal (the gallery: the hockey stop, the bulbs and UNDER PAR on a
      // finish; the floodlights going out and TIME at the buzzer). Display only: the answer is the run as it ended.
      endHoldMs={(state: DownhillState) => (long && state.ended ? downhill3HoldMs(state) : state.ended === 1 ? DOWNHILL_WIN_HOLD_MS : state.ended === 2 ? DOWNHILL_LOSS_HOLD_MS : 0)}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={DOWNHILL_WORLD_W}
      worldH={DOWNHILL_WORLD_H}
      game={game}
      checkpoint={downhillCheckpoint}
      interval={DH_CHECKPOINT_INTERVAL}
      encodeRun={encodeDownhillRun}
      pointer={(kind, x, y) => pointer(kind, x, y)}
      tickInput={tickInput}
      view3d="downhill"
      view3dFill={long}
      // The flags and the tilt icon stand along the play area's own top edge, past the world's box when that is narrower.
      overlayBelowWorld={long}
      keys={(kind, key) => {
        if (race) return thumb.key(kind, key);
        if (key === "ArrowUp" || key === " " || key === "Space" || key === "Spacebar") {
          started.current = true;
          if (kind === "down") act(DH_PUSH);
          return true;
        }
        if (key === "ArrowDown") {
          started.current = true;
          if (kind === "down" && !held.current.has(key) && !long) act(DH_TUCK);
          if (kind === "up") act(DH_STAND);
          if (kind === "down") held.current.add(key);
          else held.current.delete(key);
          return true;
        }
        if (key !== "ArrowLeft" && key !== "ArrowRight") return false;
        started.current = true;
        if (kind === "down") held.current.add(key);
        else held.current.delete(key);
        return true;
      }}
      overlay={
        <>
          {race ? <DownhillTally ref={tally} gates={flags} /> : null}
          {race ? <DownhillRaceBoard ref={board} /> : null}
          {world.cleanMax ? <DownhillTally ref={tally} gates={DOWNHILL_LEVELS_V4[downhillLevelOf(level)].gates} /> : null}
          <TiltButton icon={long} status={tilt.status} onTap={() => (tilt.status === "on" ? tilt.stop() : void tilt.start())} />
        </>
      }
      onSubmit={(answer) => {
        // The device's best at this level, for the next run's splits (downhillRev 2 on; display only).
        if (data && downhillRace(rev)) saveDownhillBest(replayDownhillRun(data.seed, answer, level, rev, parAt).state);
        onSubmit(answer);
      }}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/** How long the finishes play in the world before the reveal (ms): the gallery's win and loss timelines. */
export const DOWNHILL_WIN_HOLD_MS = 3800;
export const DOWNHILL_LOSS_HOLD_MS = 3000;

/** The reveal's headline for a replayed run. */
export function downhillLine(r: Pick<DownhillResult, "finished" | "time" | "par" | "gates" | "gold" | "poles" | "state">): string {
  const total = downhillGateCount(r.state);
  // On the race a pole knocked flat is well taken.
  if (r.state.ski) return `${r.finished ? `Finished in ${downhillClock(downhillTime(r.state))} (best run ${downhillClock(r.par)})` : "Out of time"} · ${r.gates} of ${total} gates${r.state.ski.falls ? ` · ${r.state.ski.falls} fall${r.state.ski.falls === 1 ? "" : "s"}` : ""}`;
  if (downhillRace(r.state.rev))
    return `${r.finished ? `Finished in ${downhillClock(downhillTime(r.state))} (par ${downhillClock(r.par)})` : "Out of time"} · ${r.gates} of ${total} gates${r.poles ? ` · ${r.poles} pole${r.poles === 1 ? "" : "s"} hit` : ""}`;
  const how = r.finished ? `Finished in ${downhillClock(r.time)} (par ${downhillClock(r.par)})` : "Out of time";
  return `${how} · ${r.gates} of ${total} gates · ${r.gold} of ${DH_GOLD} gold${r.poles ? ` · ${r.poles} pole${r.poles === 1 ? "" : "s"} hit` : ""}`;
}

function DownhillReveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  // The run's picture (the gallery's reveal): the same the arcade reveal draws over the stored breakdown.
  return myAnswer && downhillDealOf(puzzle) ? <DownhillRunPicture puzzle={puzzle} myAnswer={myAnswer} /> : null;
}

/**
 * Everything a PuzzleDefinition needs but key ("downhill"), category (Sports, added in the second half) and generate
 * (`generateDownhill(roomSeed, level)` from src/lib/duel/downhill.server.ts). `timeLimitMs` is the round's clock.
 */
export const downhillPuzzleParts = {
  name: DOWNHILL_NAME,
  timeLimitMs: DOWNHILL_TIME_MS,
  revealMs: 6_000,
  /** Graded by the server's replay, never by the phone. */
  check: () => false,
  revealHeading: "Your run",
  instructions: {
    goal: "Race five others down one long mountain in 90 seconds. Miss a gate and two seconds are gone.",
    how: [
      { action: "Drag sideways", detail: "to lean. Start each turn early and hold one long arc; a jerk of the thumb skids and slows you." },
      { action: "Swipe down and lift", detail: "to push with both poles while you are slow, in a steady rhythm." },
      { action: "Drag down and hold", detail: "to tuck for speed, and to stay low over the rolls." },
      { action: "Lean over a gate's pole", detail: "and it goes flat for a little extra speed. Hit it upright and you fall." },
      { action: "Tilt:", detail: "tap the round phone icon, top right, to steer by tilting the phone; your finger still pushes and tucks." },
    ],
    score: "Course: finish for all 150; short of it, up to 149 by how far down you got. Time: finish by the best run's time for all 50, down to none at 90 seconds. Total 200.",
  } satisfies PuzzleInstructions,
  IntroExample: DownhillIntroExample,
  Stage: DownhillStage,
  Reveal: DownhillReveal,
  RunPicture: DownhillRunPicture,
};

export { DownhillStage, DownhillReveal, DownhillIntroExample };

/** The seed is dealt on the server from the level's proved list; every run is replayed there for scoring. */
export const downhillPuzzle: PuzzleDefinition = {
  key: "downhill",
  category: "arcade",
  ...downhillPuzzleParts,
  roundEnd: arcadeRoundEnd(downhillRoundEnd),
  name: gameDisplayName("downhill"),
  generate: () => ({ type: "downhill", seed: 1, downhillRev: DOWNHILL_REV, timeLimitMs: DOWNHILL5_TIME_MS }) satisfies DownhillPuzzleData,
};
