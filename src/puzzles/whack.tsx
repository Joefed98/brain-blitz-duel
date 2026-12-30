import { auditEventAt } from "@/lib/arcade/auditInput";
import { demoCut } from "@/lib/arcade/demoFeed";
import { speedLevelLine } from "@/lib/levels/speedLevels";
import { puzzleLevel } from "@/lib/levels/levels";
import { RevealCaption, RevealNumbers, RevealPanel } from "@/components/puzzles/SpeedRevealKit";
import { WHACK_STATUS_HIT, WHACK_STATUS_WRONG } from "@/lib/arcade/whack";
import { ArcadeArenaSlot } from "@/components/puzzles/ArcadeArenaSlot";
import { bonkArenaScene, drawBonkFinale, whackArtGame } from "@/lib/arcade/whack.renderer";
import { useGameKeys } from "@/lib/desktop";
import { drawLawnFinish, lawnHoleAt, lawnLayout, whackLawnArtGame } from "@/lib/arcade/whackLawn.renderer";
import {
  drawBonkFinish,
  drawBonkLive,
  fairHoleAt,
  fairLayout,
} from "@/lib/arcade/whackFair.renderer";
import { BonkBox } from "@/components/puzzles/bonk/BonkBox";
import { FairArt } from "@/components/puzzles/bonk/FairArt";
import { FairBanner, type FairNext } from "@/components/puzzles/bonk/FairBanner";
import { roundEndNow, roundEndProgress, useRoundEnd } from "@/lib/roundEnd/moment";
import { puzzleRoundEnd, runScoreOutcome } from "@/lib/roundEnd/types";
import { gameFx } from "@/lib/fx/kit";
import { END_OF_RUN_FX_SCORE, playOverlayFx, registerFxPreview, soundCue } from "@/components/puzzles/speedFx";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useArcadeFrameTiming } from "@/components/puzzles/useArcadeFrameTiming";
import { arcadeFeedback } from "@/lib/fx/arcade";
import { appendClientCounters, arcadeCounters } from "@/lib/arcade/diagnostics";
import { arcadeDelta, reportArcadeTick, resetArcadeClock } from "@/lib/arcade/clock";
import { useEffect, useMemo, useRef, useState } from "react";

import {
  inputAt,
  MAX_CATCH_UP_TICKS,
  recordInput,
  TICK_MS,
  type ArcadeInputEvent,
} from "@/lib/arcade/engine";
import {
  whackCheckpoint,
  whackGameFor,
  whackRule,
  WHACK_CHECKPOINT_INTERVAL,
  WHACK_GAP_PX,
  whackLevelCols,
  WHACK_INPUT_TAP,
  WHACK_BOMB,
  WHACK_RED,
  type WhackState,
  WHACK_STATUS_RETIRED,
  WHACK_STATUS_UP,
  whackComboMultiplier,
  whackColsOf,
  whackHolesOf,
  whackRowsOf,
  WHACK_REV_AGREED,
  WHACK_REV_LAWN,
} from "@/lib/arcade/whack";
import { encodeWhackRun, replayWhackRun, whackDepthDetail } from "@/lib/duel/whack";
import { WHACK_TIME_MS, type WhackPuzzleData } from "@/lib/duel/types";
import { playCorrect, playCueSlot, playTick, playWrong } from "@/lib/sound";
import { momentFrame } from "@/lib/fx/momentCues";
import { soundCue as dispatchPitched } from "@/lib/fx/soundCues";
import { demoHushed } from "@/lib/sound";

/** A cue at a pitch (speedFx's soundCue has none), hushed in intro demos as it is. */
function pitchedCue(cue: string, rate: number): void {
  if (!demoHushed()) dispatchPitched(cue, rate);
}
import { gridCellAt } from "@/components/puzzles/GridDrag";
import { NO_SCROLL_STYLE, useNoTouchScroll } from "@/components/puzzles/noScroll";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import { FinishTally, RUN_FINISH_MS, useFamilyFinish } from "@/components/puzzles/familyFinish";
import { OWN_END_MS } from "@/lib/fx/finishMoment";
import { perfectMomentName } from "@/lib/words/moments";
import type { PuzzleData } from "@/lib/duel/types";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { preloadSpeedArt, speedArtFor } from "@/lib/fx/speedArt";
import { useLiveScorePublisher } from "@/lib/gameFrame/liveScorePublisher";
import { useFollowLog } from "@/lib/live/follow/useFollowLog";

// The Speed overhaul's Blender sprites start loading with the game's chunk (during the round intro).
preloadSpeedArt(speedArtFor("bonk"));

/** The older rounds' rule box (14 Oct 2026), outlined in the rule's colour. */
function Banner({ red, flash }: { red: boolean; flash: boolean }) {
  return (
    <div
      data-bonk-banner="large"
      className={`mx-auto text-center font-display tracking-widest transition-transform duration-150 bonk-banner-large w-full max-w-[20rem] rounded-2xl border-2 border-current bg-card px-6 py-2.5 text-4xl font-black ${red ? "bonk-banner-red" : "bonk-banner-gold"} ${flash ? "ring-2 ring-current" : ""}`}
      // The Speed overhaul (15 Nov 2026): the flip slams the banner in (speed-overhaul.css, reduced motion: none).
      data-slam={flash ? "" : undefined}
    >
      {red ? "TAP RED" : "TAP GOLD"}
    </div>
  );
}

/** A hard hat for the lawn's banner (the gallery's). */
function BannerHat({ colour }: { colour: string }) {
  return (
    <svg viewBox="0 0 30 30" aria-hidden="true">
      <path d="M4 21 Q4 7 15 7 Q26 7 26 21 Z" fill={colour} />
      <rect x="2" y="20" width="26" height="4" rx="2" fill={colour} />
      <rect x="13" y="7" width="4" height="13" rx="2" fill="#0006" />
    </svg>
  );
}

/**
 * whackRev 7's rule banner (the Speed redesign, Joe's gallery #718): pinned over the lawn at a fixed 48 px, a hard hat
 * either side; the flip turns it to the new colour and says "Now tap red" (or gold) while the sweep runs down the lawn.
 */
function LawnBanner({ red, flash }: { red: boolean; flash: boolean }) {
  const colour = red ? "#FF5A6E" : "#F2C75C";
  return (
    <div data-bonk-banner="lawn" data-bonk-rule={red ? "red" : "gold"} className={`bonk-lawn-banner ${red ? "is-red" : "is-gold"}`} data-slam={flash ? "" : undefined} role="status">
      <BannerHat colour={colour} />
      <span>{flash ? (red ? "Now tap red" : "Now tap gold") : red ? "Tap red" : "Tap gold"}</span>
      <BannerHat colour={colour} />
    </div>
  );
}

/** The switch ahead for the banner, from the run's own schedule: whole seconds, and the ring, which runs down over the last three (signed). */
function fairNext(state: WhackState): FairNext | null {
  const { flips } = state.schedule, at = flips.findIndex((f) => state.tick < f);
  if (at < 0) return null;
  const left = flips[at]! - state.tick;
  return { seconds: Math.ceil(left / 60), left: Math.ceil(48 * Math.min(1, left / 180)) / 48 };
}

/** Fixed intro still: the hat to hit now, a gopher wearing it, one that isn't, and a hedgehog. */
function IntroExample() {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="bonk-fair-bar w-[290px] overflow-hidden rounded-xl"><FairBanner red={false} flash={false} next={STILL_NEXT} glow={null} /></div>
      <div className="bonk-fair-still">
        <FairArt figure="gopher-gold" /><FairArt figure="burrow" />
        <FairArt figure="hedgehog" /><FairArt figure="gopher-red" />
      </div>
    </div>
  );
}
const STILL_NEXT: FairNext = { seconds: 2, left: 0.66 };

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: WhackPuzzleData | null = puzzle.type === "whack" ? puzzle : null;
  const seed = data?.seed ?? 1;
  // whackRev 1 (scoring targets): the same play, its score lifted.
  // The Speed overhaul's levels: the level's schedule rides on the puzzle (absent: today's).
  const whackGame = whackGameFor(data?.whackRev, data?.bonkLevel);
  // D3's lawns (bonkLevel.cols): the board's burrows across and down, Normal's 4 by default.
  const lawnCols = whackLevelCols(data?.bonkLevel);
  // whackRev 7 (the Speed redesign): the dusk garden's portrait lawn, filling the arena down to the controls.
  const agreed = data?.whackRev === WHACK_REV_AGREED;
  const lawn = data?.whackRev === WHACK_REV_LAWN || agreed;
  // whackRev 8's signed look (December 2026): the fairground lawn, edge to edge under the Now / Next banner.
  const artGame = lawn ? whackLawnArtGame : whackArtGame;
  const end = useRoundEnd("whack");

  const wrap = useRef<HTMLDivElement | null>(null);
  const board = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const frameTiming = useArcadeFrameTiming(canvas);
  // The clock and the countdown render often. Build the opening schedule
  // once, never in an eager useRef argument on each of those renders.
  const [opening] = useState(() => whackGame.init(seed));
  const activeSeed = useRef(seed);
  const state = useRef<WhackState>(opening);
  // Changed with Joe's approval, 1 Dec 2026 (stage 3 PR 2: the race strip).
  useLiveScorePublisher(() => whackGame.score(state.current));
  // Stage 3 PR 8: the log a finished player follows (read only).
  useFollowLog(() => ({ tick: (state.current as { tick?: number }).tick ?? 0, events: events.current }));
  const events = useRef<ArcadeInputEvent[]>([]);
  const checkpoints = useRef<ReturnType<typeof whackCheckpoint>[]>([]);
  const pending = useRef<ArcadeInputEvent[]>([]);
  const submitted = useRef(false);
  const [hud, setHud] = useState({ hits: 0, wrong: 0, next: 0, red: false, flash: false, combo: 1, diamonds: 0, ahead: null as FairNext | null });
  // Stage 12 F2: the run's end (the sim's own end, or the room's lock) shows the hit tally on every run.
  const [runOver, setRunOver] = useState(false);
  useNoTouchScroll(wrap);

  // The older square board keeps its shared grid mapping. The lawn has 3–6
  // perspective rows, so name the same row-major hole as lawnHoleAt.
  useGameKeys((kind, key, event) => {
    const rows = ["12345", "qwert", "asdfg", "zxcvb", "67890", "yuiop"];
    const row = rows.findIndex((keys) => key.length === 1 && keys.includes(key));
    if (row < 0 || row >= whackRowsOf(state.current)) return false;
    const col = rows[row]!.indexOf(key);
    const cols = whackColsOf(state.current);
    if (col >= cols) return false;
    if (kind === "down" && !event.repeat && !locked && !submitted.current && !whackGame.isOver(state.current)) {
      pending.current.push({ t: 0, k: WHACK_INPUT_TAP, a: row * cols + col, b: 0, c: 0, d: 0 });
    }
    return true;
  }, lawn);

  /** End-of-run finale over the board (presentation only; never delays the submit). */
  const fireFinale = () => {
    const node = board.current;
    if (!node) return;
    const box = node.getBoundingClientRect();
    if (box.width < 1) return;
    if (lawn) {
      // whackRev 7: the lawn's own win, the crowned gopher in a gold glow (and the kit's particles).
      soundCue("whack.finale");
      playCueSlot("whack.crown");
      gameFx("win", node, { silent: true });
      playOverlayFx({ rect: box, ms: 1100, draw: ({ ctx, ms, reduced }) => drawLawnFinish(ctx, true, ms, box.width, box.height, reduced) });
      return;
    }
    const lift = Math.round(box.height * 0.22);
    soundCue("whack.finale");
    playOverlayFx({
      rect: new DOMRect(box.left, box.top - lift, box.width, box.height + lift),
      ms: 1100,
      draw: ({ ctx, ms, reduced }) => drawBonkFinale(ctx, ms, box.width, box.height, lift, reduced, whackLevelCols(data?.bonkLevel)),
    });
  };
  useEffect(() => registerFxPreview("whack", fireFinale), []);
  /** whackRev 7's loss: the hedgehog curls up in the middle burrow under a red glow, before the tally (OWN_END_MS). */
  const fireLoss = () => {
    const node = board.current;
    if (!node) return;
    const box = node.getBoundingClientRect();
    if (box.width < 1) return;
    playCueSlot("whack.curl");
    playOverlayFx({ rect: box, ms: 900, draw: ({ ctx, ms, reduced }) => drawLawnFinish(ctx, false, ms, box.width, box.height, reduced) });
  };

  const lockedRef = useRef(locked);
  const submitRef = useRef(onSubmit);
  const draftRef = useRef(onDraftAnswer);
  lockedRef.current = locked;
  submitRef.current = onSubmit;
  draftRef.current = onDraftAnswer;

  const encodeRaw = (): string =>
    encodeWhackRun({
      seed,
      claimedScore: whackGame.score(state.current),
      events: events.current,
      endTick: state.current.tick,
      checkpoints: checkpoints.current,
    });
  const encode = (): string =>
    appendClientCounters(
      encodeRaw(),
      arcadeCounters("whack", state.current, whackGame.score(state.current)),
    );

  useEffect(() => {
    if (activeSeed.current === seed) return;
    activeSeed.current = seed;
    state.current = whackGame.init(seed);
    events.current = [];
    checkpoints.current = [];
    pending.current = [];
    submitted.current = false;
  }, [seed, whackGame]);

  useEffect(() => {
    if (!data) return;
    let frame = 0;
    resetArcadeClock();
    let last = performance.now();
    let accumulator = 0;
    let draftAt = 0;
    const feedback = arcadeFeedback({
      game: "whack",
      completeCue: (s) =>
        whackGame.score(s as WhackState) >= END_OF_RUN_FX_SCORE ? "whack.finale" : null,
    });
    let hits = state.current.hits;
    let wrong = state.current.wrong;
    let bombs = state.current.bombs;
    let popped = state.current.next;
    let empty = state.current.empty;
    let sunk = 0;
    let flashUntil = 0;
    let shown = { hits: -1, wrong: -1, next: -1, red: false, flash: false, combo: 1, diamonds: 0, ahead: null as FairNext | null };
    // whackRev 3: the combo's multiplier and the diamonds (rising, taken).
    let multiplier = 1;
    let diamondsUp = 0;
    let diamondHits = 0;

    const loop = (time: number) => {
      frameTiming.begin(time);
      frame = arenaFrame(loop);
      const delta = arcadeDelta(time, last);
      last = time;
      // The staged intro demo's cut (demoFeed.ts; never in a live round): the run carries on from another moment.
      const cut = demoCut();
      if (cut) {
        state.current = cut.state as WhackState;
        events.current = [];
        submitted.current = false;
      }
      if (!whackGame.isOver(state.current) && !lockedRef.current) {
        accumulator += delta;
        let ticks = Math.floor(accumulator / TICK_MS);
        if (ticks > MAX_CATCH_UP_TICKS) ticks = MAX_CATCH_UP_TICKS;
        // The round's clock can end first: its answer has gone, so the board holds still under the finish and the box.
        if (agreed && roundEndNow("whack")) ticks = 0;
        accumulator -= ticks * TICK_MS;
        for (let i = 0; i < ticks; i++) {
          const queued = pending.current.shift() ?? null;
          const applied = queued ? { ...queued, t: state.current.tick + 1 } : null;
          recordInput(events.current, applied, whackGame.inputRanges);
          // The dev audit's played log (auditInput.ts; scripts/shots capture drivers; never in a production build).
          { const audit = auditEventAt(state.current.tick + 1); if (audit) recordInput(events.current, audit, whackGame.inputRanges); }
          state.current = whackGame.step(
            state.current,
            inputAt(events.current, state.current.tick + 1),
          );
          if (state.current.tick % WHACK_CHECKPOINT_INTERVAL === 0) {
            checkpoints.current.push(whackCheckpoint(state.current));
          }
          // The Speed overhaul (15 Nov 2026): the rule flip is the game's biggest moment: a whistle, the banner
          // slamming in and every burrow rim flashing the new hat colour (the renderer, whackFlipRims).
          if (state.current.schedule.flips.includes(state.current.tick)) {
            soundCue("whack.whistle");
            soundCue("whack.slam");
            if (lawn) playCueSlot("whack.sweep");
            flashUntil = time + 600;
          }
          if (whackGame.isOver(state.current)) break;
        }
      }
      // Success-effect cues (bonks streak, twenty clean); their own file stands in for the chime.
      const quiet = momentFrame("whack", state.current);
      if (state.current.hits > hits) {
        hits = state.current.hits;
        // A cartoon bonk, a step higher each right hit in a row (to the 8th).
        if (!quiet.has("correct")) pitchedCue("whack.bonk", 1 + 0.06 * Math.min(8, Math.max(0, (state.current.dp?.combo ?? state.current.ag?.streak ?? 1) - 1)));
      }
      // A bomb tapped flashes its hole red (it was silent: wrong taps play their own sound).
      if (state.current.bombs > bombs) {
        bombs = state.current.bombs;
        if (lawn) gameFx("wrong", board.current, { silent: true });
        // The Speed overhaul: a heavy "wrong" of its own; the explosion until its file loads.
        if (!playCueSlot("whack.hedgehog")) soundCue("whack.bomb");
      }
      // A gopher rises (a hedgehog has its own careful-now cue); one left unbonked sinks away.
      if (state.current.next > popped) {
        const risen = state.current.schedule.kind.slice(popped, state.current.next);
        popped = state.current.next;
        const live = !whackGame.isOver(state.current);
        if (live && risen.includes(WHACK_BOMB)) soundCue("whack.hedgehogUp");
        else if (live) soundCue("whack.popUp");
      }
      // A tap on an empty hole costs 3 points.
      if (state.current.empty > empty) {
        empty = state.current.empty;
        if (lawn) gameFx("wrong", board.current, { silent: true });
        soundCue("whack.emptyTap");
      }
      const retired = state.current.status.filter((status) => status === WHACK_STATUS_RETIRED).length;
      if (retired > sunk) soundCue("whack.sink");
      sunk = retired;
      if (state.current.wrong > wrong) {
        wrong = state.current.wrong;
        if (lawn) gameFx("wrong", board.current, { silent: true });
        soundCue("whack.wrongHat");
      }
      const dp = state.current.dp;
      if (dp) {
        const live = !whackGame.isOver(state.current);
        const up = dp.status.filter((status) => status === WHACK_STATUS_UP).length + dp.hits;
        if (up > diamondsUp && live) pitchedCue("whack.popUp", 1.6);
        diamondsUp = Math.max(diamondsUp, up);
        if (dp.hits > diamondHits) {
          diamondHits = dp.hits;
          soundCue("whack.diamond");
        }
        const m = whackComboMultiplier(dp.combo);
        if (m > multiplier && live) pitchedCue("whack.bonkStreak", 1 + 0.08 * m);
        multiplier = m;
      }
      const next = {
        hits,
        wrong,
        next: state.current.next,
        red: whackRule(state.current.schedule.flips, state.current.tick) === WHACK_RED,
        flash: time < flashUntil,
        combo: multiplier,
        diamonds: diamondHits,
        // whackRev 8: the switch ahead, for the banner's Next.
        ahead: agreed ? fairNext(state.current) : null,
      };
      // The fairground banner only displays the hats, switch and ring.
      // Every tap and appearance still goes through the canvas and cues.
      const tallyChanged =
        !agreed &&
        (next.hits !== shown.hits ||
          next.wrong !== shown.wrong ||
          next.next !== shown.next ||
          next.combo !== shown.combo ||
          next.diamonds !== shown.diamonds);
      if (
        tallyChanged ||
        next.red !== shown.red ||
        next.flash !== shown.flash ||
        next.ahead?.seconds !== shown.ahead?.seconds ||
        next.ahead?.left !== shown.ahead?.left
      ) {
        shown = next;
        setHud(next);
      }

      reportArcadeTick(state.current.tick, whackGame.isOver(state.current));
      feedback(state.current, whackGame.isOver(state.current));
      frameTiming.draw();
      const node = canvas.current;
      const box = board.current?.getBoundingClientRect();
      if (node && box && box.width > 1) {
        const ratio = arcadeCanvasRatio();
        const width = Math.round(box.width);
        const height = Math.round(box.height);
        if (node.width !== Math.round(width * ratio) || node.height !== Math.round(height * ratio)) {
          node.width = Math.round(width * ratio);
          node.height = Math.round(height * ratio);
        }
        const ctx = node.getContext("2d");
        if (ctx) {
          ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
          // The registered finish draws over the ended run; the box stands over its last frame.
          const moment = agreed ? roundEndNow("whack") : null;
          if (moment) drawBonkFinish(ctx, state.current, moment.outcome, moment.phase === "finish" ? roundEndProgress(moment, performance.now()) : 1, { width, height });
          else if (agreed) drawBonkLive(ctx, state.current, { width, height }, ratio);
          else artGame.draw(ctx, state.current, { width, height });
        }
      }

      frameTiming.rendered();

      if (!submitted.current && time - draftAt >= 500) {
        draftAt = time;
        draftRef.current?.(encode());
      }
      if (whackGame.isOver(state.current) && !submitted.current) {
        submitted.current = true;
        submitRef.current(encode());
        setRunOver(true);
        // The signed look's finish is registered (roundEnd below), so its rounds have no older end beat.
        if (agreed) return void frameTiming.end();
        if (whackGame.score(state.current) >= END_OF_RUN_FX_SCORE) fireFinale();
        else if (lawn) fireLoss();
      }
      frameTiming.end();
    };
    frame = arenaFrame(loop);
    return () => cancelArenaFrame(loop, frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed, data]);

  // Joe's rule (5 Dec 2026): a run strong enough for Bonk's own finale (120+) keeps it untouched; the tally fills the rest.
  const tally = useFamilyFinish(!agreed && (runOver || locked) && whackGame.score(state.current) < END_OF_RUN_FX_SCORE, "whack", RUN_FINISH_MS, true, OWN_END_MS["whack"] ?? 0);

  if (!data) return null;
  const total = state.current.schedule.total;

  if (agreed)
    return (
      <div ref={wrap} data-stage-column="2" data-polish="whack" data-bonk-fair="" className="relative flex min-h-0 w-full flex-1 flex-col" style={NO_SCROLL_STYLE}>
        <div className="bonk-fair-bar">
          <FairBanner red={hud.red} flash={hud.flash && !runOver} next={runOver || locked || end ? null : hud.ahead} glow={end?.outcome.result === "win" ? "win" : null} />
        </div>
        <div data-bonk-lawn-slot="" data-arena-slot="" data-arena-fill="" className="bonk-fair-slot">
          <div data-game-arena="board" data-fill-slot="" className="flex min-h-0 flex-1">
            <div
              ref={board}
              className="puzzle-board relative h-full w-full"
              aria-label={`${gameDisplayName("whack")} lawn`}
              onPointerDown={(event) => {
                event.preventDefault();
                if (locked || submitted.current || whackGame.isOver(state.current)) return;
                const box = board.current?.getBoundingClientRect();
                if (!box || box.width < 1) return;
                const layout = fairLayout(box.width, box.height, whackColsOf(state.current), whackRowsOf(state.current));
                pending.current.push({ t: 0, k: WHACK_INPUT_TAP, a: fairHoleAt(layout, event.clientX - box.left, event.clientY - box.top), b: 0, c: 0, d: 0 });
              }}
            >
              <canvas ref={canvas} className="pointer-events-none absolute inset-0 h-full w-full" />
            </div>
          </div>
        </div>
      </div>
    );

  return (
    <div ref={wrap} data-stage-column="2" data-polish="whack" data-bonk-lawn={lawn ? "" : undefined} className="relative flex min-h-0 w-full flex-1 flex-col gap-2" style={NO_SCROLL_STYLE}>
      {lawn ? (
        <>
          <div data-bonk-figure="" className="bonk-lawn-figure">
              <>
                <span data-bonk-combo={hud.combo} className={hud.combo > 1 ? "bonk-lawn-combo is-on" : "bonk-lawn-combo"}>Combo ×{hud.combo}</span>
                <span data-bonk-diamonds="" className="bonk-lawn-diamonds">◆ {hud.diamonds}</span>
              </>
          </div>
          {runOver ? (
            <div className={`bonk-lawn-banner ${whackGame.score(state.current) >= END_OF_RUN_FX_SCORE ? "is-gold" : "is-red"}`} role="status">
              {whackGame.score(state.current) >= END_OF_RUN_FX_SCORE ? "Crowned" : state.current.bombs ? "Ouch!" : "Time ran out"}
            </div>
          ) : <LawnBanner red={hud.red} flash={hud.flash} />}
          <div data-bonk-lawn-slot="" data-arena-slot="" data-arena-fill="" className="bonk-lawn-slot">
            <div data-game-arena="board" className="flex min-h-0 flex-1">
              <div
                ref={board}
                className="puzzle-board relative h-full w-full"
                aria-label={`${gameDisplayName("whack")} lawn`}
                onPointerDown={(event) => {
                  event.preventDefault();
                  if (locked || submitted.current || whackGame.isOver(state.current)) return;
                  const box = board.current?.getBoundingClientRect();
                  if (!box || box.width < 1) return;
                  const layout = lawnLayout(box.width, box.height, whackColsOf(state.current), whackRowsOf(state.current));
                  const hole = lawnHoleAt(layout, event.clientX - box.left, event.clientY - box.top);
                  pending.current.push({ t: 0, k: WHACK_INPUT_TAP, a: hole, b: 0, c: 0, d: 0 });
                }}
              >
                <canvas ref={canvas} className="pointer-events-none absolute inset-0 h-full w-full" />
              </div>
            </div>
          </div>
        </>
      ) : (
        <>
      <Banner red={hud.red} flash={hud.flash} />
      {(data.whackRev ?? 0) >= 3 ? (
        // whackRev 3: the same one line, with the gold combo's multiplier and the diamonds taken.
        <p data-bonk-depth className="whitespace-nowrap text-center font-mono text-sm text-muted-foreground">
          Hits <span className="text-primary">{hud.hits}</span>/{total} · Wrong <span className="text-destructive">{hud.wrong}</span> · Combo{" "}
          <span data-bonk-combo={hud.combo} className={hud.combo > 1 ? "font-bold text-primary" : "text-foreground"}>×{hud.combo}</span> ·{" "}
          <span data-bonk-diamonds className={hud.diamonds > 0 ? "font-bold text-sky-300" : undefined}>◆{hud.diamonds}</span>
        </p>
      ) : (
        <p className="text-center font-mono text-sm text-muted-foreground">
          Hits <span className="text-primary">{hud.hits}</span> / {total} · Wrong{" "}
          <span className="text-destructive">{hud.wrong}</span>
        </p>
      )}
      {/* The square board at the largest fit, top-anchored (15 Oct 2026, display only; gridCellAt maps through the board). */}
      <ArcadeArenaSlot width={1} height={1} scene={bonkArenaScene} playCentre>
      <div data-game-arena="board" className="flex min-h-0 flex-1 items-center justify-center">
        <div
          ref={board}
          className="puzzle-board relative grid aspect-square max-h-full w-full"
          style={{
            gridTemplateColumns: `repeat(${lawnCols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${lawnCols}, minmax(0, 1fr))`,
            gap: WHACK_GAP_PX,
            minWidth: 4 * 72 + 3 * WHACK_GAP_PX,
          }}
          aria-label={`${gameDisplayName("whack")} board`}
          onPointerDown={(event) => {
            event.preventDefault();
            if (locked || submitted.current || whackGame.isOver(state.current)) return;
            const hole = gridCellAt(
              board.current,
              event.clientX,
              event.clientY,
              lawnCols,
              lawnCols,
            );
            if (hole === null) return;
            pending.current.push({ t: 0, k: WHACK_INPUT_TAP, a: hole, b: 0, c: 0, d: 0 });
          }}
        >
          <canvas ref={canvas} className="pointer-events-none absolute inset-0 h-full w-full" />
        </div>
      </div>
      </ArcadeArenaSlot>
        </>
      )}
      {tally ? (
        <FinishTally
          tone="speed"
          marks={[
            ...Array.from({ length: Math.min(40, hud.hits) }, () => "gold" as const),
            ...Array.from({ length: Math.min(8, hud.diamonds) }, () => "diamond" as const),
          ]}
          head={`${hud.hits} ${hud.hits === 1 ? "hit" : "hits"}`}
          sub={hud.diamonds > 0 ? `${hud.diamonds} ${hud.diamonds === 1 ? "diamond" : "diamonds"}` : `of ${total}`}
          moment={hud.diamonds > 0 ? perfectMomentName("whack") : null}
        />
      ) : null}
    </div>
  );
}

/** Stage 12's shared finish: the right targets bonked ("42 of 64 hits"), from the reveal's own replay. */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "whack") return null;
  const result = replayWhackRun(puzzle.seed, answer, puzzle.whackRev, puzzle.bonkLevel);
  return count(result.hits, result.totalTargets, "hits");
}

function fieldMap(puzzle: WhackPuzzleData, answer: string) {
  const wrongAt: number[] = [];
  const mark = (hole: number) => {
    wrongAt[hole] = (wrongAt[hole] ?? 0) + 1;
  };
  const fair = puzzle.whackRev === WHACK_REV_AGREED;
  const result = replayWhackRun(
    puzzle.seed,
    answer,
    puzzle.whackRev,
    puzzle.bonkLevel,
    fair ? mark : undefined,
  );
  const s = result.state;
  const hitsAt = Array.from({ length: whackHolesOf(s) }, () => 0);
  for (let i = 0; i < s.status.length; i++) {
    const hole = s.schedule.hole[i];
    if (hole === undefined) continue;
    if (s.status[i] === WHACK_STATUS_HIT) hitsAt[hole]! += 1;
    else if (!fair && s.status[i] === WHACK_STATUS_WRONG) mark(hole);
  }
  return { result, hitsAt, wrongAt };
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  // No second simulation for the badges or for an unchanged answer.
  const field = useMemo(
    () => (puzzle.type === "whack" ? fieldMap(puzzle, myAnswer ?? "") : null),
    [puzzle, myAnswer],
  );
  if (!field) return null;
  const { result, hitsAt, wrongAt } = field;
  const s = result.state;
  const across = whackColsOf(s);
  const best = s.dp?.best ?? s.ag?.best ?? null;
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <RevealPanel title="Your field" testId="whack">
        <div
          data-whack-reveal-map=""
          className="sr-burrows"
          style={{ ["--sr-cols" as string]: across }}
          aria-label="Hits and mistakes by burrow"
        >
          {hitsAt.map((n, hole) => (
            <span
              key={hole}
              className="sr-burrow"
              data-hits={n}
              data-wrong={wrongAt[hole] || undefined}
              role="img"
              aria-label={`Burrow ${hole + 1}, ${n} ${n === 1 ? "hit" : "hits"}, ${wrongAt[hole] ?? 0} ${wrongAt[hole] === 1 ? "mistake" : "mistakes"}`}
            >
              {n}
            </span>
          ))}
        </div>
        <RevealCaption>Gold: right hits · red: mistakes</RevealCaption>
      </RevealPanel>
      <RevealNumbers
        testId="whack"
        items={[
          // Only what the stored breakdown above doesn't already say.
          best !== null ? { id: "combo", label: s.ag ? "Best run of hits" : "Best combo", value: best, tone: "gold" as const } : null,
          { id: "hedgehogs", label: "Hedgehogs", value: result.bombs, ...(result.bombs ? { tone: "warn" as const } : { tone: "good" as const }) },
        ]}
      />
    </div>
  );
}

/** The schedule comes from the round's seed; the run is replayed on the server. */
export const whackPuzzle: PuzzleDefinition = {
  // The Speed overhaul's levels: what the level changes, in one line on the round intro (Normal: none).
  introLine: (puzzle) => speedLevelLine(puzzle.type, puzzleLevel(puzzle)),
  key: "whack",
  name: gameDisplayName("whack"),
  category: "speed",
  arcadeRun: true,
  timeLimitMs: WHACK_TIME_MS,
  revealMs: 6_000,
  generate: () => ({ type: "whack", seed: 1 }) satisfies WhackPuzzleData,
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  achieved,
  // The signed round end (December 2026). Bonk names no goal, so a round is won at 150 or more (Joe, 24 Dec 2026).
  roundEnd: puzzleRoundEnd({
    outcome: runScoreOutcome,
    finishMs: { win: 3_600, loss: 3_500 },
    Box: BonkBox,
    boxParts: ["Hits", "Quick hits"],
    line: ({ extra: { hits, totalTargets, reveal } }) => {
      if (typeof hits !== "number" || typeof totalTargets !== "number") return null;
      // What the mistakes took is stored as one line ("−30 wrong · −5 hedgehogs"): the two hats alone would not add up to the score.
      const costs = ((reveal as { lines?: string[] } | undefined)?.lines ?? []).filter((l) => /^−\d+ [a-z]/.test(l)).flatMap((l) => l.split(" · "));
      // Two kinds or more fill the line by themselves; only stored figures may stand here, so they are never added up.
      if (costs.length) return costs.length > 1 ? costs.map((c) => c.replace(" ", "\u00a0")).join(", ") : `${hits} of ${totalTargets} hit, ${costs[0]}`;
      return hits >= totalTargets ? "Every matching hat hit" : `${hits} of ${totalTargets} matching hats hit`;
    },
  }),
};
