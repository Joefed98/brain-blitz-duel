import { RETRO_PAYOFF_MS, WORLD_END_MS, retroFinishHoldMs } from "@/lib/arcade/retroFx.renderer";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import { puzzleLevel } from "@/lib/levels/levels";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { beatWorldH, BEAT_REV_STREAK25 } from "@/lib/arcade/beat";
import { BEAT_REV_SONG, SONG_TRACKS, SONG_GOLD, songLead, songTrackOf } from "@/lib/arcade/beatSong";
import { auditEventAt } from "@/lib/arcade/auditInput";
import { demoCut } from "@/lib/arcade/demoFeed";
import { ArcadeArenaSlot } from "@/components/puzzles/ArcadeArenaSlot";
import { useArenaThreeView } from "@/components/puzzles/useArenaThreeView";
import { threeConditionsHold } from "@/lib/three/gate";
import { drawBeatHighwayOverlay } from "@/lib/arcade/beatHighway.renderer";
import { BEAT_FINISH_MS, beatOutcome } from "@/lib/arcade/beatSignal.renderer";
import { signedEndHoldMs } from "@/lib/arcade/signedEnd.renderer";
import { BeatBox } from "@/components/roundEnd/retro/BeatBox";
import { beatBoxLine } from "@/components/roundEnd/retro/lines";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useArcadeFrameTiming } from "@/components/puzzles/useArcadeFrameTiming";
import { beatLaneAt, beatLaneAtOf } from "@/components/puzzles/tapMapping";
import { appendClientCounters, arcadeCounters } from "@/lib/arcade/diagnostics";
import { recordInput, inputAt } from "@/lib/arcade/engine";
import { arcadeDelta, reportArcadeTick, resetArcadeClock } from "@/lib/arcade/clock";
import { useEffect, useRef, useState, useMemo } from "react";
import { useGameKeys } from "@/lib/desktop";

/**
 * The lane a desktop key plays (stage 3 of the Retro overhaul): D F J K on four lanes, D F Space J K on five; D5's ladder
 * (23 Nov 2026, beatRev 13's levels): F Space J on three, S D F J K L on six; −1 for any other key.
 */
function beatKeyLane(key: string, lanes: number): number {
  const order = lanes >= 6 ? ["s", "d", "f", "j", "k", "l"] : lanes >= 5 ? ["d", "f", " ", "j", "k"] : lanes <= 3 ? ["f", " ", "j"] : ["d", "f", "j", "k"];
  return order.indexOf(key);
}

import {
  MAX_CATCH_UP_TICKS,
  TICK_MS,
  TICKS_PER_SECOND,
  type ArcadeInputEvent,
  type CanvasSize,
} from "@/lib/arcade/engine";
import {
  beatCheckpoint,
  beatGameFor,
  BEAT_INPUT_SWIPE,
  BEAT_EIGHTH_TICKS,
  BEAT_BG,
  BEAT_CHECKPOINT_INTERVAL,
  BEAT_FIRST_BEAT,
  BEAT_GOLD,
  BEAT_INPUT_RELEASE,
  BEAT_INPUT_TAP,
  BEAT_LANE_COLOURS,
  BEAT_RUN_TICKS,
  BEAT_WORLD_W,
  beatWorldHFor,
  type BeatState,
  BEAT_HUD_H,
  BEAT_INPUT_FEVER,
  BEAT_V9_RUN_TICKS,
  beatLanesAt,
  beatStdBonus,
  beatV9Bonus,
} from "@/lib/arcade/beat";
import { SOUND_MANIFEST } from "@/lib/fx/manifest";
import { expansionSounds } from "@/lib/fx/expansionSounds";

/**
 * beatRev 9's song runs past the recorded beat track (60 s). Since the phone notes (27 Oct 2026) the track
 * loops its groove (syncBeatTrack, beatTrackLoops), so it covers the whole song; only a file too short for
 * the groove still hands over to the synthesised beat (playBeatStep) about 2.5 s before its end.
 */
const TRACK_TICKS = Math.floor(((SOUND_MANIFEST.music_beat.ms / 1000) - 2.5) * TICKS_PER_SECOND);
import { decodeBeatRun, encodeBeatRun, replayBeatRun } from "@/lib/duel/beat";
import type { BeatPuzzleData } from "@/lib/duel/types";
import { beatTrackLoops, beatTrackReady, playBeatStep, songTrackReady, stopBeatTrack, stopSongTrack, syncBeatTrack, syncSongTrack } from "@/lib/sound";
import type { SoundId } from "@/lib/fx/manifest";
import { beatArtGame, beatScene, beatStageLanes } from "@/lib/arcade/beat.renderer";
import { beatSides } from "@/lib/arcade/signedSides.renderer";
import { beatSounds } from "@/lib/fx/gameSounds";
import { arcadeFeedback } from "@/lib/fx/arcade";
import { NO_SCROLL_STYLE, useNoTouchScroll } from "@/components/puzzles/noScroll";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { useArenaHudDraw } from "@/lib/gameFrame/arenaHud";
import { useLiveScorePublisher } from "@/lib/gameFrame/liveScorePublisher";
import { useFollowLog } from "@/lib/live/follow/useFollowLog";
import { holdRoundEnd } from "@/lib/roundEnd/run";

/** Fixed intro still: a note arriving at the hit line. */
/** Rev 2: the sideways finger travel (screen px) that counts as a swipe. */
const SWIPE_MIN_PX = 24;

/**
 * The intro still (the Retro overhaul, 15 Nov 2026: a real frame of today's game, not an old drawing): the dealt
 * stamp's own renderer a few seconds into a fixed track's run, with no input, the first notes falling to the lane buttons.
 */
function IntroExample() {
  const game = { ...beatGameFor(BEAT_REV_SONG), draw: beatArtGame.draw };
  return (
    <ArtStill
      game={game}
      worldW={BEAT_WORLD_W}
      worldH={beatWorldH(game.init(0))}
      ticks={300}
      input={null}
      caption="Tap a lane as its note reaches the line. When two panels show, tap left for Standard or right for Advanced."
    />
  );
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const hudDraw = useArenaHudDraw();
  const data: BeatPuzzleData | null = puzzle.type === "beat" ? puzzle : null;
  const seed = data?.seed ?? 1;
  // One game object per stamp and level (stage 3 of the Retro overhaul: a level wraps init; a new object each render
  // would restart the run).
  const beatGame = useMemo(() => beatGameFor(data?.beatRev, puzzleLevel(data)), [data?.beatRev, puzzleLevel(data)]);
  // beatRev 6: the taller lanes; every phone draws the stored revision's world.
  const BEAT_WORLD_H = beatWorldHFor(data?.beatRev);

  const wrap = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const frameTiming = useArcadeFrameTiming(canvas);
  const state = useRef<BeatState>(beatGame.init(seed));
  // beatRev 15 (the Retro redesign, 18 Dec 2026): the note highway fills the slot to the controls, drawn in 3D where the
  // phone allows (lib/three/games/beat3d.ts) with the 2D highway as the fallback; the sim is untouched. beatRev 16 draws
  // the signed look on its pixel grid (beatSignal.renderer.ts), 2D on every phone.
  const highway = data?.beatRev === BEAT_REV_STREAK25 || data?.beatRev === BEAT_REV_SONG;
  // beatRev 16 (22 Dec 2026): the round's own track, two layers played on the sim's clock (sound only).
  const song = data?.beatRev === BEAT_REV_SONG ? songTrackOf(seed) : null;
  const three = useArenaThreeView<BeatState>(highway && !song ? "beat" : undefined, !!data, state);
  const threeRef = useRef(three);
  threeRef.current = three;
  // The run's live score for the score bug, the Cabinet and a rated header (read only; stage 2a PR 2b).
  useLiveScorePublisher(() => beatGame.score(state.current));
  // Stage 3 PR 8: the log a finished player follows (read only).
  useFollowLog(() => ({ tick: (state.current as { tick?: number }).tick ?? 0, events: events.current }));
  const events = useRef<ArcadeInputEvent[]>([]);
  const checkpoints = useRef<ReturnType<typeof beatCheckpoint>[]>([]);
  const pending = useRef<ArcadeInputEvent[]>([]);
  /** Which lane each finger went down in, so its release is sent for that lane. */
  const fingers = useRef(new Map<number, number>());
  /** Rev 2: where each finger went down (screen px) and whether it has already swiped. */
  const swipeStarts = useRef(new Map<number, { x: number; done: boolean }>());
  const submitted = useRef(false);
  const [, forceRedraw] = useState(0);
  // Stage 12 N1: the lanes the stage shows, so the fill round it repaints only when they change.
  const [stageLanes, setStageLanes] = useState(4);
  const lanesRef = useRef(4);
  useNoTouchScroll(wrap);

  const lockedRef = useRef(locked);
  const submitRef = useRef(onSubmit);
  const draftRef = useRef(onDraftAnswer);
  lockedRef.current = locked;
  submitRef.current = onSubmit;
  draftRef.current = onDraftAnswer;

  const encode = (): string =>
    appendClientCounters(
      encodeRaw(),
      arcadeCounters("beat", state.current, beatGame.score(state.current)),
    );
  const encodeRaw = (): string =>
    encodeBeatRun({
      seed,
      claimedScore: beatGame.score(state.current),
      events: events.current,
      endTick: state.current.tick,
      checkpoints: checkpoints.current,
    });

  useEffect(() => {
    state.current = beatGame.init(seed);
    events.current = [];
    checkpoints.current = [];
    pending.current = [];
    submitted.current = false;
    lanesRef.current = beatStageLanes(state.current);
    setStageLanes(lanesRef.current);
    forceRedraw((n) => n + 1);
  }, [seed]);

  useEffect(() => {
    if (!data) return;
    let frame = 0;
    resetArcadeClock();
    let last = performance.now();
    let accumulator = 0;
    let draftAt = 0;
    // No generic combo sound on each hit (1 Nov 2026, Joe: the "perfect" sound): the lane's note is the hit's sound; the
    // combo pop, the PERFECT word and burst still show (docs/sound-cues/arcade-effects.md).
    const feedback = arcadeFeedback({ game: "beat", combo: false });
    const sounds = beatSounds();
    // beatRev 9's features (older rounds keep every counter at 0, so they stay silent).
    const featureSounds = expansionSounds<BeatState>([
      { count: (s) => s.fevers ?? 0, sound: "zap" },
      { count: (s) => s.goldsHit ?? 0, sound: "chime", volume: 0.7 },
      { count: (s) => s.doublesDone ?? 0, sound: "tick", volume: 0.7 },
      { count: (s) => Math.trunc((s.maxStreak ?? 0) / 10), sound: "ding", volume: 0.6 },
    ]);

    let lead = 1;
    let endedAt: number | null = null;
    const finish = () => {
      if (submitted.current) return;
      submitted.current = true;
      submitRef.current(encode());
    };

    // Stage 12 (Joe's rule, 5 Dec 2026): the hold covers the payoff after the game's own last moment, measured at the end.
    let endHold = RETRO_PAYOFF_MS;
    const loop = (time: number) => {
      frameTiming.begin(time);
      frame = arenaFrame(loop);
      const delta = arcadeDelta(time, last);
      last = time;
      // The staged intro demo's cut (demoFeed.ts; never in a live round): the run carries on from another moment.
      const cut = demoCut();
      if (cut) {
        state.current = cut.state as BeatState;
        events.current = [];
        submitted.current = false;
      }

      if (!beatGame.isOver(state.current) && !lockedRef.current) {
        accumulator += delta;
        let ticks = Math.floor(accumulator / TICK_MS);
        if (ticks > MAX_CATCH_UP_TICKS) ticks = MAX_CATCH_UP_TICKS;
        accumulator -= ticks * TICK_MS;
        for (let i = 0; i < ticks; i++) {
          // A tap between ticks applies on the next sim tick, logged as that tick.
          const queued = pending.current.shift() ?? null;
          const applied = queued ? { ...queued, t: state.current.tick + 1 } : null;
          recordInput(events.current, applied, beatGame.inputRanges);
          // The dev audit's bot log (auditInput.ts; never in a production build).
          { const audit = auditEventAt(state.current.tick + 1); if (audit) recordInput(events.current, audit, beatGame.inputRanges); }
          state.current = beatGame.step(
            state.current,
            inputAt(events.current, state.current.tick + 1),
          );
          if (state.current.tick % BEAT_CHECKPOINT_INTERVAL === 0) {
            checkpoints.current.push(beatCheckpoint(state.current));
          }
          // Sound is feedback only: the recorded track (syncBeatTrack, below) or, until it has
          // decoded or if it fails, a synthesised bass + hat loop from tick 0 (the lead-in bar
          // included, phone notes 27 Oct 2026); never required to play.
          if (song) {
            // beatRev 16's track is not decoded yet: the synthesised beat on its own grid, an eighth at a time.
            if (!songTrackReady(song.sound as SoundId) && state.current.tick % (song.step * 2) === 0) playBeatStep(state.current.tick / (song.step * 2));
          } else if (
            (!beatTrackReady() || (state.current.exp && !beatTrackLoops() && state.current.tick - BEAT_FIRST_BEAT >= TRACK_TICKS)) &&
            state.current.tick > 0 &&
            (state.current.tick - BEAT_FIRST_BEAT) % BEAT_EIGHTH_TICKS === 0
          ) {
            playBeatStep((state.current.tick - BEAT_FIRST_BEAT) / BEAT_EIGHTH_TICKS);
          }
          if (beatGame.isOver(state.current)) break;
        }
      }


      // Tempo's track follows the sim's own clock from the run's first tick (its lead-in bar before the
      // first beat); it fades out at the end or a lock-in.
      const live = !beatGame.isOver(state.current) && !lockedRef.current;
      const pastTrack = state.current.exp && !beatTrackLoops() && state.current.tick - BEAT_FIRST_BEAT >= TRACK_TICKS;
      const leftMs = ((beatGame.runTicks - state.current.tick) / TICKS_PER_SECOND) * 1000;
      if (song) {
        lead = songLead(lead, state.current);
        syncSongTrack(song.sound as SoundId, live ? state.current.tick / TICKS_PER_SECOND : null, leftMs, lead);
      } else syncBeatTrack(live && !pastTrack ? (state.current.tick - BEAT_FIRST_BEAT) / TICKS_PER_SECOND : null, leftMs);

      const shownLanes = beatStageLanes(state.current);
      if (shownLanes !== lanesRef.current) {
        lanesRef.current = shownLanes;
        setStageLanes(shownLanes);
      }
      reportArcadeTick(state.current.tick, beatGame.isOver(state.current));
      feedback(state.current, beatGame.isOver(state.current));
      sounds.frame(state.current, !beatGame.isOver(state.current) && !lockedRef.current);
      featureSounds(state.current, !beatGame.isOver(state.current) && !lockedRef.current);

      frameTiming.draw();
      const size = sizeCanvas();
      const context = canvas.current?.getContext("2d");
      if (size && context) {
        let view3d = threeRef.current.view.current;
        if (view3d && !threeConditionsHold()) {
          threeRef.current.fallback();
          view3d = null;
        }
        if (view3d) {
          try {
            view3d.draw(state.current, size, arcadeCanvasRatio(), time);
            context.clearRect(0, 0, size.width, size.height);
            hudDraw(() => drawBeatHighwayOverlay(context, state.current, size));
          } catch {
            threeRef.current.fallback();
            view3d = null;
          }
        }
        if (!view3d) hudDraw(() => beatArtGame.draw(context, state.current, size));
      }

      frameTiming.rendered();

      if (!submitted.current && time - draftAt >= 500) {
        draftAt = time;
        draftRef.current?.(encode());
      }

      // Stage 12 F4: the run's answer is fixed at the chart's end (sent as the draft at once) and submitted once its
      // finish has played (the RUN BANKED marquee, or FULL COMBO!; RETRO_PAYOFF_MS; display only).
      if (beatGame.isOver(state.current) && !submitted.current) {
        if (endedAt === null) {
          endedAt = time;
          // beatRev 15: its in-world finish (the gold chord, or the wind-down) plays before the marquee (WORLD_END_MS).
          // beatRev 16: its signed finish, then RUN BANKED (signedEnd.renderer.ts).
          endHold = holdRoundEnd(state.current, song ? signedEndHoldMs(beatOutcome(state.current), BEAT_FINISH_MS) : retroFinishHoldMs("beat") + (state.current.s25 && !reducedMotion() ? WORLD_END_MS : 0));
          draftRef.current?.(encode());
        } else if (time - endedAt >= endHold) finish();
      }
      frameTiming.end();
    };

    frame = arenaFrame(loop);
    return () => {
      cancelArenaFrame(loop, frame);
      sounds.stop();
      if (song) stopSongTrack(song.sound as SoundId);
      else stopBeatTrack(true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed, data]);

  const sizeCanvas = (): CanvasSize | null => {
    const node = canvas.current;
    const box = wrap.current?.getBoundingClientRect();
    if (!node || !box || box.width < 1 || box.height < 1) return null;
    const ratio = arcadeCanvasRatio();
    const width = Math.round(box.width);
    const height = Math.round(box.height);
    if (node.width !== Math.round(width * ratio) || node.height !== Math.round(height * ratio)) {
      node.width = Math.round(width * ratio);
      node.height = Math.round(height * ratio);
      node.style.width = `${width}px`;
      node.style.height = `${height}px`;
    }
    const ctx = node.getContext("2d");
    if (!ctx) return null;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    return { width, height };
  };

  /** Which lane the finger is in, from the sim's own mapping. */
  const laneAt = (event: React.PointerEvent<HTMLCanvasElement>): number => {
    // beatRev 9: four or five lanes across the same width, as the stage draws them on the next tick (beatRev 13's
    // levels: three, five or six all song).
    if (state.current.exp) return beatLaneAtOf(event.currentTarget.getBoundingClientRect(), event.clientX, beatLanesAt(state.current, state.current.tick + 1));
    return beatLaneAt(event.currentTarget.getBoundingClientRect(), event.clientX);
  };

  const liftFinger = (pointerId: number) => {
    const lane = fingers.current.get(pointerId);
    fingers.current.delete(pointerId);
    swipeStarts.current.delete(pointerId);
    if (lane === undefined || submitted.current) return;
    pending.current.push({ t: 0, k: BEAT_INPUT_RELEASE, a: lane, b: 0, c: 0, d: 0 });
  };

  // Desktop lane keys (stage 3 of the Retro overhaul): D F J K for four lanes, D F Space J K for five; a held key is a
  // held finger (hold notes), ← / → flick the lane last pressed, Enter starts fever. The same inputs a tap sends.
  const keyLanes = useRef(new Map<string, number>());
  const lastKeyLane = useRef(0);
  useGameKeys((kind, key) => {
    if (locked || submitted.current || beatGame.isOver(state.current)) return false;
    if (kind === "down" && key === "Enter" && state.current.exp && !state.current.song) {
      pending.current.push({ t: 0, k: BEAT_INPUT_FEVER, a: 0, b: 0, c: 0, d: 0 });
      return true;
    }
    if (kind === "down" && (key === "ArrowLeft" || key === "ArrowRight") && data?.beatRev) {
      pending.current.push({ t: 0, k: BEAT_INPUT_SWIPE, a: lastKeyLane.current, b: key === "ArrowRight" ? 1 : 0, c: 0, d: 0 });
      return true;
    }
    if (kind === "up") {
      const lane = keyLanes.current.get(key);
      if (lane === undefined) return false;
      keyLanes.current.delete(key);
      pending.current.push({ t: 0, k: BEAT_INPUT_RELEASE, a: lane, b: 0, c: 0, d: 0 });
      return true;
    }
    const lanes = state.current.exp ? beatLanesAt(state.current, state.current.tick + 1) : 4;
    const lane = beatKeyLane(key, lanes);
    if (lane < 0) return false;
    if (keyLanes.current.has(key)) return true;
    keyLanes.current.set(key, lane);
    lastKeyLane.current = lane;
    pending.current.push({ t: 0, k: BEAT_INPUT_TAP, a: lane, b: 0, c: 0, d: 0 });
    return true;
  });

  if (!data) return null;

  return (
    <ArcadeArenaSlot portraitFill={highway} width={BEAT_WORLD_W} height={BEAT_WORLD_H} scene={data.beatRev === BEAT_REV_SONG ? beatSides : beatScene(BEAT_WORLD_H, stageLanes)} sceneKey={stageLanes}>
      <div
        ref={wrap}
        data-fill-slot={highway ? "" : undefined}
        data-game-arena="canvas" className="relative min-h-0 w-full flex-1 overflow-hidden rounded-xl"
        style={NO_SCROLL_STYLE}
      >
        {three.canvas ? <canvas ref={three.canvas} data-arena-3d="" className="pointer-events-none absolute inset-0 h-full w-full" /> : null}
        <canvas role="img"
          ref={canvas}
          className="puzzle-board relative block h-full w-full rounded-xl"
          style={{ ...NO_SCROLL_STYLE, background: three.shown ? "transparent" : BEAT_BG }}
          aria-label={gameDisplayName("beat")}
          onPointerDown={(event) => {
            event.preventDefault();
            if (locked || submitted.current || beatGame.isOver(state.current)) return;
            // beatRev 9: a tap on the fever meter (the HUD strip above the lanes) asks for fever.
            if (state.current.exp && !state.current.song) {
              const box = event.currentTarget.getBoundingClientRect();
              if (((event.clientY - box.top) / box.height) * BEAT_WORLD_H < BEAT_HUD_H) {
                pending.current.push({ t: 0, k: BEAT_INPUT_FEVER, a: 0, b: 0, c: 0, d: 0 });
                return;
              }
            }
            event.currentTarget.setPointerCapture(event.pointerId);
            const lane = laneAt(event);
            fingers.current.set(event.pointerId, lane);
            swipeStarts.current.set(event.pointerId, { x: event.clientX, done: false });
            pending.current.push({ t: 0, k: BEAT_INPUT_TAP, a: lane, b: 0, c: 0, d: 0 });
          }}
          onPointerMove={(event) => {
            // Rev 2: a sideways flick of at least 24 px is one swipe, in the lane the finger went down in.
            if (!data?.beatRev) return;
            const start = swipeStarts.current.get(event.pointerId);
            const lane = fingers.current.get(event.pointerId);
            if (!start || start.done || lane === undefined || submitted.current) return;
            const dx = event.clientX - start.x;
            if (Math.abs(dx) < SWIPE_MIN_PX) return;
            start.done = true;
            pending.current.push({ t: 0, k: BEAT_INPUT_SWIPE, a: lane, b: dx > 0 ? 1 : 0, c: 0, d: 0 });
          }}
          onPointerUp={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              event.currentTarget.releasePointerCapture(event.pointerId);
            }
            liftFinger(event.pointerId);
          }}
          onPointerCancel={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              event.currentTarget.releasePointerCapture(event.pointerId);
            }
            liftFinger(event.pointerId);
          }}
        />
      </div>
    </ArcadeArenaSlot>
  );
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "beat") return null;
  // The run's own level (beatRev 13's levels deal their own lanes and chart; D5's ladder, 23 Nov 2026).
  const result = replayBeatRun(puzzle.seed, myAnswer ?? "", puzzle.beatRev, puzzleLevel(puzzle));

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <div className="flex shrink-0 items-end gap-1">
        {BEAT_LANE_COLOURS.map((colour, lane) => (
          <span
            key={colour}
            className="w-5 rounded-sm"
            style={{ background: colour, height: 10 + lane * 4 }}
          />
        ))}
      </div>
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">
        {result.hits} / {result.noteCount} · {result.perfect} perfect · {result.misses} miss
        {result.misses === 1 ? "" : "es"}
      </p>
      <p className="shrink-0 text-center font-mono text-base text-muted-foreground">
        best combo {result.maxCombo} · {result.holdsDone} / {result.holds} holds
        {result.swipes > 0 ? ` · ${result.swipesHit} / ${result.swipes} swipes` : ""}
      </p>
      {result.state.song ? (
        <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">
          {`${SONG_TRACKS[result.state.song.track]!.name} · ${result.state.song.picks.filter((p) => p === SONG_GOLD).length} of 5 Advanced`}
        </p>
      ) : result.state.exp ? (
        <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">
          {`${result.state.fevers ?? 0} fever, ${result.state.goldsHit ?? 0} golden, ${result.state.doublesDone ?? 0} doubles, best streak ${result.state.maxStreak ?? 0} · ${result.state.std ? `bonuses +${beatStdBonus(result.state)}` : `skill ${beatV9Bonus(result.state).total}: +${beatV9Bonus(result.state).paid}`}`}
        </p>
      ) : null}
    </div>
  );
}

/** The chart comes from the round's seed; the run is replayed on the server. */
export const beatPuzzle: PuzzleDefinition = {
  key: "beat",
  name: gameDisplayName("beat"),
  category: "arcade",
  // beatRev 9's 75 s song (older rounds run 60 s and end there; their clock shows the extra 15 s unused).
  timeLimitMs: (BEAT_V9_RUN_TICKS / TICKS_PER_SECOND) * 1000 + 3000,
  revealMs: 6_000,
  generate: () => ({ type: "beat", seed: 1 }) satisfies BeatPuzzleData,
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  roundEnd: arcadeRoundEnd<BeatState>({ outcome: (s) => (s.song ? beatOutcome(s) : null), finishMs: BEAT_FINISH_MS, Box: BeatBox, marquee: true, line: beatBoxLine }),
};
