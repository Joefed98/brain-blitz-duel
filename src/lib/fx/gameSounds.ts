/**
 * Per-game sound observers. They read sim state after each frame and play
 * manifest sounds on transitions; they never feed anything back to the sim.
 *
 * Each moment plays its own slot (`<gameId>.<event>`, docs/sound-cues/arcade.md)
 * once that slot has a file, else the shared sound it always played, unchanged.
 */
import { BD_POP, type BringdownState } from "@/lib/arcade/bringdown";
import { FR_POP, type FragileState } from "@/lib/arcade/fragile";
import { pinBallsOf } from "@/lib/arcade/pinball4";
import { bastionDronePos, bastionDronesOf, bastionWave, BASTION_REV_IRON, BT2_MAG, BT2_WAVE_START, type BastionTankState } from "@/lib/arcade/bastionTank";
import { valleyWave, VALLEY, type ValleyState } from "@/lib/arcade/bastionValley";
import { bastionNearMiss, bastionSettingNow, bastionSwipeHint, bastionTallyRows, BT_HELD_AT_MS, BT_SNAP_STEP } from "@/lib/arcade/bastionLook";
import { cueHasFile, ensureCueLoop, ensureSlotLoop, isMusicMuted, musicVolume, playCueSlot, playGameCue, playSlotOr, setCueLoopRate, setLoopLevel, setRoundBed, stopCueLoop, stopSlotLoop } from "@/lib/sound";
import { beatDrop, beatHit, beatMiss, beatPulse, catchBoom, surgeClimb, surgeHush } from "@/lib/fx/chargebankBeat";
import { liveCue, momentFrame } from "@/lib/fx/momentCues";
import { haptic, type HapticPattern } from "@/lib/haptics";
import type { SoundId } from "@/lib/fx/manifest";
import { ORBIT_EIGHT, type OrbitState } from "@/lib/arcade/orbit";
import { NS_FLOORS, type NsState } from "@/lib/arcade/nightshift";
import { CLASH_LANE_EXPAND_TICK, type ClashState } from "@/lib/arcade/colourClash";
import { observeSwingPress } from "@/lib/arcade/swingPress";
import { PTERO_SHADOW_TICKS, swingChaseAge, swingEndAt, swingEndTally } from "@/lib/arcade/swingEffects.renderer";
import { reducedMotion as swingStill } from "@/lib/arcade/art.renderer";
import { SWING_CHASE_REACH, SWING_REV, SWING_ROCK_WARN, SWING_ROCK_WARN_V6, SWING_WORLD_W, SWING_V15_GATE_SPEED, swingAnchorAt, swingJetAt, type SwingState } from "@/lib/arcade/swing";
import { WAV_CELL, WAV_COLS, WAV_SHIP_H, wavDropPx, wavForm, wavShipY, wavStreakMult, type WavState } from "@/lib/arcade/wavefront";
import { CROSS_CYCLE_FROM, CROSS_CYCLE_TWO_FROM, CROSS_KIND_BUS, CROSS_REV2, CROSS_ROADWORKS_FROM, CROSS_ROADWORKS_TWO_FROM, CROSS_X_BUS_FROM, CROSS_X_BUS_TWO_FROM, crossKindCrossed, type CrossState } from "@/lib/arcade/cross";
import { FLIP_CRUMBLE_TICKS, flipCrackTick, flipSpeed, type FlipState } from "@/lib/arcade/flip";
import type { StState } from "@/lib/arcade/stampede";
import { isCave } from "@/lib/arcade/flipCave";
import { isRaceState, OR } from "@/lib/arcade/orbitRace";
import { GR_AIR, GR_PLANT, GR_ROPE, grGold, type GrState } from "@/lib/arcade/grapplerRace";
import { flipNearMiss } from "@/lib/arcade/flipFx";
import { FR_MS, FR_RUN, type FrState } from "@/lib/arcade/flipRace";
import { frHappened } from "@/lib/arcade/flipRaceFx";
import { HOVER_IMPULSE, HOVER_WORLD_W, hoverSurvived, type HoverPillar, type HoverState } from "@/lib/arcade/hover";
import type { SvrState } from "@/lib/arcade/swerveRace";
import { hoverRaceTicks, HR_KICK, HR_LIGHT_TICKS, HR_POP_NARROW, HR_POP_PICK, HR_POP_RIGHT, HR_POP_SHIELD, HR_POP_STORED, HR_POP_WRECK, HR_POP_WRONG, HR_START_TICKS, isHoverRace, type HoverRaceState } from "@/lib/arcade/hoverRace";
import { HK_BOTH, HK_GAIN_MAX, HK_LIGHT_TICKS, HK_POP_BRUSH, HK_POP_CRASH, HK_POP_FLYING, HK_POP_POWER, HK_POP_ROLL, HK_POP_SCRAPE, HK_POP_SKIP, HK_START_TICKS, isHoverSkim, type HoverSkimState } from "@/lib/arcade/hoverSkim";
import { bfHardDropped, bfNearTop, burstOverhead, hoverScrape, rallyEdgeSave, snakeRockGraze, snakeWrapped, wavBoltNearMiss } from "@/lib/arcade/retroMoments";
import { snakeStepTicksOf, SNAKE_RUN_TICKS, type SnakeState } from "@/lib/arcade/snake";
import { isSnakeLoops, snakeLoopFalling } from "@/lib/arcade/snakeLoops";
import { isMeteorRush, meteorRushFalling } from "@/lib/arcade/meteorRush";
import { brkPaddleWOf, BRK_SLIDE_STARTS, brkDestroyed, brkIsGold, brkPaddleY, BRK_RUN_TICKS, type BrkState } from "@/lib/arcade/breaker";
import { RALLY_BUMPER2_FROM, RALLY_BUMPER_FROM, rallyPaddleW, rallyPaddleWOf, rallyTotalHits, RALLY_RUN_TICKS, type RallyState } from "@/lib/arcade/rally";
import { PIN_BALLS, pinRunTicksOf, type PinState } from "@/lib/arcade/pinball";
import type { Pin4State } from "@/lib/arcade/pinball4";
import { fusionRadius } from "@/lib/arcade/burstFusion";
import { burstRadius, burstCeiling, burstFloorY, burstLivesOf, type BurstState } from "@/lib/arcade/burst";
import { BEAT_COMBO_TIERS, beatFallOf, BEAT_JUDGE_PENDING, BEAT_RUN_TICKS, BEAT_V9_RUN_TICKS, type BeatState } from "@/lib/arcade/beat";
import { BINTOSS_AIM, BINTOSS_FLY, BINTOSS_NARROW_FROM, BINTOSS_THROWS, BINTOSS_WAIT, type BinTossState } from "@/lib/arcade/binToss";
import type { TiltState } from "@/lib/arcade/tilt";
import { tiltPitLip } from "@/lib/arcade/tiltLip";
import { homerunFence, homerunPlan, OUT_CAUGHT, OUT_FAIR, OUT_FOUL, OUT_HOMER, OUT_TAKEN, OUT_WHIFF, type HomerunState } from "@/lib/arcade/homerun";
import { HR5_BALL, HR5_CHOICE, HR5_FOUL, HR5_HOMER, HR5_OUT_CAUGHT, HR5_SINGLE, HR5_STRIKE_CALLED, HR5_WHIFF } from "@/lib/arcade/homerunInnings";
import { FK_AIM, FK_FLIGHT, FK_NET_Z, FK_OUT_GOAL, FK_OUT_SAVED, FK_OUT_WALL, FK_OUT_WIDE, FK_LEVEL_SETTINGS, FK_V5_JUMP_FROM, fkKickOf, fkLevelOf, fkV3Meter, FREEKICK_REV_5, type FreekickState } from "@/lib/arcade/freekick";
import { freekickV4Ui } from "@/lib/arcade/freekick.renderer";
import { RACING_CAR_HALF, RACING_KMH_AT_VMAX, RACING_LAP, RACING_ROAD_X, RACING_VMAX, racingBalanceSpeed, racingGoTick, racingLightsOn, racingSegAt, racingTrackOf, type RacingState } from "@/lib/arcade/racing";
import { btEventCountdown, btMovesOf, type BtCourse, type BtState } from "@/lib/arcade/ballTrack";
import { JUNC_BUILD_EVERY, JUNC_BUILDS, type JuncState } from "@/lib/arcade/junction";
import type { RcState } from "@/lib/arcade/reactor";
import { throwGust, throwTrue, THROW_HEAVY, THROW_WARN, type SkylineThrow } from "@/lib/arcade/skylineThrow";
import { skylineEnded, skylineFlagAt, skylineGustAt, skylineShownMult, SKYLINE_REV_STD, SKYLINE_V9_STREAK_MAX, type SkylineState } from "@/lib/arcade/skyline";
import { INK_BUCKET_H, INK_LIVE_PRE_CAP, inkBirdDx, inkBlockH, inkLiveNow, type InkState } from "@/lib/arcade/inkBridge";
import { bubbleNearLine } from "@/lib/arcade/strategyFx";
import { inkFailedOnBlock, inkShowsFinish } from "@/lib/arcade/inkBridge.renderer";
import { pyramidShowsFinish } from "@/lib/arcade/cards/pyramid.renderer";
import { fiveHandsShowsFinish } from "@/lib/arcade/cards/fiveHands.renderer";
import { tripeaksShowsFinish } from "@/lib/arcade/cards/tripeaks.renderer";
import { freecellShowsFinish } from "@/lib/arcade/cards/freecell.renderer";
import { mahjongShowsFinish } from "@/lib/arcade/mahjong.renderer";
import { minigolfShowsFinish } from "@/lib/arcade/minigolf.renderer";
import { poolShowsFinish } from "@/lib/arcade/pool.renderer";
import { freekickShowsFinish } from "@/lib/arcade/freekick.renderer";
import { FK8_AIM, FK8_FLIGHT, FK8_OUT_GOAL, FK8_OUT_SAVED, FK8_OUT_WALL, FREEKICK_REV_8, FREEKICK_REV_11, type Fk8State } from "@/lib/arcade/freekickV8";
import { racingShowsTimeUp } from "@/lib/arcade/racingFx.renderer";
import { tiltShowsFinish } from "@/lib/arcade/tiltArt.renderer";
import { arcadeFxMomentUntil, arcadeFxNow } from "@/lib/arcade/arcadeFx.renderer";
import { orbitEndedInHold } from "@/lib/arcade/orbit.renderer";
import type { OrbitRev3State } from "@/lib/arcade/orbitRev3";
import { swingAssaultCounts } from "@/lib/arcade/swing";
import { bubbleShowsFinish } from "@/lib/arcade/bubble.renderer";
import { btShowsFinish } from "@/lib/arcade/ballTrackArt.renderer";
import { BULLSEYE_ARROWS, type BullseyeState } from "@/lib/arcade/bullseye";
import type { BubState } from "@/lib/arcade/bubble";
import { SLICE_SPECIAL_NONE, type SliceState } from "@/lib/arcade/slice";
import { SNIP_EATEN, type SnipState } from "@/lib/arcade/snip";
import { arenaLight } from "@/lib/arcade/arenaFills.renderer";
import { POOL_DROP_MOUTH_TICKS } from "@/lib/arcade/pool.renderer";
import { MG_AIM, MG_BALL_R, MG_ROLL, MG_STOP_V, MG_SWING, type MinigolfState } from "@/lib/arcade/minigolf";
import { poolBlackOpen, POOL_AIM, POOL_CUE, POOL_MAX_V, POOL_MIN_V, POOL_ROLL, POOL_SPOTS, type PoolState } from "@/lib/arcade/pool";
import { poolJawContact, POOL_FX_DROP_TICKS, POOL_FX_FLIGHT_TICKS } from "@/lib/arcade/poolFx";
import { CURL_SLIDE, curlRedsLeftHouse, curlShotTeam, curlTakeouts, TEAM_MINE, type CurlingState } from "@/lib/arcade/curling";
import { curlShortBy, NEAR_MISS_CM } from "@/lib/arcade/curlingFx";
import { MINES_BOOM, type MinesState } from "@/lib/arcade/minesweeper";
import { MINES_DEFUSE_TICKS } from "@/lib/arcade/minesweeperFx";
import type { MahjongState } from "@/lib/arcade/mahjong";
import { fcHomeCount, fcNoMoves, type FcState } from "@/lib/arcade/cards/freecell";
import { tpFree, type TpState } from "@/lib/arcade/cards/tripeaks";
import { PS_LINES, psHand, psLineHand, psTotals, type PsState } from "@/lib/arcade/cards/pokerSquares";
import { fhTotals, type FhState } from "@/lib/arcade/cards/fiveHands";
import { isMoonState, MODE_CLING, MODE_FLIGHT, MODE_RIDE, ninjaSurface, SURF_STONE, type MoonState, type NinjaState } from "@/lib/arcade/ricochetNinja";
import { pyDeadEnd, type PyState } from "@/lib/arcade/cards/pyramid";
import type { GsState } from "@/lib/arcade/cards/golfSol";
import { rummyArrange, type RummyState } from "@/lib/arcade/cards/rummy";
import { MG_BIG_AT, type MgState } from "@/lib/arcade/cards/muggins";
import { DH_FLAT_VX, downhillTime, type DownhillState } from "@/lib/arcade/downhill";
import { DR_MS } from "@/lib/arcade/downhillRace";
import { bfGhostY, bfLevelFor, type BfState } from "@/lib/arcade/blockfall";
import { rivalAt, slipstreamPlace, SS_LAP, SS_RIVALS, type SlipstreamState } from "@/lib/arcade/slipstream";
import { stormIsOut, stormStage, stormThreeOf, STORM_BOLT, STORM_CLOSE, STORM_LANES, STORM_SWEEP, type StormState } from "@/lib/arcade/storm";
import { type PastState } from "@/lib/arcade/pastlives";
import { isVolley, type SenderAnyState, type SenderState } from "@/lib/arcade/sender";
import { VOLLEY_TURN, volleyFront, type VolleyState } from "@/lib/arcade/senderVolley";
import { cbPhase, type CbState } from "@/lib/arcade/chargebank";
import {
  CB4_BANKED, CB4_CAUGHT, CB4_EARLY, CB4_GONE, CB4_GOOD, CB4_LATE, CB4_PERFECT, CB4_UNIT, CB4_WIPE_EARLY, CB4_WIPE_LATE, CB4_WIPE_NONE, cb4MultOf, cb4Running, isCb4, type Cb4State,
} from "@/lib/arcade/chargebank4";
import { cb4FrameNow, type Cb4Hand } from "@/lib/arcade/chargebank4Hand";
import { ALLEYROLL_REV_SUM, AR3_CALLED_POINTS, arBoardPoints } from "@/lib/arcade/ringer3";
import { ALLEYROLL_REV_RINGER, AR2_GOLD_POINTS, AR2_STREAK_AT, AR_FLY, AR_POCKET_POINTS, AR_ROLL, AR_SHOW, AR_STREAK_AT, type ArState } from "@/lib/arcade/alleyroll";
import { isC3, type CtState } from "@/lib/arcade/circuit";
import type { C3State } from "@/lib/arcade/circuit3";
import { PR3_TRIAL, PR_LIVE, PUCKRUSH_REV_STICK, type PrState } from "@/lib/arcade/puckrush";
import { VG_FALL, VG_RUN, type VgState } from "@/lib/arcade/vertigo";
import { VR_EV, VR_U, type VrState } from "@/lib/arcade/vertigoRoll";
import { BINTOSS_REV_ROUTE, SW11_FULL, SW_FLY, SW_READY, SW_THROWS, sw11Points, type SwState } from "@/lib/arcade/swish10";
import { FP_ARROWS, FP_FLY, type FpState } from "@/lib/arcade/flight10";
import { SWERVE_REV_AUTO, type SvState } from "@/lib/arcade/swerve2";
import type { GoldrushState } from "@/lib/arcade/goldrush";
import type { Goldrush2State } from "@/lib/arcade/goldrush2";
import type { TouchdownState } from "@/lib/arcade/touchdown";
import { ARMOUR, flailHot } from "@/lib/arcade/flail";
import { isFlailThrow, type FlailAnyState } from "@/lib/arcade/flailGame";
import { BALL_CHAIN, FLAIL_CUT, FLAIL_THROW_LEVELS, FLAIL_THROW_MIN } from "@/lib/arcade/flailThrow";
import type { SwallowState } from "@/lib/arcade/swallow";
import { DIVIDE_PATROL, type DivideState } from "@/lib/arcade/divide";
import { isDivide3, type Divide3State } from "@/lib/arcade/divide3";
import { HM_EV, type HmState } from "@/lib/arcade/hitme";
import { AR_DO, AR_EV, AR_PH, AR_SPRINT, arEvent, rounderScore, type ArState as RounderState } from "@/lib/arcade/allrounder";
import { OB_EV, type ObState } from "@/lib/arcade/onebolt";
import type { OpState } from "@/lib/arcade/outpost";
import {
  N_ARC, N_BOLT, N_BOOM, N_BUILD, N_DROP, N_FELL, N_FLAME, N_FROST, N_LANCE, N_LEAK, N_MARCH, N_RAISE, N_SELL, N_THUMP, N_TIP, N_UP, type VyState,
} from "@/lib/arcade/outpostValleys";

/** Sounds a success-effect cue with a file stands in for on this frame (momentCues.ts). */
let quiet: ReadonlySet<string> = new Set();
/** Start of every observer frame: fire this frame's success-effect cues first. */
function beginFrame(game: string, state: { tick: number }): void {
  quiet = momentFrame(game, state);
}

/** An arcade moment: its own slot's file, else the shared sound (unless a success cue replaces it). */
function sfx(cue: SoundId, fallback: SoundId, volume = 1, rate = 1, overlap = false, keepRate = false): void {
  if (quiet.has(cue)) return;
  playSlotOr(cue, fallback, volume, rate, overlap, keepRate);
}

/**
 * Haptics (lib/haptics.ts), big moments only: a goal, a home run, a pot (`success`), a foul (`error`),
 * a life lost or a crash (`impact`). Only while the live board is up: never in a demo, replay or reveal.
 */
function feel(pattern: HapticPattern): void {
  haptic(pattern, { inGame: true });
}

/**
 * The Cards & Board overhaul's light touch (15 Nov 2026): one short tick when a card or tile is picked up, placed or
 * matched in Free Cell, Mahjong, Summit, Five Hands and Thirteen (at most one a frame; in-game only, like every moment).
 */
let cardFeltAt = -1;
export function cardFeel(): void {
  const now = typeof performance !== "undefined" ? performance.now() : 0;
  if (now - cardFeltAt < 40) return;
  cardFeltAt = now;
  feel("tick");
}

/** A renderer effect's named cue (liveCue), unless a success cue with a file replaces it this frame. */
function effectCue(cue: string, gapMs = 0, rate?: number): void {
  if (!quiet.has(cue)) liveCue(cue, gapMs, rate);
}

/**
 * Quiet ambient and sustain loops (sound batch 3): one per game, at 0.25–0.35 under the music, faded in
 * over 500 ms while `on` and out when it turns off or the run ends. Silent until the slot has a file.
 */
const LOOP_VOLUME = 0.3;
function loopCue(cue: string, on: boolean, volume = LOOP_VOLUME): void {
  if (on) ensureCueLoop(cue, volume);
  else stopCueLoop(cue);
}

/**
 * An ambience bed (Joe's recordings, 6 Nov 2026: Grappler's jungle, Swish's boardwalk, Flightpath's stall): a quiet
 * loop under the round's music while the run is live. It plays on the effects channel (its volume and mute) and is
 * held off while the music is muted or at zero, so either setting silences it; faded in and out as the other loops.
 */
const AMBIENCE_BED_VOLUME = 0.3;
function ambienceCue(cue: string, on: boolean): void {
  loopCue(cue, on && !isMusicMuted() && musicVolume() > 0, AMBIENCE_BED_VOLUME);
}

/** A ball (velocities in 1/256 px a tick) that turned back this frame: sideways reversed, or rising turned to falling. */
function turnedBack(before: { vx: number; vy: number } | undefined, after: { vx: number; vy: number }): boolean {
  if (!before) return false;
  return (before.vx !== 0 && after.vx !== 0 && before.vx > 0 !== after.vx > 0) || (before.vy < 0 && after.vy > 0);
}

export interface GameSounds<S> {
  frame: (state: S, running: boolean) => void;
  stop: () => void;
}

const AMBIENCE_VOLUME = 0.22;

export function orbitSounds(): GameSounds<OrbitState> {
  let prev: OrbitState | null = null;
  const announced = new Set<number>();
  const finish = plaqueFinish("orbit", "orbit3");
  return {
    frame(state, running) {
      beginFrame("orbit", state);
      finish(orbitEndedInHold(state as unknown as OrbitRev3State));
      if (running) ensureSlotLoop("orbit.ambience", "arc_space_ambience", AMBIENCE_VOLUME);
      else stopSlotLoop("orbit.ambience", "arc_space_ambience");
      if (prev && state.tick > prev.tick) {
        if (state.releaseTick !== prev.releaseTick && state.flying > 0) sfx("orbit.launch", "arc_thruster");
        const race = isRaceState(state) ? state.race : null;
        // orbitRev 20: every sector's checkpoint sounds as it is reached.
        if (race ? state.checkpoint > prev.checkpoint : prev.checkpoint < 0 && state.checkpoint >= 0) sfx("orbit.checkpoint", "arc_pickup");
        // The Action overhaul (15 Nov 2026): an empty tank has its own sputter (orbitRev 14+), a crash keeps the crash.
        const fuelState = state as OrbitState & { fuel?: number; dry?: number; hold?: number; finished?: number; tank?: number };
        const fuelPrev = prev as typeof fuelState;
        if (state.respawnTick !== prev.respawnTick || (state.ended === 2 && prev.ended !== 2)) {
          // orbitRev 20: a missed flight sounds as an empty tank did, a crash as a crash.
          const missed = isRaceState(state) && state.race.why === 2;
          if (missed || (fuelState.dry !== undefined && fuelState.dry === state.tick)) sfx("orbit.outOfFuel", "arc_lose_life");
          else sfx("orbit.crash", "arc_crash");
          feel("impact");
        }
        // orbitRev 14+: a quarter of the tank left in flight starts the low-fuel beep (once a flight); the thruster's
        // hiss runs in flight, its pitch falling with the fuel left (silent until its recording is set).
        if (race || fuelState.fuel !== undefined) {
          const flyingNow = state.flying > 0 && state.ended === 0;
          // Stage 2 (15 Nov 2026): the beep repeats every half second while the tank keeps falling (the gauge pulsing with it).
          // H5 (20 Nov 2026): the line is a quarter of this run's tank (a level's own), not 40 on every tank.
          const lowLine = Math.trunc((fuelState.tank ?? ORBIT_FULL_TANK) / 4);
          const lowStep = fuelState.fuel !== undefined && fuelState.fuel <= lowLine && fuelState.fuel !== fuelPrev.fuel && (lowLine - fuelState.fuel) % ORBIT_LOW_FUEL_BEEP === 0;
          if (flyingNow && lowStep && fuelState.fuel! > 0) sfx("orbit.lowFuel", "warning_tick");
          loopCue("orbit.thrust", flyingNow);
          if (flyingNow) setCueLoopRate("orbit.thrust", 0.75 + 0.35 * (race ? race.launched / OR.full : Math.min(1, (fuelState.fuel ?? 0) / lowLine / 4)));
          // orbitRev 15 (grace): the respawn's hold ends with a ready blip.
          if ((fuelPrev.hold ?? 0) > 0 && (fuelState.hold ?? 0) === 0) sfx("orbit.respawnReady", "countdown_step");
          // Reaching the sun: the bloom's swell (silent until its recording is set; the banner keeps its cue).
          if (fuelState.finished === 1 && fuelPrev.finished !== 1) effectCue("orbit.sunBloom");
        }
        // A planet caught: the bloom and ring; every tenth also sends a shooting star across the sky.
        if (state.captured > prev.captured) {
          if (Math.trunc(state.captured / 10) > Math.trunc(prev.captured / 10)) effectCue("orbit.shootingStar");
          else effectCue("orbit.planetCaught");
        }
        // orbitRev 12 (the expansion to 200), from the existing set: a tick per stardust mote, a zap for a slingshot,
        // a chime for a threaded asteroid field, a ding for each perfect orbit.
        const xp = state as OrbitState & { xp?: number; dustGot?: number; slung?: number; threaded?: number; perfect?: number };
        const was = prev as typeof xp;
        if (xp.xp) {
          // The Action overhaul: Orbit's own stardust tick once its recording is set; the shared tick until then.
          if ((xp.dustGot ?? 0) !== (was.dustGot ?? 0)) {
            if (cueHasFile("orbit.stardust")) effectCue("orbit.stardust");
            else sfx("shared.celebrate.countTick", "tick", 0.8);
          }
          if ((xp.slung ?? 0) !== (was.slung ?? 0)) sfx("shared.celebrate.zap", "arc_pickup");
          if ((xp.threaded ?? 0) !== (was.threaded ?? 0)) sfx("shared.celebrate.chime", "arc_pickup");
          if ((xp.perfect ?? 0) > (was.perfect ?? 0)) sfx("shared.celebrate.countDing", "tick", 0.55);
        }
        // The first figure-eight planet and the first asteroid belt: a heads-up as the one before is reached.
        for (const at of [state.planets.findIndex((p) => p.kind === ORBIT_EIGHT), state.planets.findIndex((p) => p.hazard >= 0)]) {
          if (at > 0 && !announced.has(at) && prev.cur < at - 1 && state.cur === at - 1) {
            announced.add(at);
            effectCue("orbit.newHazard");
          }
        }
      } else if (prev && state.tick < prev.tick) announced.clear();
      prev = state;
    },
    stop: () => {
      stopSlotLoop("orbit.ambience", "arc_space_ambience");
      loopCue("orbit.thrust", false);
    },
  };
}
/** Orbit's full tank when a state carries no level tank (ORBIT_FUEL_MAX); the low-fuel line is a quarter of the tank. */
const ORBIT_FULL_TANK = 160;
/** Ticks between low-fuel beeps (stage 2: half a second). */
const ORBIT_LOW_FUEL_BEEP = 30;

/** swingRev 4+: the dragon is off the left edge and its arrow has turned red (under 4 m behind), as the renderer draws it. */
function swingDragonNear(s: SwingState): boolean {
  const chase = s.chaseX ?? 0;
  if (s.rev !== SWING_REV || s.ended !== 0 || chase === 0 || chase + SWING_CHASE_REACH - s.camX >= 0) return false;
  return Math.max(0, Math.trunc((s.x - chase - SWING_CHASE_REACH) / (40 * 256))) < 4;
}

/** swingRev 17: a sliding hook not yet stopped by a grab, inside the camera's window. */
function swingVineSliding(s: SwingState): boolean {
  const lock = s.slideLock ?? 0;
  return (s.sliders ?? []).some((sl, k) => {
    if ((lock >> k) & 1) return false;
    const x = swingAnchorAt(s, sl.i, s.tick).x;
    return x >= s.camX && x <= s.camX + SWING_WORLD_W * 256;
  });
}

/** The streak meter's notes (semitones above the slot's own pitch): a rising pentatonic arpeggio over the block of eight. */
const SWING_STREAK_STEPS = [0, 2, 4, 7, 9, 12, 14, 16] as const;

export function swingSounds(): GameSounds<SwingState> {
  let prev: SwingState | null = null;
  // Stage 2: the end's tally (the count last sounded) and the pterodactyl's screech held for its shadow to cross.
  let tallied = -1;
  let screechDue = -1;
  const finish = plaqueFinish("swing");
  return {
    frame(state, running) {
      beginFrame("swing", state);
      finish(state.ended !== 0 && (state.race ? state.race.finishTick === null : (state.sections?.length ?? 0) > 0 && swingAssaultCounts(state).sections < swingAssaultCounts(state).sectionTotal));
      // Stage 2 (15 Nov 2026): a press that grabbed nothing (swingPress.ts judges it a few ticks on).
      if (running && observeSwingPress(state)) effectCue("swing.outOfReach");
      // The end: one tick of the tally for each stretch counted up (the renderer's count, swingEndTally).
      if (state.slide && !state.race && state.ended !== 0) {
        const at = swingEndAt(state);
        const n = swingEndTally(state, (typeof performance === "undefined" ? 0 : performance.now()) - at, swingStill());
        if (tallied < 0) tallied = 0;
        if (n > tallied) {
          effectCue("swing.stretchTally", 0, 0.9 + 0.3 * Math.min(1, n / Math.max(1, state.sections?.length ?? 1)));
          tallied = n;
        }
      } else tallied = -1;
      // swingRev 17 is the jungle canopy (3 Nov 2026): no lava bed; the jungle's own bed (silent until recorded), a vine
      // creak on a grab, a splash on a miss (the pterodactyl's screech when it caught you) and its screech as it swoops in.
      const jungle = Boolean(state.slide);
      const live = running && state.ended === 0;
      loopCue("swing.lava", live && !jungle);
      ambienceCue("swing.jungle", live && jungle);
      // Joe's jungle recordings (6 Nov 2026): the pterodactyl's wingbeats while it chases, the sliding vines' rails
      // while one still slides on screen.
      // Stage 2: the wingbeats start once the pterodactyl's shadow has crossed (PTERO_SHADOW_TICKS after the chase starts).
      loopCue("swing.wings", live && jungle && (state.chaseX ?? 0) !== 0 && !(swingChaseAge(state) >= 0 && swingChaseAge(state) < PTERO_SHADOW_TICKS));
      loopCue("swing.slideVine", live && jungle && swingVineSliding(state));
      if (prev && state.tick > prev.tick) {
        const caught = (state.caught ?? 0) > (prev.caught ?? 0);
        if (state.ended === 2 && prev.ended !== 2) { sfx("swing.crash", "arc_crash"); feel("impact"); }
        // swingRev 14: a miss (or the dragon) puts the hero back on the start ledge: the same crash.
        else if ((state.restarts ?? 0) > (prev.restarts ?? 0)) {
          if (!jungle) sfx("swing.crash", "arc_crash");
          else if (caught) sfx("swing.pteroCatch", "arc_crash");
          else sfx("swing.splash", "arc_crash");
          feel("impact");
        } else if (prev.rope < 0 && state.rope >= 0) {
          if (jungle) {
            sfx("swing.vineCreak", "arc_grapple");
            // The Action overhaul (15 Nov 2026): the rope snapping taut over the creak (silent until Joe's file).
            effectCue("swing.ropeSnap");
          } else sfx("swing.grapple", "arc_grapple");
        } else if (jungle && prev.rope >= 0 && state.rope < 0 && state.ended === 0) {
          // Pitched by the release speed (the overhaul): 0.85× slow to 1.25× at twice the gate speed.
          const fly = Math.hypot(state.vx, state.vy) / 256;
          effectCue("swing.release", 0, 0.85 + 0.4 * Math.min(1, fly / (2 * SWING_V15_GATE_SPEED)));
          // A release fast enough to light a gate (rev 15+'s 3.5 px a tick): the speed whoosh on top (silent until Joe's file).
          if (Math.hypot(state.vx, state.vy) >= (state.race ? 2 : 1) * SWING_V15_GATE_SPEED * 256) effectCue("swing.speedWhoosh");
        }
        // The whole course cleared (the overhaul's "COURSE CLEARED!"; silent until Joe's file).
        if (jungle) {
          const total = state.sections?.length ?? 0;
          if (state.race ? state.race.finishTick !== null && prev.race!.finishTick === null : total > 0 && (state.sec ?? 0) >= total && (prev.sec ?? 0) < total) effectCue("swing.courseCleared");
          // Stage 2: each clean grab fills a segment of the streak meter, a note a step higher up the block of eight.
          if ((state.bestHook ?? -1) > (prev.bestHook ?? -1) && (state.streak ?? 0) > 0) {
            const step = SWING_STREAK_STEPS[((state.streak ?? 1) - 1) % SWING_STREAK_STEPS.length]!;
            effectCue("swing.streakMeter", 0, Math.pow(2, step / 12));
          }
          // The pterodactyl's shadow crosses first; its screech once the shadow has gone (PTERO_SHADOW_TICKS).
          if (screechDue >= 0 && state.tick >= screechDue) {
            sfx("swing.pterodactyl", "arc_siren", 0.6);
            screechDue = -1;
          }
        }
        // The jungle: landing on a tree platform (never the restart's placing), and each block of the clean-swing streak.
        if (jungle && (state.restarts ?? 0) === (prev.restarts ?? 0) && (prev.ledgeOn ?? -1) < 0 && (state.ledgeOn ?? -1) >= 0) effectCue("swing.land");
        if (jungle && (state.streakPaid ?? 0) > (prev.streakPaid ?? 0)) effectCue("swing.streak");
        // swingRev 4: a star taken, the dragon appearing, a stalactite starting to shake, a jet erupting.
        if ((state.stars ?? 0) > (prev.stars ?? 0)) sfx("swing.starTaken", "arc_pickup", 0.9);
        if ((state.chaseX ?? 0) !== 0 && (prev.chaseX ?? 0) === 0) {
          if (jungle) {
            effectCue("swing.pteroShadow");
            screechDue = state.tick + PTERO_SHADOW_TICKS;
          } else sfx("swing.dragon", "arc_siren", 0.6);
        }
        if ((state.rocks ?? []).some((r, i) => r.phase === 1 && prev!.rocks?.[i]?.phase === 0)) sfx("swing.rockShake", "arc_clank", 0.5);
        if ((state.rocks ?? []).some((r, i) => r.phase === 3 && prev!.rocks?.[i]?.phase === 2)) sfx("swing.rockLand", "arc_wood_knock", 0.5);
        if ((state.rocks ?? []).some((r, i) => r.phase === 2 && prev!.rocks?.[i]?.phase === 1)) effectCue("swing.rockFall");
        // The crumble builds (grit, the shadow growing) halfway through a stalactite's warning.
        const half = (state.tuned ? SWING_ROCK_WARN_V6 : SWING_ROCK_WARN) / 2;
        if ((state.rocks ?? []).some((r, i) => r.phase === 1 && r.t >= half && prev!.rocks?.[i]?.phase === 1 && prev!.rocks[i]!.t < half)) effectCue("swing.rockCrumble", 300);
        if (swingDragonNear(state) && !swingDragonNear(prev)) effectCue("swing.dragonNear", 4000);
        // Lava jets (tick-driven, as the renderer draws them): the warning bubbles, then the eruption.
        if (state.ended === 0) {
          // Only jets on screen (the renderer's camera window).
          const jets = (state.jets ?? []).filter((j) => j.x >= state.camX && j.x <= state.camX + SWING_WORLD_W * 256);
          if (jets.some((j) => swingJetAt(j, state.tick).bubbling && !swingJetAt(j, prev!.tick).bubbling)) effectCue("swing.jetBubble", 600);
          if (jets.some((j) => swingJetAt(j, state.tick).h > 0 && swingJetAt(j, prev!.tick).h === 0)) effectCue("swing.jetErupt", 600);
        }
      }
      prev = state;
    },
    stop: () => {
      stopCueLoop("swing.lava");
      stopCueLoop("swing.jungle");
      stopCueLoop("swing.wings");
      stopCueLoop("swing.slideVine");
    },
  };
}

/**
 * Grappler's race through the forest (swingRev 24): the rope taking his weight, the rope drawn in through the bottom of a swing, the
 * wheel's three turns climbing in pitch and the chime as its gold opens (with a tick to the thumb: that is when to let go), a kick, a
 * leap, a landing, the river and the pterodactyl. Joe's jungle recordings wherever they fit; the new slots (docs/sound-cues/swing.md) play
 * a shared arcade sound until theirs are made.
 */
const GR_TOP_SPEED = 23 * 256;
export function grapplerRaceSounds(): GameSounds<GrState> {
  let prev: GrState | null = null;
  const loops = (on: boolean, s: GrState | null): void => {
    ambienceCue("swing.jungle", on);
    loopCue("swing.wings", on && !!s && s.bird > 0 && Math.abs(s.x - s.bx) < 900 * 256);
  };
  return {
    frame(state, running) {
      beginFrame("swing", state);
      const live = running && !state.done;
      loops(live, state);
      const p = prev, fast = Math.min(1, state.lastV / GR_TOP_SPEED);
      if (p && state.tick > p.tick) {
        if (state.done && !p.done) {
          effectCue("swing.courseCleared");
          feel("celebrate");
        } else if (state.falls > p.falls) {
          sfx("swing.splash", "arc_crash");
          feel("impact");
        } else if (state.birds > p.birds) {
          sfx("swing.pteroCatch", "arc_crash");
          feel("impact");
        } else {
          if (state.catches > p.catches) {
            sfx("swing.vineCreak", "arc_grapple", 0.8, 0.9 + 0.25 * fast);
            effectCue("swing.ropeSnap");
          }
          if (state.pulls > p.pulls) sfx("swing.pull", "arc_grapple", 0.3, 1.1 + 0.3 * fast, true);
          if (state.overs > p.overs) sfx("swing.overTop", "arc_retro_note", 0.5, 1 + 0.2 * (state.turns - 1), true, true);
          // The gold opens: the moment to let go of the wheel, heard and felt as well as seen.
          if (grGold(state) && !grGold(p)) {
            sfx("swing.goldOpen", "arc_fair_bell", 0.55, 1 + 0.12 * (state.turns - 1), true, true);
            feel("tick");
          }
          if (state.flings > p.flings) sfx("swing.fling", "arc_laser_beam", 0.5, 0.9 + 0.1 * state.flung, true);
          if (state.kicks > p.kicks) sfx("swing.kick", "arc_wood_knock", 0.7, 1, true);
          else if (state.leaps > p.leaps) sfx("swing.leap", "arc_hover_tap", 0.45, 1, true);
          else if (p.mode === GR_ROPE && state.mode === GR_AIR) {
            effectCue("swing.release", 0, 0.85 + 0.4 * fast);
            if (fast > 0.6) effectCue("swing.speedWhoosh");
          }
          if (state.mode === GR_PLANT && p.mode !== GR_PLANT) sfx("swing.plant", "arc_fair_thud", 0.4, 1, true);
          if (state.lands > p.lands) effectCue("swing.land");
          if (state.knocks > p.knocks) sfx("swing.knock", "arc_wood_knock", 0.5, 0.75, true);
          if (state.bird && !p.bird) sfx("swing.pterodactyl", "arc_siren", 0.6);
        }
      }
      prev = state;
    },
    stop() {
      loops(false, null);
      stopCueLoop("swing.jungle");
      stopCueLoop("swing.wings");
      prev = null;
    },
  };
}

/** wavefront.ts PITCH_Y: the formation's row pitch (px). */
const WAV_ROW_PITCH = 36;
/** The formation's lowest ship within two drops of the ship line (it ends the run on reaching it). */
function wavDanger(s: WavState): boolean {
  if (s.ended !== 0 || (s.enter ?? 0) > 0) return false;
  const form = wavForm(s);
  let lowest = -1;
  s.shapes.forEach((code, i) => {
    if (code !== 0) lowest = Math.max(lowest, form ? form[i]![1] : Math.trunc(i / WAV_COLS) * WAV_ROW_PITCH);
  });
  return lowest >= 0 && s.fy + lowest + WAV_CELL >= wavShipY(s) - WAV_SHIP_H / 2 - 2 * wavDropPx(s);
}

export function wavefrontSounds(): GameSounds<WavState> {
  let prev: WavState | null = null;
  let volley = 0;
  let lastKill = -100;
  return {
    frame(state, running) {
      beginFrame("wavefront", state);
      if (prev && state.tick >= prev.tick) retroFinishSound("wavefront", state.ended !== 0 && !state.bossKilled, prev.ended !== 0 && !prev.bossKilled, 200);
      loopCue("wavefront.danger", running && wavDanger(state));
      // wavRev 14: the charge-up hum while a hold is charging the heavy shot (stops on the lift or the run's end).
      loopCue("wavefront.charge", running && !!state.charge && (state.chargeAt ?? 0) > 0 && state.ended === 0, 0.5);
      if (prev && state.tick > prev.tick) {
        if (state.fireIn > prev.fireIn) sfx("wavefront.fire", "arc_blaster", 0.6, 1, true);
        // wavRev 14: the charged blast released (a heavy bolt fired on the lift).
        if ((state.heavies ?? 0) > (prev.heavies ?? 0)) effectCue("wavefront.chargeRelease");
        // wavRev 10 plays the pickup for every power-up caught (laser, spread or shield); older rounds the laser.
        if (state.x10 ? (state.powerups ?? 0) > (prev.powerups ?? 0) : state.pierce > prev.pierce) sfx("wavefront.pierce", "arc_retro_pickup");
        if (state.x10) {
          // The shield absorbing a hit (the armour clank), and the streak's multiplier stepping up (a blip).
          if ((state.shieldBlocks ?? 0) > (prev.shieldBlocks ?? 0)) effectCue("wavefront.armourHit");
          if (wavStreakMult(state.streak ?? 0) > wavStreakMult(prev.streak ?? 0)) sfx("wavefront.dive", "arc_retro_blip", 0.6);
        }
        // Ships and the armoured ship destroyed this frame (bursts carry the kill tick).
        if (state.bursts.some((b) => b.t > prev!.tick && (b.c === 3 || b.c === 4))) sfx("wavefront.bigExplode", "arc_big_explode", 0.8);
        else if (state.bursts.some((b) => b.t > prev!.tick && b.c !== 3)) {
          // The Retro overhaul, stage 2: kills in one volley (within half a second) step the pop up a little each.
          volley = state.tick >= lastKill && state.tick - lastKill < 30 ? Math.min(6, volley + 1) : 0;
          lastKill = state.tick;
          sfx("wavefront.shapePop", "arc_shape_pop", 0.7, 1 + 0.06 * volley, true);
        }
        // Stage 2: a power-up caught chirps, an enemy bolt passing within 4 px of the fighter zips (wavBoltNearMiss).
        if (state.x10 ? (state.powerups ?? 0) > (prev.powerups ?? 0) : state.pierce > prev.pierce) effectCue("wavefront.powerChirp");
        if (wavBoltNearMiss(state) && !wavBoltNearMiss(prev)) effectCue("wavefront.boltZip", 330);
        if (state.lives < prev.lives) { sfx("wavefront.lifeLost", "arc_lose_life"); feel("impact"); }
        // wavRev 2: a boss hit, the next formation (or the boss) arriving, a ship peeling off to dive.
        if ((state.bossHits ?? 0) > (prev.bossHits ?? 0) && !state.bossKilled) sfx("wavefront.bossHit", "arc_retro_hit", 0.7, 1, true);
        // Stage 3: the boss explodes in stages (the round-end payoff).
        if (state.bossKilled && !prev.bossKilled) effectCue("wavefront.bossStages");
        if ((state.enter ?? 0) > 0 && (prev.enter ?? 0) === 0) sfx("wavefront.formation", "stage_complete", 0.8);
        if ((state.divers ?? []).length > (prev.divers ?? []).length) sfx("wavefront.dive", "arc_retro_blip", 0.5, 1, true);
        if (state.saucerDir !== 0 && prev.saucerDir === 0) effectCue("wavefront.saucerEnter");
        // The laser pickup becomes visible when its wait runs out.
        if (state.drop && state.drop.wait <= 0 && (!prev.drop || prev.drop.wait > 0)) effectCue("wavefront.laserDrop");
        // wavRev 11: a power-up starts to fall from a carrier or a saucer shot down.
        if ((state.pickupsMade ?? 0) > (prev.pickupsMade ?? 0)) effectCue("wavefront.laserDrop");
        // An armour plate knocked off without a kill (no burst is drawn).
        if (state.armourHits > prev.armourHits && !state.bursts.some((b) => b.t > prev!.tick && b.c === 4)) { effectCue("wavefront.armourHit"); effectCue("wavefront.plateOff"); }
        if (state.reds.length > prev.reds.length) effectCue("wavefront.enemyFire", 150);
        // The formation marches a step, or drops a row at a wall (the same thump, lower).
        if (state.wave === prev.wave && (state.enter ?? 0) === 0 && (prev.enter ?? 0) === 0) {
          if (state.dir !== prev.dir && state.fy > prev.fy) effectCue("wavefront.rowDrop", 100);
          else if (state.fx !== prev.fx) effectCue("wavefront.march", 100);
        }
      }
      prev = state;
    },
    stop: () => {
      stopCueLoop("wavefront.danger");
      stopCueLoop("wavefront.charge");
    },
  };
}

/** crossRev 2+: the crossings (0-based) that bring a new layout: the first cycle lane, roadworks, the chicane. */
const CROSS_NEW_LAYOUTS = [CROSS_CYCLE_FROM, CROSS_ROADWORKS_FROM, CROSS_ROADWORKS_TWO_FROM];
/** crossRev 9 adds the first bus (crossing 2), bikes and motorbikes (3), a second bus (5) and second bikes and motorbikes (6). */
const CROSS_X_NEW_LAYOUTS = [CROSS_X_BUS_FROM, CROSS_CYCLE_FROM, CROSS_ROADWORKS_FROM, CROSS_X_BUS_TWO_FROM, CROSS_CYCLE_TWO_FROM, CROSS_ROADWORKS_TWO_FROM];

export function crossSounds(): GameSounds<CrossState> {
  let prev: CrossState | null = null;
  const announced = new Set<number>();
  return {
    frame(state, running) {
      beginFrame("cross", state);
      // Joe (19 Nov 2026): Spacewalk plays no traffic loop (cross.traffic, the drone bed, is gone from here).
      if (prev && state.tick > prev.tick) {
        if (state.lives < prev.lives) { sfx("cross.lifeLost", "arc_lose_life"); feel("impact"); }
        // The run's end: the crossings tally (after the last life's sound when the run ended on a hit).
        const ended = (s: CrossState) => s.dead || s.endedTick > 0;
        if (ended(state) && !ended(prev) && state.crossings > 0) later(state.dead ? TALLY_AFTER_CRASH_MS : 0, () => effectCue("cross.tally"));
        // Spacewalk (6 Nov 2026): a freighter lane crossed (crossRev 9+, the only courses with them), its rumble going by.
        if (state.wide && crossKindCrossed(state, CROSS_KIND_BUS) > crossKindCrossed(prev, CROSS_KIND_BUS)) effectCue("cross.freighter");
        else if (state.crossings > prev.crossings) sfx("cross.crossed", "stage_complete");
        else if (state.col !== prev.col || (state.hop > 0 && (prev.hop === 0 || state.hop > prev.hop))) sfx("cross.hop", "arc_honk", 0.6);
        // The Retro overhaul, stage 2: the astronaut landing a hop.
        if (state.hop === 0 && prev.hop > 0 && state.lives === prev.lives) effectCue("cross.land", 80);
        // Joe (19 Nov 2026): a hop's start plays no jet puff (cross.jetPuff.mp3 is kept, unused).
        // A new layout's crossing begins (its kerb pause ends).
        const go = prev.tick < state.pauseUntil && state.tick >= state.pauseUntil;
        // (Never on a cargo run, crossRev 18 on: its decks are all there from the start.)
        if (go && !state.cargo && (state.rev ?? 0) >= CROSS_REV2 && (state.wide ? CROSS_X_NEW_LAYOUTS : CROSS_NEW_LAYOUTS).includes(state.crossings) && !announced.has(state.crossings)) {
          announced.add(state.crossings);
          effectCue("cross.newHazard");
        }
        // crossRev 9: a coin's clink and the island's bell (existing sounds), the streak and close calls (Joe's own since 6 Nov 2026).
        if (state.wide) {
          if ((state.coinTotal ?? 0) > (prev.coinTotal ?? 0)) sfx("arc_retro_coin", "arc_retro_coin", 0.7);
          if ((state.banked ?? 0) > (prev.banked ?? 0)) sfx("arc_fair_bell", "arc_fair_bell", 0.55);
          if ((state.streakPts ?? 0) > (prev.streakPts ?? 0)) sfx("cross.streakUp", "arc_fair_sting", cueHasFile("cross.streakUp") ? 1 : 0.7);
          if ((state.closeCalls ?? 0) > (prev.closeCalls ?? 0)) sfx("cross.closeCall", "arc_retro_pickup", cueHasFile("cross.closeCall") ? 1 : 0.6);
        }
      } else if (prev && state.tick < prev.tick) announced.clear();
      prev = state;
    },
    stop: () => {},
  };
}

/** flip.ts speeds the tunnel up every 3 s (SPEED_STEP_TICKS). */
const FLIP_STEP_TICKS = 180;

export function flipSounds(): GameSounds<FlipState> {
  let prev: FlipState | null = null;
  return {
    frame(state, running) {
      beginFrame("flip", state);
      void running;
      if (prev && state.tick > prev.tick) {
        // flipRev 13 (grace): a crash respawns the runner instead of ending the run; the same crash sound and haptic, then
        // the rewind of the blink back (silent until its file).
        const cave = isCave(state) && isCave(prev) ? { now: state.cave, was: prev.cave } : null;
        const respawned = Boolean(state.grace || cave) && (state.saves ?? 0) > (prev.saves ?? 0);
        if ((state.ended === 2 && prev.ended !== 2) || respawned) { sfx("flip.crash", "arc_crash"); feel("impact"); if (respawned) effectCue("flip.respawn"); }
        // The Action overhaul (flipRev 11–13): the flip's whoosh rises to the roof or falls to the floor (the library
        // flip until Joe's files); older revisions keep the one flip.
        else if (state.flipT > prev.flipT) {
          if (state.flow && state.side === 1) sfx("flip.flipUp", "arc_gravity_flip", 0.7);
          else if (state.flow) sfx("flip.flipDown", "arc_gravity_flip", 0.7);
          else sfx("flip.flip", "arc_gravity_flip", 0.7);
        }
        // flipRev 11–13: a landing's thud, each clean landing's rising flow note (a brighter one every 10th) and the
        // streak's break (all silent until their files).
        // flipRev 16 (the cave of gates): the landing, the streak of clean gates and its break, a gold landing, and the
        // crumbling rock starting to give, on the cues the flow revisions use.
        if (cave && state.ended === 0) {
          if (cave.now.landAt > cave.was.landAt) effectCue("flip.land", 60);
          const streak = state.streak ?? 0;
          const was = prev.streak ?? 0;
          if (streak > was && streak % 10 === 0) effectCue("flip.flowTen");
          else if (streak > was) effectCue("flip.flowTick", 0, 1 + (streak % 10) * 0.06);
          else if (streak === 0 && was >= 3) effectCue("flip.flowBreak");
          if (cave.now.goldAt > cave.was.goldAt) effectCue("flip.sweetGold");
          // flipRev 17: the next gate grinds round.
          if ((cave.now.turnAt ?? 0) > (cave.was.turnAt ?? 0)) effectCue("flip.crackStart");
          if (cave.now.crumb > 0 && cave.was.crumb === 0) effectCue("flip.crackStart");
        }
        if (state.flow && state.ended === 0) {
          if (prev.flipT === 1 && state.flipT === 0) effectCue("flip.land", 60);
          const streak = state.streak ?? 0;
          const was = prev.streak ?? 0;
          if (streak > was && streak % 10 === 0) effectCue("flip.flowTen");
          else if (streak > was) effectCue("flip.flowTick", 0, 1 + (streak % 10) * 0.06);
          else if (streak === 0 && was >= 3) effectCue("flip.flowBreak");
          // Stage 2 (15 Nov 2026): a near miss on a spike (its glint's short "tsss") and a sweet landing's gold puff (the
          // chime stays flip.sweetLanding's moment); silent until their files, as the other renderer cues.
          const miss = flipNearMiss(state);
          if (miss && miss.tick > prev.tick && miss.tick <= state.tick) effectCue("flip.nearMiss");
          if ((state.sweetT ?? 0) > (prev.sweetT ?? 0)) effectCue("flip.sweetGold");
        }
        // Stage 2: SURVIVED! with the flow best counting up under it (silent until its file).
        if (state.flow && state.ended === 1 && prev.ended !== 1 && (state.bestStreak ?? 0) > 0) effectCue("flip.flowCount");
        if (state.ended === 0) {
          // The tunnel speeds up a step (every 3 s); only every third step is sounded (9, 18, 27, 36, 45 s).
          if (flipSpeed(state.tick) > flipSpeed(prev.tick) && Math.trunc(state.tick / FLIP_STEP_TICKS) % 3 === 0) effectCue("flip.speedUp");
          // A crumble tile first touched starts to crack; FLIP_CRUMBLE_TICKS later it collapses into lava.
          if ((state.cracks?.length ?? 0) > (prev.cracks?.length ?? 0)) effectCue("flip.crackStart");
          const cracks = state.cracks ?? [];
          for (let k = 0; k < cracks.length; k += 2) {
            const at = flipCrackTick(state, cracks[k]!);
            if (at !== null && at + FLIP_CRUMBLE_TICKS > prev.tick && at + FLIP_CRUMBLE_TICKS <= state.tick) {
              effectCue("flip.collapse");
              break;
            }
          }
        }
      }
      prev = state;
    },
    stop: () => {},
  };
}

/**
 * Roofbound's lava sprint (flipRev 19): the rush of the air with his speed, crystal that rises as the charge fills, the scrape of a slide,
 * and each leap, late leap, charge, smash and stumble. The home stretch's own sounds are the round end's.
 */
export function flipRaceSounds(): GameSounds<FrState> {
  let prev: FrState | null = null;
  const quietAll = (): void => { for (const c of ["flip.wind", "flip.crystalRun", "flip.slideScrape"]) loopCue(c, false); };
  return {
    frame(state, running) {
      beginFrame("flip", state);
      const live = running && !state.done,
        up = live && state.hold === 0,
        v = state.v / FR_MS,
        filling = up && prev !== null && state.crystal > prev.crystal && state.charge < FR_RUN.charge;
      loopCue("flip.wind", live && v > 12, 0.3);
      if (live && v > 12) setCueLoopRate("flip.wind", Math.min(1.45, 0.62 + v / 50 + (state.burn ? 0.1 : 0)));
      loopCue("flip.crystalRun", filling, 0.3);
      if (filling) setCueLoopRate("flip.crystalRun", 0.8 + (0.8 * state.charge) / FR_RUN.charge);
      loopCue("flip.slideScrape", up && state.duck > 0, 0.3);
      if (prev && state.tick > prev.tick)
        for (const { what } of frHappened(prev, state)) {
          if (what === "hit") { sfx("flip.stumble", "arc_crash"); feel("impact"); }
          else if (what === "smash") { sfx("flip.smash", "arc_crash"); effectCue("flip.smashRock"); feel("success"); }
          else if (what === "dash") sfx("flip.dash", "arc_laser_beam", 0.6);
          else if (what === "leap") sfx("flip.leap", "arc_gravity_flip", 0.55, 1, true);
          else if (what === "land") effectCue("flip.land", 60);
          else if (what === "stride") effectCue("flip.lastStride");
          else if (what === "late") effectCue("flip.lateLeap");
          else if (what === "full") effectCue("flip.charged");
          else if (what === "under") effectCue("flip.underBar");
        }
      prev = state;
    },
    stop() {
      quietAll();
      prev = null;
    },
  };
}

/* ============================ Retro Arcade world ============================ */

/** Coin once when the run starts; shared by every Retro Arcade game. */
function retroStart(cue: SoundId) {
  let started = false;
  return (running: boolean) => {
    if (running && !started) {
      started = true;
      sfx(cue, "arc_retro_coin");
    }
  };
}

/**
 * hoverRev 17 (31 Dec 2026, the skimming race). Every contact is heard and felt: a skip's stone-on-water tock climbs two semitones
 * with each link of its chain, a power skip lands deeper, a roll whips round. The engines hum under it, as loud as the thumbs
 * press, with a puff as each comes on.
 */
function skimSounds(): GameSounds<HoverSkimState> {
  let prev: HoverSkimState | null = null;
  let hum = -1;
  let pitch = 1;
  const engine = (level: number) => {
    if (level <= 0) {
      if (hum > 0) stopCueLoop("hover.engine", 160);
      hum = 0;
      return;
    }
    if (hum <= 0) pitch = 1;
    ensureCueLoop("hover.engine", level);
    // The level goes over the loop's own slow fade in, so the hum answers the thumb at once.
    if (hum <= 0 || Math.abs(level - hum) > 0.015) setLoopLevel("hover.engine", level, 50);
    hum = level;
  };
  /** The hum rises a little with the momentum. */
  const tune = (gain: number) => {
    const want = 1 + (0.4 * gain) / HK_GAIN_MAX;
    if (hum <= 0 || Math.abs(want - pitch) < 0.02) return;
    pitch = want;
    setCueLoopRate("hover.engine", want);
  };
  const start = retroStart("hover.start");
  const step = (chain: number) => Math.pow(2, Math.min(chain - 1, 7) / 6);
  return {
    frame(s, running) {
      const last = prev;
      prev = s;
      start(running && s.tick >= HK_START_TICKS);
      engine(running && s.hold === 0 && !s.ended ? (0.3 * (s.left + s.right)) / 512 : 0);
      tune(s.gain);
      if (!last || s.tick <= last.tick) return;
      const light = (q: HoverSkimState) => (q.tick < HK_START_TICKS ? Math.floor(q.tick / HK_LIGHT_TICKS) : -1);
      if (s.tick < HK_START_TICKS && light(s) > light(last)) sfx("hover.thrust", "arc_retro_blip", 0.6, 0.7, true);
      if (s.act & ~last.act && s.hold === 0) sfx("hover.thrust", "arc_retro_blip", 0.14, s.act === HK_BOTH ? 0.7 : 0.9, true);
      if (s.popAt <= last.popAt) return;
      if (s.pop === HK_POP_SKIP) { sfx("hover.skip", "arc_bounce", 1, step(s.chain), true, true); feel("go"); }
      else if (s.pop === HK_POP_POWER) { sfx("hover.powerSkip", "arc_bounce", 1, 1, true); feel("impact"); }
      else if (s.pop === HK_POP_ROLL) { sfx("hover.roll", "arc_retro_pickup", 0.9, 0.94 + 0.03 * Math.min(s.chain, 6), true); feel("success"); }
      else if (s.pop === HK_POP_BRUSH) sfx("hover.skip", "arc_bounce", 0.3, 0.7, true, true);
      else if (s.pop === HK_POP_SCRAPE) { sfx("hover.scrape", "arc_retro_blip", 0.9, 0.8, true); feel("error"); }
      else if (s.pop === HK_POP_CRASH) { sfx("hover.crash", "arc_retro_explode"); feel("impact"); }
      else if (s.pop === HK_POP_FLYING) sfx("hover.star", "arc_retro_pickup", 0.9, 1.25);
      else if (s.ended === 1) effectCue("hover.flyOff");
    },
    stop: () => engine(0),
  };
}

/** hoverRev 16 (22 Dec 2026, the flight race) plays the same cues: the thrust's blip counts the lights, the gate's chime
 * climbs with each right motion in a row, the scrape for a wrong one, the coins for a boost, a narrow lane and a shield.
 * hoverRev 17 (31 Dec 2026, the skimming race) has its own skip, power skip, roll and engine (skimSounds). */
export function hoverSounds(): GameSounds<HoverState | HoverRaceState | HoverSkimState> {
  const skim = skimSounds();
  let prev: HoverState | null = null;
  let was: HoverRaceState | null = null;
  const crash = () => { sfx("hover.crash", "arc_retro_explode"); feel("impact"); };
  const start = retroStart("hover.start");
  // The Retro overhaul (stage 2): the gate chime steps up a semitone for each gate in a row passed without a scrape
  // or a shield breaking (at most an octave), and a scrape (retroMoments' hoverScrape, the renderer's sparks) zings.
  let clean = 0;
  let scraped = -1;
  return {
    frame(state, running) {
      beginFrame("hover", state);
      if (isHoverSkim(state)) return skim.frame(state, running);
      if (isHoverRace(state)) {
        const last = was;
        was = state;
        start(running && state.tick >= HR_START_TICKS);
        if (!last || state.tick <= last.tick) return;
        const light = (s: HoverRaceState) => (s.tick < HR_START_TICKS ? Math.floor(s.tick / HR_LIGHT_TICKS) : -1);
        if (hoverRaceTicks(state) === 0 && light(state) > light(last)) sfx("hover.thrust", "arc_retro_blip", 0.6, 0.7, true);
        if (state.vy === HR_KICK && last.vy !== HR_KICK) sfx("hover.thrust", "arc_retro_blip", 0.18, 0.7, true);
        if (state.boosts > last.boosts || state.flying > last.flying) sfx("hover.star", "arc_retro_pickup", 0.9, 1.25);
        if (state.popAt > last.popAt) {
          if (state.pop === HR_POP_RIGHT || state.pop === HR_POP_STORED) sfx("hover.gate", "arc_retro_note", 1, Math.pow(2, Math.min(state.run, 12) / 12), true, true);
          if (state.pop === HR_POP_STORED || state.pop === HR_POP_NARROW || state.pop === HR_POP_PICK) sfx("hover.star", "arc_retro_coin", 0.8);
          if (state.pop === HR_POP_WRONG) sfx("hover.scrape", "arc_retro_blip", 0.45, 1.9, true);
          if (state.pop === HR_POP_SHIELD) sfx("hover.shieldShatter", "arc_retro_hit", 0.9);
          if (state.pop === HR_POP_WRECK) crash();
        }
        if (state.ended === 1 && last.ended !== 1) effectCue("hover.flyOff");
        return;
      }
      start(running);
      if (prev && state.tick >= prev.tick) retroFinishSound("hover", state.crashed, prev.crashed, 200);
      if (prev && state.tick < prev.tick) { clean = 0; scraped = -1; }
      // Stage 3 of the Retro overhaul: a run flown to the end flies off the top (the round-end payoff).
      if (prev && hoverSurvived(state) && !hoverSurvived(prev)) effectCue("hover.flyOff");
      if (prev && state.tick > prev.tick) {
        if (state.crashed && !prev.crashed) crash();
        else {
          if (state.vy === HOVER_IMPULSE && prev.vy !== HOVER_IMPULSE) sfx("hover.thrust", "arc_retro_blip", 0.18, 0.7, true);
          const scrape = hoverScrape(state);
          if (scrape && scrape.index > scraped) { scraped = scrape.index; clean = 0; sfx("hover.scrape", "arc_retro_blip", 0.45, 1.9, true); }
          if ((state.shieldBreaks ?? 0) > (prev.shieldBreaks ?? 0)) clean = 0;
          if (state.gates > prev.gates) {
            sfx("hover.gate", "arc_retro_note", 1, Math.pow(2, Math.min(clean, 12) / 12), true, true);
            clean += 1;
          }
          // hoverRev 2: a gold star collected.
          if ((state.stars ?? 0) > (prev.stars ?? 0)) sfx("hover.star", "arc_retro_coin", 0.8);
          // hoverRev 9 (the 200 expansion), existing sounds only: a chain star (a quieter coin), a whole chain or a tight
          // gate (the coin, full), a centre line (a soft high coin, higher the better the grade), a shield picked up and
          // a shield breaking in place of a crash.
          if (state.xp) {
            if ((state.chainsDone ?? 0) > (prev.chainsDone ?? 0) || (state.tight ?? 0) > (prev.tight ?? 0)) sfx("hover.star", "arc_retro_coin", 1, 1.25);
            else if ((state.chainHits?.length ?? 0) > (prev.chainHits?.length ?? 0)) sfx("hover.star", "arc_retro_coin", 0.5, 1.12);
            if ((state.ctrLog?.length ?? 0) > (prev.ctrLog?.length ?? 0)) {
              const grade = (state.ctrLog!.at(-1) ?? 0) & 3;
              if (grade === 3) sfx("hover.deadCentre", "arc_retro_coin", 0.6, 1.6, true);
              else sfx("hover.star", "arc_retro_coin", 0.45, 1.3 + 0.1 * grade, true);
            }
            if ((state.pickupsTaken?.length ?? 0) > (prev.pickupsTaken?.length ?? 0)) sfx("hover.star", "arc_retro_pickup", 0.8);
            if ((state.shieldBreaks ?? 0) > (prev.shieldBreaks ?? 0)) sfx("hover.shieldShatter", "arc_retro_hit", 0.9);
          }
          // hoverRev 2: the first two-gap and the first moving barrier scroll into view.
          if (state.rev) {
            const onScreen = (p: HoverPillar | undefined, distance: number) => !!p && p.x0 - distance <= HOVER_WORLD_W * 256;
            const firsts = [state.pillars.find((p) => p.gap2Top !== undefined), state.pillars.find((p) => p.movePhase !== undefined)];
            if (firsts.some((p) => onScreen(p, state.distance) && !onScreen(p, prev!.distance))) effectCue("hover.newHazard");
          }
        }
      }
      prev = state;
    },
    stop: skim.stop,
  };
}

/** snake.rockFalling's length: the rock sprite falls in for this long before it lands. */
const SNAKE_ROCK_FALL_TICKS = 48;

export function snakeSounds(): GameSounds<SnakeState> {
  let prev: SnakeState | null = null;
  const start = retroStart("snake.start");
  return {
    frame(state, running) {
      beginFrame("snake", state);
      start(running);
      const snakeBanked = (n: SnakeState) => !n.lp?.done && !n.ru?.done && !(n.queue.length > 0 && n.eaten >= n.queue.length) && (n.dead || n.tick >= SNAKE_RUN_TICKS);
      if (prev && state.tick >= prev.tick) retroFinishSound("snake", snakeBanked(state), snakeBanked(prev), state.dead ? 200 : 0);
      if (prev && state.tick > prev.tick) {
        if (state.dead && !prev.dead) { sfx("snake.dead", "arc_retro_explode"); feel("impact"); }
        // snakeRev 15: a forgiven crash (the comet holds still; its stand-in the crash's own sound, softer).
        if ((state.graceUsed ?? 0) > (prev.graceUsed ?? 0)) sfx("snake.saved", "arc_retro_explode", 0.6, 1.4);
        // The Retro overhaul, stage 2: the crunch climbs a semitone a star inside the combo window (an octave at most).
        else if (state.eaten > prev.eaten) sfx("snake.eat", "arc_retro_blip", 1, 2 ** (Math.min(12, Math.max(0, (state.combo ?? 1) - 1)) / 12), true);
        // snakeRev 2: a rock's shadow appears, then it lands clear of the head.
        else if ((state.rocks?.length ?? 0) > (prev.rocks?.length ?? 0)) sfx("snake.rockLand", "arc_retro_hit", 0.7);
        else if ((state.rockWarn ?? -1) >= 0 && (prev.rockWarn ?? -1) < 0) sfx("snake.rockWarn", "arc_retro_note", 0.5, 0.7);
        // snakeRev 18: its shadows (several at once are the shower), a loop closed round stars, and an empty one.
        if (isSnakeLoops(state) && isSnakeLoops(prev) && !state.dead) {
          const shadows = snakeLoopFalling(state);
          const fresh = shadows.length - snakeLoopFalling(prev).filter((r) => r.tick > state.tick).length;
          if (fresh > 1) sfx("snake.showerAlarm", "arc_retro_note", 0.7, 0.5, true);
          else if (fresh > 0) sfx("snake.rockWarn", "arc_retro_note", 0.5, 0.7);
          if (shadows.some((r) => r.tick - prev!.tick > SNAKE_ROCK_FALL_TICKS && r.tick - state.tick <= SNAKE_ROCK_FALL_TICKS)) effectCue("snake.rockFalling", 300);
          if (state.lp.captures > prev.lp.captures) effectCue("snake.laneWhoosh", 300);
          if (state.lp.empties > prev.lp.empties) effectCue("snake.rockGraze", 200);
        }
        // snakeRev 19 (the rush): a skim scrapes past, whooshes off and is felt in the hand; a gold star calls as it
        // appears; the turn ticks the moment the thumb asks for it.
        if (isMeteorRush(state) && isMeteorRush(prev) && !state.dead) {
          if (state.ru.skims > prev.ru.skims) { effectCue("snake.rockGraze", 60); effectCue("snake.laneWhoosh", 120); feel("tick"); }
          if ((state.gold ?? -1) >= 0 && state.ru.goldFrom !== prev.ru.goldFrom) sfx("snake.goldHere", "arc_retro_note", 0.7, 1.7);
          if (state.ru.turns.length > prev.ru.turns.length || (state.dir !== prev.dir && prev.ru.turns.length === 0)) effectCue("snake.turn", 40);
          const shadows = meteorRushFalling(state);
          const before = meteorRushFalling(prev);
          if (shadows.some((r) => r.tick > state.tick && !before.some((q) => q.cell === r.cell))) sfx("snake.rockWarn", "arc_retro_note", 0.4, 0.7);
          if (shadows.some((r) => r.tick - prev!.tick > SNAKE_ROCK_FALL_TICKS && r.tick - state.tick <= SNAKE_ROCK_FALL_TICKS)) effectCue("snake.rockFalling", 300);
        }
        // snakeRev 3 meteor shower: a low alarm as the three shadows appear.
        if ((state.showerDone ?? 0) > (prev.showerDone ?? 0)) sfx("snake.showerAlarm", "arc_retro_note", 0.7, 0.5, true);
        // The rock (or the shower) falls in over its last 0.8 s before impact.
        const landings = [(state.rockWarn ?? -1) >= 0 ? state.rockLandTick : undefined, (state.showerWarn?.length ?? 0) > 0 ? state.showerLandTick : undefined];
        if (!state.dead && landings.some((at) => at !== undefined && at - prev!.tick > SNAKE_ROCK_FALL_TICKS && at - state.tick <= SNAKE_ROCK_FALL_TICKS && at > state.tick)) effectCue("snake.rockFalling", 300);
        // A speed step on the 5th, 15th, 25th star (the 10th and 20th have the STREAK banner).
        if (!state.dead && snakeStepTicksOf(state) < snakeStepTicksOf(prev) && state.eaten % 10 !== 0) effectCue("snake.speedUp");
        // Stage 2: a turn ticks, the wrap (snakeRev 13) vwoops, a rock grazed beside the head scrapes.
        if (!state.dead && !state.ru && state.dir !== prev.dir) effectCue("snake.turn", 60);
        if ((state.goldsEaten ?? 0) > (prev.goldsEaten ?? 0)) effectCue("snake.goldStar");
        if ((state.warpsUsed ?? 0) > (prev.warpsUsed ?? 0)) effectCue("snake.warp", 150);
        if ((state.laneRides ?? 0) > (prev.laneRides ?? 0)) effectCue("snake.laneWhoosh", 300);
        if (!state.dead && snakeWrapped(prev, state)) effectCue("snake.wrap", 150);
        if (!state.dead && !state.ru && snakeRockGraze(state) >= 0 && snakeRockGraze(state) !== snakeRockGraze(prev)) effectCue("snake.rockGraze", 200);
      }
      prev = state;
    },
    stop: () => {},
  };
}

/**
 * Lane pitches (Joe's phone notes, 28 Oct 2026): the 8-bit note (C5) climbs a major pentatonic scale lane by lane,
 * C D E G A, so every lane sounds higher than the one to its left and any run of notes stays in key; five entries
 * for beatRev 9's fifth lane (four-lane charts use the first four), and a sixth, the C above, for beatRev 13's six-lane
 * Expert (D5's ladder, 23 Nov 2026; three-lane Easy uses the first three).
 */
export const BEAT_LANE_RATES = [0, 2, 4, 7, 9, 12].map((semitones) => 2 ** (semitones / 12));

export function beatSounds(): GameSounds<BeatState> {
  let prev: BeatState | null = null;
  const start = retroStart("beat.start");
  return {
    frame(state, running) {
      beginFrame("beat", state);
      start(running);
      const beatBanked = (b: BeatState) =>
        !(b.chart.ticks.length > 0 && b.maxCombo >= b.chart.ticks.length) && b.tick >= (b.exp ? BEAT_V9_RUN_TICKS : BEAT_RUN_TICKS);
      if (prev && state.tick >= prev.tick) retroFinishSound("beat", beatBanked(state), beatBanked(prev));
      if (prev && state.tick > prev.tick) {
        // A combo of 10 or more broken: its glow bands vanish (its own file stands in for the miss).
        const broke = prev.combo >= 10 && state.combo < prev.combo;
        if (broke) effectCue("beat.comboLost");
        if (state.misses > prev.misses && !(broke && cueHasFile("beat.comboLost"))) sfx("beat.miss", "arc_retro_hit");
        // beatRev 2+: the first swipe notes come into the lanes.
        const firstSwipe = state.chart.swipes?.findIndex((d) => d !== 0) ?? -1;
        const swipeAt = firstSwipe >= 0 ? state.chart.ticks[firstSwipe]! - beatFallOf(state) : -1;
        if (swipeAt >= 0 && prev.tick < swipeAt && state.tick >= swipeAt) effectCue("beat.swipeArrive");
        const hits = state.perfect + state.good + state.ok - (prev.perfect + prev.good + prev.ok);
        const heldNew = state.lastJudge === BEAT_JUDGE_PENDING && state.judgeAge === 0;
        // An own file keeps the lane pitch.
        if (hits > 0 || heldNew) sfx("beat.note", "arc_retro_note", 0.8, BEAT_LANE_RATES[Math.max(0, state.lastLane)] ?? 1, true, true);
        // The combo glow steps up a tier (10, 25, 50); 10 and 50 are also every-ten banners (beat.comboTen).
        const tier = (c: number) => BEAT_COMBO_TIERS.filter((t) => c >= t).length;
        if (tier(state.combo) > tier(prev.combo) && state.combo % 10 !== 0) effectCue("beat.comboTier");
        // The Retro overhaul, stage 2: fever starting rises, and a held note crackles while it is held.
        if ((state.fevers ?? 0) > (prev.fevers ?? 0)) effectCue("beat.feverRiser");
        // A hold note released cleanly (a lane stops holding as a hit is counted) crackles; a miss also thuds.
        if (hits > 0 && prev.holding.some((h, lane) => h >= 0 && (state.holding[lane] ?? -1) < 0)) effectCue("beat.holdCrackle", 80);
        if (state.misses > prev.misses) effectCue("beat.missThud", 60);
      }
      prev = state;
    },
    stop: () => {},
  };
}

/**
 * Breaker's brick break climbs with the streak (the game-feel kit, lane C, C5, 29 Nov 2026): a semitone a brick of the
 * no-touch chain (brkRev 9+, the combo the milestone callouts follow), up to an octave, so a long chain sounds as it
 * builds; rounds without the chain keep the quick-volley rise (bricks within half a second of each other).
 */
export function breakerBreakRate(chain: number | undefined, volley: number): number {
  const step = chain !== undefined ? Math.max(0, chain - 1) : volley;
  return Math.pow(2, Math.min(step, 12) / 12);
}

export function breakerSounds(): GameSounds<BrkState> {
  let prev: BrkState | null = null;
  const start = retroStart("breaker.start");
  // The Retro overhaul (stage 2): the break sound steps up a semitone for each brick broken within half a second of the
  // last (a volley), at most an octave.
  let volley = 0;
  let lastBreak = -999;
  return {
    frame(state, running) {
      beginFrame("breaker", state);
      start(running);
      const brkBanked = (b: BrkState) => !b.cleared && (b.tick >= BRK_RUN_TICKS || Boolean(b.out));
      if (prev && state.tick >= prev.tick) retroFinishSound("breaker", brkBanked(state), brkBanked(prev));
      if (prev && state.tick < prev.tick) { volley = 0; lastBreak = -999; }
      // Stage 3: the wall cleared, the time left ticking into speed points (the round-end payoff).
      if (prev && state.cleared && !prev.cleared) effectCue("breaker.timeToPoints");
      if (prev && state.tick > prev.tick) {
        if (state.losses > prev.losses) { sfx("breaker.ballLost", "arc_retro_explode"); feel("impact"); }
        if (state.powerUps > prev.powerUps) sfx("breaker.powerUp", "arc_retro_pickup");
        // brkRev 2: Fireball lit.
        if ((state.fireballs ?? 0) > (prev.fireballs ?? 0)) sfx("breaker.fireballLit", "arc_retro_coin", 0.8);
        // A brick destroyed bursts into pixels: its own cue stands in for the hit once it has a file.
        const broke = brkDestroyed(state) > brkDestroyed(prev);
        if (broke) {
          volley = state.tick - lastBreak <= 30 ? volley + 1 : 0;
          lastBreak = state.tick;
          effectCue("breaker.brickBreak", 40, breakerBreakRate(state.chain, volley));
        }
        // Stage 2: each hit on a gold brick rings a metallic tang; a caught power-up's icon pops with a blip.
        if (state.bricks.some((hp, i) => hp > 0 && hp < (prev!.bricks[i] ?? 0) && brkIsGold(state, i))) sfx("breaker.goldTang", "arc_retro_coin", 0.6, 1.6, true);
        if (state.powerUps > prev.powerUps) sfx("breaker.capsuleIcon", "arc_retro_blip", 0.45, 1.5, true);
        if (state.hits > prev.hits && !(broke && cueHasFile("breaker.brickBreak"))) sfx("breaker.brickHit", "arc_retro_hit", 0.8, 1, true);
        if (state.capsules.length > prev.capsules.length) effectCue("breaker.capsuleDrop");
        if (!state.fire && prev.fire) effectCue("breaker.fireballOut");
        if (state.pause === 0 && prev.pause > 0 && state.losses === prev.losses) effectCue("breaker.relaunch");
        // brkRev 2+: rows 3 and 7 start sliding (30 s, 60 s).
        if (!state.arc && state.slide && BRK_SLIDE_STARTS.some((at) => prev!.tick < at && state.tick >= at)) effectCue("breaker.rowsSlide");
        // brkRev 16: a charged return rings over the paddle's thock.
        if ((state.charged ?? 0) > (prev.charged ?? 0)) sfx("breaker.goldTang", "arc_retro_coin", 0.5, 1.3, true);
        // brkRev 17: a ball caught and held lands with the paddle's thock, lower; let go, it launches.
        if ((state.hold ?? 0) > 0 && !(prev.hold ?? 0)) sfx("breaker.paddle", "arc_retro_blip", 0.8, 0.7, true, true);
        if ((state.shots ?? 0) > (prev.shots ?? 0)) effectCue("breaker.relaunch");
        // Laser fired: the beam timer jumps to full; one instance per fired ball.
        if (state.beam > prev.beam) sfx("breaker.laser", "arc_laser_beam", 0.8);
        for (let b = 0; b < state.balls.length - prev.balls.length; b++) sfx("breaker.multiball", "arc_multiball", 0.7);
        // Paddle hit: a ball near the paddle that was falling and now rises.
        const paddleHit = state.balls.some((ball, i) => {
          const before = prev!.balls[i];
          return !!before && before.vy > 0 && ball.vy < 0 && ball.y > (brkPaddleY(state) - 40) * 256;
        });
        // Stage 2: the paddle's thock is pitched by where the ball struck it (higher towards either end).
        const struck = state.balls.find((ball, i) => {
          const before = prev!.balls[i];
          return !!before && before.vy > 0 && ball.vy < 0 && ball.y > (brkPaddleY(state) - 40) * 256;
        });
        const off = struck ? Math.min(1, Math.abs(struck.x / 256 - state.paddleX) / (brkPaddleWOf(state) / 2)) : 0;
        if (paddleHit) sfx("breaker.paddle", "arc_retro_blip", 0.8, 0.9 + 0.25 * off, true, true);
        // A ball off a side wall or the ceiling: turned back with no brick hit and no paddle return.
        else if (state.hits === prev.hits && state.balls.length === prev.balls.length && state.balls.some((ball, i) => turnedBack(prev!.balls[i], ball))) effectCue("breaker.wallBounce");
        // brkRev 9 (the expansion, existing sounds only): a gold brick broken chimes, a bounce off gold clinks,
        // a combo stepping up to ×2 or ×3 rings the pickup a little higher.
        if ((state.goldBroken ?? 0) > (prev.goldBroken ?? 0)) sfx("breaker.fireballLit", "arc_retro_coin", 0.9, 1.25);
        else if ((state.clinks ?? 0) > (prev.clinks ?? 0)) effectCue("breaker.wallBounce", 0, 1.4);
        if ((state.comboUps ?? 0) > (prev.comboUps ?? 0)) sfx("breaker.powerUp", "arc_retro_pickup", 0.7, 1.2);
      }
      prev = state;
    },
    stop: () => {},
  };
}

/**
 * A follow-on sound shortly after its moment (presentation only): a second moment on the same frame (a bonus after a
 * clear, the end tally after a crash, each ball of a multiball) sounds a beat later instead of on top of the first.
 */
function later(ms: number, play: () => void): void {
  if (ms <= 0) play();
  else if (typeof setTimeout !== "undefined") setTimeout(play, ms);
}

/**
 * Stage 12 F4: the Retro family's every-run finish sounds as its marquee opens (`delayMs` after the run's end, matching
 * the marquee's own delay): the game's `<game>.finish` slot once it has a file, the streak flourish until then.
 */
function retroFinishSound(game: string, now: boolean, before: boolean, delayMs = 0): void {
  if (now && !before) later(delayMs, () => ownCue(`${game}.finish`, "shared.celebrate.streak"));
}

/**
 * Stage 12 F5 (5 Dec 2026): the Action and Strategy plaque's sound, once as the plaque stamps in: the game's own
 * `<game>.finish` recording once set, the shared streak flourish until then (as the Retro family's).
 */
function plaqueFinish(game: string, fxGame = game): (shows: boolean) => void {
  let seen = false;
  return (shows) => {
    // Joe's rule (5 Dec 2026): the game's own moment first, so the sound waits for its last banner, as the plaque does.
    if (shows && !seen && arcadeFxNow() >= arcadeFxMomentUntil(fxGame)) {
      ownCue(`${game}.finish`, "shared.celebrate.streak");
      seen = true;
    } else if (!shows) seen = false;
  };
}

/** A game's finish sound played from its stage (Gemstone's, beside the goal ticks): the same `<game>.finish` as above. */
export function playGameFinish(game: string): void {
  ownCue(`${game}.finish`, "shared.celebrate.streak");
}

/** Pinball's multiball start sounds this far apart, one for each extra ball released. */
const PIN_MULTIBALL_STAGGER_MS = 120;

/** The pinball run is over (the time, or every ball drained). */
function pinOver(state: PinState): boolean {
  return state.tick >= pinRunTicksOf(state) || state.lost >= pinBallsOf(state as never) || ((state as Partial<Pin4State>).call !== undefined && state.endedTick > 0);
}

export function pinballSounds(): GameSounds<PinState> {
  let prev: PinState | null = null;
  const start = retroStart("pinball.start");
  return {
    frame(state, running) {
      beginFrame("pinball", state);
      start(running);
      // Stage 3: at the run's end the table's points roll up on the counter (the round-end payoff).
      if (prev && pinOver(state) && !pinOver(prev)) effectCue("pinball.counterRoll");
      // pinRev 8 (stage 3): an outlane save (the counter the sim keeps).
      if (prev && ((state as { outSaves?: number }).outSaves ?? 0) > ((prev as { outSaves?: number }).outSaves ?? 0)) effectCue("pinball.outlaneSave");
      if (prev && state.tick > prev.tick) {
        // The last ball launched (BALL 3/3); every ball drained before time (its own file stands in for the drain).
        // pinRev 4 plunges a new ball for each lock, so its last ball is the one after the second drain.
        const p4 = state as Partial<Pin4State>;
        const q4 = prev as Partial<Pin4State>;
        if (p4.rev4 ? state.lost === pinBallsOf(state as never) - 1 && prev.lost < pinBallsOf(state as never) - 1 : state.launched >= PIN_BALLS && prev.launched < PIN_BALLS) effectCue("pinball.lastBall");
        // pinRev 4 (the expansion; existing sounds only): a ramp zaps, a combo crackles, a lock dings,
        // multiball zaps, a jackpot or a skill shot chimes.
        if (p4.rev4) {
          if ((p4.ramps ?? 0) > (q4.ramps ?? 0)) {
            const combo = p4.combo ?? 1;
            if (combo > 1) sfx(`shared.celebrate.crackle${Math.min(3, combo - 1)}` as SoundId, "arc_retro_pickup", 0.9);
            // A plain ramp shot: the ramp light chasing the ball up (its own file in place of the zap).
            else overCue("pinball.rampChase", () => sfx("shared.celebrate.zap", "arc_retro_pickup", 0.8));
          }
          // The Retro overhaul, stage 2: the lock, multiball starting and ending have their own slots (the old sounds
          // stand in until Joe's recordings arrive).
          if ((p4.locksMade ?? 0) > (q4.locksMade ?? 0)) {
            if (cueHasFile("pinball.ballLocked")) effectCue("pinball.ballLocked");
            else sfx("shared.celebrate.countDing", "tick", 0.9);
          }
          if ((p4.multiballs ?? 0) > (q4.multiballs ?? 0)) {
            // Joe (18 Nov 2026): the start sound once for each extra ball multiball releases (the sim queues them in
            // `releases`; any already out this frame are new `extras`), PIN_MULTIBALL_STAGGER_MS apart.
            const balls = Math.max(1, (p4.releases?.length ?? 0) + Math.max(0, (p4.extras?.length ?? 0) - (q4.extras?.length ?? 0)));
            // Joe (19 Nov 2026): each ball plays the sound multiball played before #453 (the zap), not the
            // pinball.multiballStart recording (its file is kept, unused).
            const play = () => sfx("shared.celebrate.zap", "arc_retro_pickup", 1);
            for (let i = 0; i < balls; i++) later(i * PIN_MULTIBALL_STAGGER_MS, play);
          }
          if ((q4.extras?.length ?? 0) > 0 && (p4.extras?.length ?? 0) === 0 && state.live) effectCue("pinball.multiballEnd");
          if ((p4.jackpots ?? 0) > (q4.jackpots ?? 0) || (p4.skills ?? 0) > (q4.skills ?? 0)) sfx("shared.celebrate.chime", "correct", 0.9);
        }
        const over = state.lost >= pinBallsOf(state as never) && prev.lost < pinBallsOf(state as never) && state.tick < pinRunTicksOf(state);
        // Stage 12 F4: no falling "game over" phrase: the run's end plays the finish as the counter rolls (below).
        if (state.lost > prev.lost) feel("impact");
        if (state.lost > prev.lost) sfx("pinball.ballLost", "arc_retro_explode");
        if (state.live && !prev.live) sfx("pinball.launch", "arc_bounce", 0.8);
        if (state.bumps > prev.bumps) sfx("pinball.bumperHit", "arc_retro_hit", 0.8, 1, true);
        if (state.slings > prev.slings) sfx("pinball.sling", "arc_retro_blip", 0.6, 1.3, true);
        if (state.drops > prev.drops) sfx("pinball.dropTarget", "arc_retro_coin", 0.8, 1, true);
        // pinRev 4+: J-O-U-L-Z completed plays its own sting (1 Nov 2026, docs/sound-cues/arcade-effects.md) in place of the bank sound.
        const joulz = !!p4.rev4 && state.laneSets > prev.laneSets && cueHasFile("pinball.joulz");
        if (joulz) effectCue("pinball.joulz");
        if ((state.banks > prev.banks && !joulz) || (state.laneSets > prev.laneSets && !joulz)) sfx("pinball.bankComplete", "arc_retro_pickup");
        else if (state.laneLights > prev.laneLights) sfx("pinball.laneLight", "arc_retro_note", 0.8);
        // The light row under the table (arenaFills.renderer.ts, display only): one lamp a bumper or sling,
        // two a drop target or lit lane, a chase along all five for a bank or the multiplier lanes.
        if (state.banks > prev.banks || state.laneSets > prev.laneSets) arenaLight("pinball", 5);
        else if (state.drops > prev.drops || state.laneLights > prev.laneLights) arenaLight("pinball", 2);
        else if (state.bumps > prev.bumps || state.slings > prev.slings) arenaLight("pinball", 1);
        if (state.spins > prev.spins) sfx("pinball.spinner", "arc_retro_blip", 0.5, 1.6, true);
        // A flipper raised (each side once per press).
        if ((state.held & ~prev.held) !== 0) sfx("pinball.flipper", "arc_retro_blip", 0.7, 0.8, true);
        // A dropped bank pops back up (not a drain, which turns every light off).
        if (prev.targets !== 0 && state.targets === 0 && state.drops === prev.drops && state.lost === prev.lost) effectCue("pinball.bankReset");
      }
      prev = state;
    },
    stop: () => {},
  };
}

/** A return's pok, a semitone up for each one before it in the rally. */
const rallyReturn = (before: number, volume = 1) => sfx("rally.hit", "arc_retro_blip", volume, Math.pow(2, Math.min(before, 12) / 12), true, true);
/** A ball that got past the paddle. */
function rallyMissed(): void {
  sfx("rally.lifeLost", "arc_retro_explode", 0.7);
  feel("impact");
}

/**
 * Rally live (live/games/rally/court.ts says when): Rally's own cues, and nothing new. This player's return is felt as well as
 * heard; the rival's is further away.
 */
export function rallyLiveSounds() {
  quiet = new Set();
  return {
    start: () => sfx("rally.start", "arc_retro_coin"),
    serve: () => effectCue("rally.serve"),
    wall: () => effectCue("rally.wallBounce"),
    hit(before: number, mine: boolean) {
      rallyReturn(before, mine ? 1 : 0.6);
      if (mine) cardFeel();
    },
    point(won: boolean) {
      if (!won) return rallyMissed();
      sfx("rally.goldHit", "arc_retro_note");
      cardFeel();
    },
  };
}

/**
 * Puck Rush live (live/games/puckrush/action.ts says when): Puck Rush's own cues, and nothing new. A strike is as loud as it is hard,
 * this player's felt as well as heard, the rival's further away; a goal let in is the keeper's clank and a knock in the hand.
 */
export function puckRushLiveSounds() {
  quiet = new Set();
  return {
    hit(hard: number, mine: boolean) {
      sfx("puckrush.shot", "arc_wood_knock", (0.25 + 0.65 * hard) * (mine ? 1 : 0.6), 1 + 0.2 * hard, true, true);
      if (mine) cardFeel();
    },
    rail: (hard: number) => sfx("puckrush.rail", "arc_bounce", 0.3 + 0.4 * hard, 1.1, true),
    goal(mine: boolean) {
      if (mine) sfx("puckrush.goal", "arc_fair_sting", 0.95);
      else sfx("puckrush.save", "arc_clank", 0.85);
      feel(mine ? "success" : "impact");
    },
    glide: (on: boolean) => loopCue("puckrush.glide", on, SURFACE_VOLUME),
    stop: () => loopCue("puckrush.glide", false),
  };
}

/** Live Curl Champ (src/lib/live/games/curlchamp/action.ts says when): Practice's own cues. */
export function curlChampLiveSounds() {
  quiet = new Set();
  return {
    slide: (on: boolean) => loopCue("curling.slide", on, SURFACE_VOLUME),
    sweep: (on: boolean) => loopCue("curling.sweep", on, SURFACE_VOLUME),
    release(mine: boolean) {
      effectCue("curling.release");
      if (mine) cardFeel();
    },
    hit(mine: boolean) {
      effectCue("curling.hit", 80);
      if (mine) cardFeel();
    },
    board: (_mine: boolean) => effectCue("curling.board", 120),
    count(mine: boolean | null) {
      effectCue(mine ? "curling.applause" : mine === null ? "curling.ooh" : "curling.aw");
      if (mine) cardFeel();
    },
    notch() {
      sfx("shared.celebrate.countTick", "tick", 0.8);
      cardFeel();
    },
    tick: () => sfx("shared.celebrate.countTick", "tick", 0.8),
    turn: () => effectCue("curling.shot"),
    stop() {
      loopCue("curling.slide", false);
      loopCue("curling.sweep", false);
    },
  };
}

/**
 * An attack in any live game that has one (live/games/kit/attack.ts; live/games/kit/attackWatch.ts says when): sent, on its way to
 * this player, taken off, landed on them, and the rival's run over. The shared Retro sounds, so it is learnt once; no new files.
 */
export function attackSounds() {
  quiet = new Set();
  return {
    send: (n: number) => sfx("arc_retro_pickup", "arc_retro_pickup", 0.7, n > 2 ? 0.9 : 1.15),
    coming() {
      const warn = () => sfx("arc_retro_blip", "arc_retro_blip", 0.8, 0.7);
      warn();
      later(170, warn);
    },
    cancel: () => sfx("arc_retro_note", "arc_retro_note", 0.8, 1.3),
    land(n: number) {
      sfx("arc_retro_explode", "arc_retro_explode", n > 2 ? 0.8 : 0.6, 0.75);
      feel("impact");
    },
    out: () => sfx("arc_retro_explode", "arc_retro_explode", 0.7, 1.2),
  };
}

export function rallySounds(): GameSounds<RallyState> {
  let prev: RallyState | null = null;
  const start = retroStart("rally.start");
  // The Retro overhaul (stage 2): the return's pok rises a semitone for each return in a row (a rally), at most an
  // octave, and starts again after a miss.
  let rally = 0;
  return {
    frame(state, running) {
      beginFrame("rally", state);
      start(running);
      const rallyEnded = (r: RallyState) => r.dead || r.tick >= RALLY_RUN_TICKS || Boolean(r.atk?.doneAt);
      if (prev && state.tick >= prev.tick) retroFinishSound("rally", rallyEnded(state), rallyEnded(prev), state.dead ? 200 : 0);
      if (prev && state.tick < prev.tick) rally = 0;
      if (prev && state.tick > prev.tick) {
        if ((state.lostAt ?? 0) > (prev.lostAt ?? 0)) rally = 0;
        if ((state.spun ?? 0) > (prev.spun ?? 0)) sfx("rally.fwip", "arc_retro_blip", 0.4, 1.8, true);
        if (state.hits + state.goldHits > prev.hits + prev.goldHits && rallyEdgeSave(state, rallyPaddleWOf(state))) sfx("rally.edgeSave", "arc_retro_hit", 0.45, 1.7, true);
        if (state.dead && !prev.dead) { sfx("rally.dead", "arc_retro_explode"); feel("impact"); }
        // rallyRev 13: a life lost (the run goes on), the serve after it and a spin shot.
        if (!state.dead && (state.lostAt ?? 0) > (prev.lostAt ?? 0)) rallyMissed();
        if ((prev.relaunch ?? 0) > 0 && (state.relaunch ?? 0) === 0 && !state.dead) effectCue("rally.serve");
        // rallyRev 17: a finish plays the spin shot's cue (its own sound is Codex's to choose).
        const finishes = (r: RallyState) => (r.atk ? r.atk.standards + r.atk.difficults : 0);
        if ((state.spinScores ?? 0) > (prev.spinScores ?? 0) || finishes(state) > finishes(prev)) effectCue("rally.spinShot");
        if (state.goldHits > prev.goldHits) sfx("rally.goldHit", "arc_retro_note");
        if (state.hits > prev.hits) {
          rallyReturn(rally);
          rally += 1;
        }
        // The light row under the court (arenaFills.renderer.ts, display only): one lamp a return, two a
        // gold hit, three a pad, a chase along all five every 10th return.
        const total = (x: RallyState) => x.hits + x.goldHits;
        if (state.hits > prev.hits && state.hits % 10 === 0) arenaLight("rally", 5);
        else if ((state.targetHits ?? 0) > (prev.targetHits ?? 0)) arenaLight("rally", 3);
        else if (state.goldHits > prev.goldHits) arenaLight("rally", 2);
        else if (total(state) > total(prev)) arenaLight("rally", 1);
        if (state.golds.length > prev.golds.length) effectCue("rally.goldEnter");
        // A ball off a side or the far wall (not the paddle, a bumper or a pad).
        const plain = state.hits === prev.hits && state.goldHits === prev.goldHits && (state.bounces ?? 0) === (prev.bounces ?? 0) && (state.targetHits ?? 0) === (prev.targetHits ?? 0);
        if (plain && !state.dead && (turnedBack(prev, state) || (state.golds.length === prev.golds.length && state.golds.some((g, i) => turnedBack(prev!.golds[i], g))))) effectCue("rally.wallBounce");
        // Rev 2+: the BUMPER warning blinks 2 s before a bumper appears, then it is in play.
        const crossed = (at: number) => prev!.tick < at && state.tick >= at;
        if ((state.bumper && crossed(RALLY_BUMPER_FROM - 120)) || (state.bumper2 && crossed(RALLY_BUMPER2_FROM - 120))) effectCue("rally.bumperWarn");
        if ((state.bumper && crossed(RALLY_BUMPER_FROM)) || (state.bumper2 && crossed(RALLY_BUMPER2_FROM))) effectCue("rally.bumperIn");
      }
      prev = state;
    },
    stop: () => {},
  };
}

/** Floor-bounce pitch per atom size (0 is the biggest). */
const BURST_BOUNCE_RATES = [0.7, 0.85, 1.05, 1.25];
function burstTouching(s: BurstState): boolean {
  const ceil = burstCeiling(s.wave, burstFloorY(s));
  return s.balls.some((b) => b.y / 256 - (b.ring ? fusionRadius(s, b) : burstRadius(s, b.size)) <= ceil + 2);
}

/** A bonus or tally that follows a moment on the same frame sounds this long after it (later). */
const BONUS_AFTER_MS = 250;
/** A run-end tally after a run-ending crash waits for the crash to sound first. */
const TALLY_AFTER_CRASH_MS = 500;

/** Fission's split pitch by atom size (0 = the biggest): lower for big atoms, higher for small (the Retro overhaul). */
const BURST_SPLIT_RATES = [0.82, 0.94, 1.06, 1.2] as const;
export function burstSounds(): GameSounds<BurstState> {
  let prev: BurstState | null = null;
  const start = retroStart("burst.start");
  return {
    frame(state, running) {
      beginFrame("burst", state);
      start(running);
      const burstBanked = (b: BurstState) => b.ended !== 0 && !b.done && !(b.ended === 1 && !b.fu && b.lives === burstLivesOf(b) && b.cleared >= 4);
      if (prev && state.tick >= prev.tick) retroFinishSound("burst", burstBanked(state), burstBanked(prev), state.ended === 2 ? 200 : 0);
      if (prev && state.tick > prev.tick) {
        // Stage 12 F4: the last life lost sounds as a life lost; the RUN BANKED marquee's finish follows (no game-over sting).
        if (state.ended === 2 && prev.ended !== 2) { sfx("burst.lifeLost", "arc_lose_life"); feel("impact"); }
        else if (state.lives < prev.lives) { sfx("burst.lifeLost", "arc_lose_life"); feel("impact"); effectCue("burst.lifeIconBreak"); }
        // The Retro overhaul, stage 2: a split pitched by the atom's size (the biggest lowest).
        if (state.hits > prev.hits) sfx("burst.hit", "arc_retro_hit", 0.8, BURST_SPLIT_RATES[state.popSize] ?? 1, true);
        // A wasted beam fizzling at the ceiling (burstRev 11's whiffs), and an atom skimming over the ship.
        if ((state.whiffs ?? 0) > (prev.whiffs ?? 0)) effectCue("burst.fizzle", 120);
        if (burstOverhead(state) && !burstOverhead(prev)) effectCue("burst.overheadHum", 400);
        if ((state.shield && !prev.shield) || (state.burst && !prev.burst)) sfx("burst.powerUp", "arc_retro_pickup");
        // burstRev 2: a FREEZE icon caught.
        if ((state.freezes ?? 0) > (prev.freezes ?? 0)) sfx("burst.freezeCaught", "arc_retro_coin", 0.8);
        if (state.shots.length > prev.shots.length) sfx("burst.shot", "arc_retro_blip", 0.6, 1, true);
        if (state.icons.length > prev.icons.length) effectCue("burst.iconDrop");
        if (!state.shield && prev.shield && state.lives === prev.lives) effectCue("burst.shieldBreak");
        if (!state.freeze && prev.freeze) effectCue("burst.thaw");
        if (state.wave > prev.wave) effectCue("burst.newWave");
        // The wave-clear bonus ("CLEAR +n") ticking in, a beat after the wave-cleared moment.
        if ((state.clearPts ?? 0) > (prev.clearPts ?? 0)) later(BONUS_AFTER_MS, () => effectCue("burst.clearTick"));
        // The ceiling flashes white as an atom touches it (as the renderer works it out).
        if (burstTouching(state) && !burstTouching(prev)) effectCue("burst.ceilingTouch");
        // An atom bounces off the floor, pitched by its size (the biggest that bounced).
        if (state.hits === prev.hits && state.balls.length === prev.balls.length) {
          let size = -1;
          state.balls.forEach((b, i) => {
            const a = prev!.balls[i];
            if (a && a.size === b.size && a.vy > 0 && b.vy < 0 && (size < 0 || b.size < size)) size = b.size;
          });
          if (size >= 0) effectCue("burst.atomBounce", 0, BURST_BOUNCE_RATES[size] ?? 1);
        }
        if (state.lives === 1 && prev.lives > 1 && state.ended === 0) effectCue("burst.lastLife");
      }
      prev = state;
    },
    stop: () => {},
  };
}

/* ============================== Fairground world ============================= */

/** Sting once when a run finishes perfect; shared by every Fairground game. */
function fairPerfect(cue: SoundId) {
  let played = false;
  return (perfect: boolean) => {
    if (perfect && !played) {
      played = true;
      sfx(cue, "arc_fair_sting");
    }
  };
}

/** The ball now in hand brings something new: the narrower bucket (throw 4), the first spinner or the first trolley. */
function binTossNewHazard(s: BinTossState): boolean {
  const i = s.throwIndex;
  const first = (has: (k: number) => boolean) => has(i) && !Array.from({ length: i }, (_, k) => k).some(has);
  return i === BINTOSS_NARROW_FROM || first((k) => !!s.spinners?.[k]) || first((k) => (s.slides[k]?.amp ?? 0) > 0);
}

export function binTossSounds(): GameSounds<BinTossState> {
  let prev: BinTossState | null = null;
  const perfect = fairPerfect("bintoss.perfect");
  let gustFor = -1;
  return {
    frame(state, running) {
      beginFrame("bintoss", state);
      // The boardwalk's ambience under the music (6 Nov 2026), and a gust as each windy throw comes into hand.
      ambienceCue("bintoss.ambience", running);
      if (running && state.phase === BINTOSS_AIM && state.throwIndex !== gustFor) {
        gustFor = state.throwIndex;
        if ((state.winds[state.throwIndex] ?? 0) !== 0) effectCue("bintoss.wind");
      }
      if (prev && state.tick > prev.tick) {
        if (state.baskets > prev.baskets) {
          sfx("bintoss.basket", "arc_fair_bucket");
          if (state.baskets === BINTOSS_THROWS) sfx("bintoss.allBaskets", "arc_fair_bell");
        } else if (state.resolved > prev.resolved) sfx("bintoss.missBounce", "arc_bounce", 0.7);
        if (state.wobbleTick !== prev.wobbleTick && state.wobbleTick > 0) sfx("bintoss.wobble", "arc_bounce", 0.7, 1, true);
        if (state.hooped && !prev.hooped) effectCue("bintoss.hoopGlow");
        if (state.knockTick !== prev.knockTick && (state.knockTick ?? 0) > 0) effectCue("bintoss.spinnerKnock", 100);
        if (prev.phase === BINTOSS_AIM && state.phase === BINTOSS_FLY) effectCue("bintoss.throw");
        if (prev.phase === BINTOSS_WAIT && state.phase === BINTOSS_AIM && binTossNewHazard(state)) effectCue("bintoss.newHazard");
        perfect(state.baskets === BINTOSS_THROWS);
      }
      prev = state;
    },
    stop: () => stopCueLoop("bintoss.ambience"),
  };
}

export function bullseyeSounds(): GameSounds<BullseyeState> {
  let prev: BullseyeState | null = null;
  const perfect = fairPerfect("bullseye.perfect");
  return {
    frame(state, running) {
      beginFrame("bullseye", state);
      // The darts stall's ambience under the music (6 Nov 2026).
      ambienceCue("bullseye.ambience", running);
      if (prev && state.tick > prev.tick) {
        if (state.flightTick > 0 && prev.flightTick === 0) effectCue("bullseye.dartThrow");
        if (prev.flightTick > 0 && state.flightTick === 0 && state.hits.length > 0) {
          sfx("bullseye.thud", "arc_fair_thud");
          if (state.hits[state.hits.length - 1]!.value === 10) sfx("bullseye.bull", "arc_fair_bell");
        }
        perfect(state.hits.length === BULLSEYE_ARROWS && state.flightTick === 0 && state.total === BULLSEYE_ARROWS * 10);
      }
      prev = state;
    },
    stop: () => stopCueLoop("bullseye.ambience"),
  };
}

/* ================================ Toybox world =============================== */

const ROLL_VOLUME = 0.14;
const KNOCK_GAP_MS = 80;

/** Wood knock on ball-to-wall contact, at most one per 80 ms. */
function toyKnock(cue: SoundId) {
  let lastAt = -Infinity;
  return () => {
    const now = typeof performance === "undefined" ? 0 : performance.now();
    if (now - lastAt < KNOCK_GAP_MS) return;
    lastAt = now;
    sfx(cue, "arc_wood_knock", 0.7, 1, true);
  };
}

/** Quiet marble-roll loop while the player's ball moves. */
function toyRoll(cue: SoundId, moving: boolean) {
  if (moving) ensureSlotLoop(cue, "arc_marble_roll", ROLL_VOLUME);
  else stopSlotLoop(cue, "arc_marble_roll");
}

/** Speed (1/256 px a tick) above which a stop against a wall counts as a knock. */
const TILT_KNOCK_SPEED = 100;
const TILT_ROLL_SPEED = 40;

export function tiltSounds(): GameSounds<TiltState> {
  let prev: TiltState | null = null;
  const knock = toyKnock("tilt.knock");
  const finish = plaqueFinish("tilt");
  return {
    frame(state, running) {
      beginFrame("tilt", state);
      finish(tiltShowsFinish(state));
      toyRoll("tilt.roll", running && Math.abs(state.vx) + Math.abs(state.vy) > TILT_ROLL_SPEED);
      if (prev && state.tick > prev.tick) {
        if (state.caught && !prev.caught) { sfx("tilt.caught", "arc_crash"); feel("impact"); }
        else if (state.ended === 2 && prev.ended !== 2) effectCue("tilt.pitFall");
        if (prev.chaser && !state.chaser && !state.caught && state.level === prev.level) effectCue("tilt.chaserFall");
        // The Strategy overhaul (15 Nov 2026): a light success haptic as a marble reaches its cup.
        if (state.mazes > prev.mazes) { sfx("tilt.mazeDone", "arc_marble_clink"); feel("success"); effectCue("tilt.discSwap", 300); }
        else if ((state.cupped ?? 0) > (prev.cupped ?? 0)) sfx("tilt.cup", "arc_marble_clink", 0.7);
        if ((state.stars ?? 0) > (prev.stars ?? 0)) sfx("tilt.starTaken", "arc_leaf_collect", 0.8);
        // tiltRev 8: a quick star is the star's chime a little higher; a key opens its gate with the latch; a fall
        // into a black hole (the marble goes back to its start) is the old run-ending fall's cue.
        if ((state.quickTaken ?? 0) > (prev.quickTaken ?? 0)) sfx("tilt.starTaken", "arc_leaf_collect", 0.8, 1.25);
        if ((state.keysTaken ?? 0) > (prev.keysTaken ?? 0)) sfx("tilt.gate", "arc_latch");
        // tiltRev 15: a plate's gate locking open is the same latch.
        else if (state.level === prev.level && (state.plateLock ?? 0) > (prev.plateLock ?? 0)) sfx("tilt.gate", "arc_latch");
        // tiltRev 11 (no gold stars): a maze finished within its par plays the star's chime a little higher still.
        if ((state.parsMet ?? 0) > (prev.parsMet ?? 0)) sfx("tilt.starTaken", "arc_leaf_collect", 0.8, 1.5);
        if ((state.falls ?? 0) > (prev.falls ?? 0)) effectCue("tilt.pitFall");
        if (state.mazes === prev.mazes && state.level === prev.level) {
          if (state.gate && !prev.gate) sfx("tilt.gate", "arc_latch");
          const hitX = Math.abs(prev.vx) > TILT_KNOCK_SPEED && state.vx === 0;
          const hitY = Math.abs(prev.vy) > TILT_KNOCK_SPEED && state.vy === 0;
          if (hitX || hitY) knock();
          // The Strategy overhaul, stage 2: the rim ticks past each of its 48 notches; a marble arriving on a black hole's
          // lip wobbles there.
          const notch = (a: number) => Math.floor(((a % 65536) + 65536) % 65536 / (65536 / 48));
          if (notch(state.angle) !== notch(prev.angle)) effectCue("tilt.rimTick", 45);
          const m = state.list[Math.min(state.level, state.list.length - 1)];
          if (m && !state.aHome) {
            const o = (m.n * m.cs) / 512, r = m.br / 256;
            const lip = (s: TiltState) => tiltPitLip(m, s.x / 256 - o, s.y / 256 - o, r) >= 0;
            if (lip(state) && !lip(prev)) effectCue("tilt.pitWobble", 400);
          }
        }
      }
      prev = state;
    },
    stop: () => stopSlotLoop("tilt.roll", "arc_marble_roll"),
  };
}

export function ballTrackSounds(course?: BtCourse): GameSounds<BtState> {
  let prev: BtState | null = null;
  const finish = plaqueFinish("balltrack");
  return {
    frame(state, running) {
      beginFrame("balltrack", state);
      finish(btShowsFinish(state, state.rev) && !running && state.tick > 0);
      toyRoll("balltrack.roll", running && state.balls.some((b) => b.cell >= 0));
      if (prev && state.tick > prev.tick) {
        // The Strategy overhaul (15 Nov 2026): a light success haptic for a marble home.
        if (state.home > prev.home) { sfx("balltrack.marbleHome", "arc_marble_clink"); feel("success"); }
        if (state.wrong > prev.wrong) sfx("balltrack.wrong", "arc_wood_knock");
        if (state.actions > prev.actions) sfx("balltrack.switch", "arc_latch", 0.8, 1, true);
        if (state.next > prev.next) effectCue("balltrack.release");
        if (state.lost > prev.lost) effectCue("balltrack.lost");
        // The Strategy overhaul, stage 2: a marble onto a booster, the combo stepping up (a step higher each time), and
        // the cups' pulse in the second before they move.
        if (course?.boost?.length && state.balls.some((b) => course.boost!.includes(b.cell) && !prev!.balls.some((p) => p.id === b.id && p.cell === b.cell))) effectCue("balltrack.booster", 120);
        if ((state.streak ?? 0) > (prev.streak ?? 0) && (state.streak ?? 0) >= 2) effectCue("balltrack.combo", 0, Math.min(2, 1 + 0.06 * ((state.streak ?? 0) - 2)));
        if (course && btMovesOf(course).map((m) => m.tick).some((t) => prev!.tick < t - 60 && state.tick >= t - 60)) effectCue("balltrack.cupPulse");
        // The cups slide to new places (relay, then shuffle) and flash.
        if (course && btMovesOf(course).map((m) => m.tick).some((t) => prev!.tick < t && state.tick >= t)) effectCue("balltrack.shuffle");
        // Each step of the hopper's 5-4-3-2-1 before the relay and the shuffle.
        const count = course ? btEventCountdown(course, state.tick) : null;
        if (course && count !== null && count !== btEventCountdown(course, prev.tick)) effectCue("balltrack.countdown");
      }
      prev = state;
    },
    stop: () => stopSlotLoop("balltrack.roll", "arc_marble_roll"),
  };
}

/* ============================== Real World ============================== */

const HORN_GAP_MS = 700;

export function junctionSounds(): GameSounds<JuncState> {
  let prev: JuncState | null = null;
  let hornAt = -Infinity;
  return {
    frame(state) {
      beginFrame("junction", state);
      if (prev && state.tick > prev.tick) {
        if (state.gaveUp > prev.gaveUp) {
          const now = typeof performance === "undefined" ? 0 : performance.now();
          if (now - hornAt >= HORN_GAP_MS) {
            hornAt = now;
            sfx("junction.horn", "arc_horn", 0.6);
          }
        }
        const known = new Set(prev.cars.map((c) => c.id));
        if (state.cars.some((c) => c.amb && !known.has(c.id))) sfx("junction.siren", "arc_siren", 0.5);
        // junctionRev 2: a new road opens; a bus clears the junction.
        if (state.rev && Math.trunc(state.tick / JUNC_BUILD_EVERY) > Math.trunc(prev.tick / JUNC_BUILD_EVERY) && state.tick <= JUNC_BUILDS * JUNC_BUILD_EVERY) sfx("junction.newRoad", "arc_clank", 0.7);
        if ((state.busCleared ?? 0) > (prev.busCleared ?? 0)) sfx("junction.busCleared", "arc_honk", 0.4);
        if (state.ended === 2 && prev.ended === 0) { sfx("junction.crash", "arc_crash"); feel("impact"); }
        else if (state.ended === 1 && prev.ended === 0) sfx("junction.complete", "stage_complete");
      }
      prev = state;
    },
    stop: () => {},
  };
}

/** The Reactor (19 Dec 2026): an alarm raised, each step run, a slip, an alarm cleared or missed, the backup tripping
 *  and restarting, and the run's end (the buzzer or a meltdown). Its own cues have no files yet (url null: the fallbacks play). */
export function reactorSounds(): GameSounds<RcState> {
  let prev: RcState | null = null;
  return {
    frame(state) {
      beginFrame("reactor", state);
      if (prev && state.tick > prev.tick) {
        if (state.alarm >= 0 && state.alarm !== prev.alarm) sfx("reactor.alarm", "arc_siren", 0.5);
        if (state.alarm >= 0 && state.alarm === prev.alarm && state.done > prev.done) sfx("reactor.step", "arc_retro_pickup", 0.6);
        if (state.flashTick > prev.flashTick) {
          if (state.flash === 1) sfx("reactor.cleared", "arc_fair_bell", 0.6);
          else if (state.flash === 2) sfx("reactor.slip", "arc_clank", 0.6);
          else if (state.flash === 3) { sfx("reactor.missed", "arc_lose_life", 0.7); feel("impact"); }
          else if (state.flash === 4) sfx("reactor.restart", "arc_fair_bell", 0.5);
          else if (state.flash === 5) sfx("reactor.trip", "arc_clank", 0.7);
        }
        // reactorRev 3: power over the top cuts the output (the breaker's own clank).
        if ((state.cuts ?? 0) > (prev.cuts ?? 0)) sfx("reactor.trip", "arc_clank", 0.7);
        if (state.ended === 2 && prev.ended === 0) { sfx("reactor.meltdown", "arc_crash"); feel("impact"); }
        else if (state.ended === 1 && prev.ended === 0) sfx("reactor.held", "stage_complete");
      }
      prev = state;
    },
    stop: () => {},
  };
}

/** High Rise's perfect-drop tock (stage 2, 15 Nov 2026): a semitone higher for each perfect drop in a row after the first, up to seven. */
export function skylinePerfectRate(streak: number): number {
  return 2 ** (Math.max(0, Math.min(7, streak - 1)) / 12);
}

/** How heavy a floor sounds: a light one rings, a stone one thuds low (the landing's pitch and volume). */
const THROW_LAND = [[1.45, 0.5], [1, 0.75], [0.62, 1]] as const;
/** The strain under an overhang: the steel groans as it starts and again, higher, as its time runs out (shares of it). */
const THROW_GROANS = [0.5, 0.75, 0.9] as const;
/** skylineRev 16, the thrown floor: everything reads the sim's own marks (skylineThrow.ts ThrowMarks). */
function throwSounds(state: SkylineState, prev: SkylineState, t: SkylineThrow): void {
  const q = t.marks;
  const was = prev.thr!.marks;
  const now = (k: "drop" | "land" | "flush" | "both" | "level" | "lean" | "snap" | "set" | "lost") => q[k] > was[k];
  if (now("drop")) effectCue("skyline.release");
  if (now("land")) {
    const [rate, volume] = THROW_LAND[q.landK]!;
    sfx("skyline.drop", "arc_clank", volume, rate, true, true);
    // A light tap in the hand as a floor comes down; a stone one thuds and is the longer buzz.
    if (q.landK === THROW_HEAVY) {
      effectCue("skyline.heavy");
      feel("go");
    } else feel("tick");
  }
  if (now("level")) {
    // The pair settles: the one moment that rings.
    effectCue("skyline.balance");
    sfx("skyline.perfect", "correct", 1, skylinePerfectRate(state.streak ?? 1), false, true);
    feel("success");
  } else if ((now("flush") && throwTrue(t)) || now("both")) sfx("skyline.perfect", "correct", 0.8, skylinePerfectRate(state.streak ?? 1), false, true);
  if (now("lean")) ownCue("skyline.sliver", "arc_clank", 0.5);
  else if (t.lean && prev.thr!.lean && t.lean.from === prev.thr!.lean.from) {
    const age = (tick: number) => (tick - t.lean!.from) / t.lean!.hold;
    if (THROW_GROANS.some((g) => age(state.tick) >= g && age(prev.tick) < g)) effectCue("skyline.strain", 0, 0.9 + 0.4 * age(state.tick));
  }
  if (now("snap")) {
    ownCue("skyline.trim", "arc_wood_knock", 0.9);
    effectCue("skyline.snap");
    feel("error");
  }
  if (now("set")) ownCue("skyline.wideBlock", "arc_pickup", 0.6);
  if (now("lost") && !state.missed) {
    ownCue("skyline.lifeLost", "arc_lose_life");
    feel("impact");
  }
  if (state.missed && !prev.missed) {
    sfx("skyline.miss", "arc_crash");
    feel("impact");
  }
  // The wind: the sock turns as it is on its way, then it blows.
  const gust = (s: SkylineState, ahead: number) => throwGust(s.thr!, s.placed, s.tick + ahead) !== 0;
  if (gust(state, 0) && !gust(prev, 0)) effectCue("skyline.gust");
  else if (gust(state, THROW_WARN) && !gust(prev, THROW_WARN)) effectCue("skyline.gustWarn");
}

export function skylineSounds(): GameSounds<SkylineState> {
  let prev: SkylineState | null = null;
  const finish = plaqueFinish("skyline");
  return {
    frame(state) {
      beginFrame("skyline", state);
      finish(skylineEnded(state));
      if (prev?.thr && state.thr && state.tick > prev.tick) {
        throwSounds(state, prev, state.thr);
        if (skylineEnded(state) && !skylineEnded(prev)) later(state.missed ? TALLY_AFTER_CRASH_MS : 0, () => effectCue("skyline.endCount"));
      } else if (prev && state.tick > prev.tick) {
        if (state.blocks.length > prev.blocks.length) {
          sfx("skyline.drop", "arc_clank", 0.8, 1, true);
          // Stage 2: the tock rises with the perfect streak (streak is absent on unstamped rounds: the base pitch).
          if (state.perfectTick === state.tick) sfx("skyline.perfect", "correct", 1, skylinePerfectRate(state.streak ?? 1), false, true);
          else {
            // The Action overhaul (15 Nov 2026): a trim crumbles; a sliver (under a quarter of the block on the tower) creaks.
            const top = state.blocks[state.blocks.length - 1]!;
            if (top.w * 4 < prev.w) ownCue("skyline.sliver", "arc_clank", 0.6);
            else if (top.w < prev.w) ownCue("skyline.trim", "arc_wood_knock", 0.5);
          }
          // skylineRev 2: a streak bonus drop (3rd perfect in a row or later).
          if ((state.streakPoints ?? 0) > (prev.streakPoints ?? 0)) sfx("skyline.streakDrop", "arc_retro_coin", 0.7);
          // skylineRev 7+ (the expansion, existing sounds only): a new streak multiplier tier dings, a gold block
          // landed perfectly chimes. A height milestone is the whoosh alone (skyline.floorsStreak, momentCues.ts):
          // Joe's phone notes (27 Oct 2026) moved the crane bell to the perfect drop and dropped the stacked zap.
          if (state.expandRev) {
            if (skylineShownMult(state) > skylineShownMult(prev, prev.streak ?? 0)) sfx("shared.celebrate.countDing", "tick", 0.8);
            // skylineRev 9 (no multiplier): the ding marks the streak filling its part, 10 in a row.
            if (state.expandRev === SKYLINE_REV_STD && (state.streak ?? 0) === SKYLINE_V9_STREAK_MAX && (prev.streak ?? 0) < SKYLINE_V9_STREAK_MAX) sfx("shared.celebrate.countDing", "tick", 0.8);
            if ((state.golds ?? 0) > (prev.golds ?? 0)) overCue("skyline.goldChime", () => sfx("shared.celebrate.chime", "correct", 0.9));
          }
        }
        // The run's end (as the renderer's end card reads it): the floors count up while the camera pulls back,
        // after the miss's crash when the run ended on a miss.
        const over = skylineEnded;
        if (over(state) && !over(prev)) later(state.missed ? TALLY_AFTER_CRASH_MS : 0, () => effectCue("skyline.endCount"));
        if (state.missed && !prev.missed) { sfx("skyline.miss", "arc_crash"); feel("impact"); }
        // skylineRev 11 (lives): a miss that costs a life and the run carries on; the wide-block rescue arriving.
        else if ((state.livesLost ?? 0) > (prev.livesLost ?? 0)) ownCue("skyline.lifeLost", "arc_lose_life");
        else if ((state.rescues ?? 0) > (prev.rescues ?? 0)) ownCue("skyline.wideBlock", "arc_pickup", 0.8);
        else if (skylineGustAt(state, state.tick) !== 0 && skylineGustAt(prev, prev.tick) === 0) effectCue("skyline.gust");
        // The flag streams a second before a gust blows.
        else if (skylineFlagAt(state, state.tick) !== 0 && skylineFlagAt(prev, prev.tick) === 0) effectCue("skyline.gustWarn");
      }
      prev = state;
    },
    stop: () => {},
  };
}

/** Rainbow world; shared run-end feedback supplies the complete cue. */

/** Speed along a line (1/256 px a tick) above which the coin is heard rolling. */
const INK_ROLL_SPEED = 40;

export function inkBridgeSounds(): GameSounds<InkState> {
  let prev: InkState | null = null;
  let armed = -1;
  const finish = plaqueFinish("inkbridge");
  return {
    frame(state, running) {
      beginFrame("inkbridge", state);
      finish(inkShowsFinish(state));
      loopCue("inkbridge.coinRoll", running && !!state.dropping && state.ball.on >= 0 && Math.abs(state.ball.sp) > INK_ROLL_SPEED, 0.25);
      if (prev && state.tick > prev.tick) {
        // Keep one draw sound after the first segment of each stroke.
        if (state.strokeStarts.length > prev.strokeStarts.length) armed = state.strokeStarts[state.strokeStarts.length - 1] ?? -1;
        if (armed >= 0 && state.segs.length > armed) {
          sfx("inkbridge.draw", "arc_rainbow", 0.6);
          armed = -1;
        }
        if (state.flashTick === state.tick || state.flashTick > prev.flashTick) {
          if (state.flashKind === 1) {
            sfx("inkbridge.pot", "arc_rainbow_pot");
            // The Strategy overhaul (15 Nov 2026): a light success haptic for a coin in the pot.
            feel("success");
          } else if (inkFailedOnBlock(state)) {
            // A coin into a bird (the birds' revisions): the flock scatters, in place of the bump's stand-in.
            const birds = state.list[Math.min(state.level, state.list.length - 1)]?.blocks.some((b) => b.h) ?? false;
            if (birds) overCue("inkbridge.birdScatter", () => sfx("inkbridge.bump", "arc_rainbow_bump"));
            else sfx("inkbridge.bump", "arc_rainbow_bump");
          } else if (state.flashKind === 2) effectCue("inkbridge.fail");
        }
        // inkRev 13: a level potted within its ink par (PAR ✓), a beat after the pot's jingle.
        if ((state.parLevels ?? 0) > (prev.parLevels ?? 0)) later(BONUS_AFTER_MS, () => effectCue("inkbridge.parFlourish"));
        if (state.dropping && !prev.dropping) { effectCue("inkbridge.release"); effectCue("inkbridge.coinWobble"); }
        // The Strategy overhaul, stage 2: a miss whistles as the coin falls past the pot's rim; a bird the coin passes
        // close to flaps away (as the renderer draws them).
        const lvl = state.list[Math.min(state.level, state.list.length - 1)];
        if (lvl && state.dropping && prev.dropping) {
          const rim = lvl.bucketY + INK_BUCKET_H + 8;
          if (state.ball.y / 256 > rim && prev.ball.y / 256 <= rim) effectCue("inkbridge.missWhistle", 600);
          const near = (s: InkState) => lvl.blocks.some((b) => b.h && s.ball.x / 256 > b.x0 + inkBirdDx(lvl, b, s.tick) - 26 && s.ball.x / 256 < b.x1 + inkBirdDx(lvl, b, s.tick) + 26 && Math.abs(s.ball.y / 256 - (b.y + inkBlockH(b) / 2)) < inkBlockH(b) / 2 + 26);
          if (near(state) && !near(prev)) effectCue("inkbridge.birdFlap", 300);
        }
        // The coin lands on a rainbow; the live levels (9–10) begin.
        if (state.dropping && prev.dropping && prev.ball.on < 0 && state.ball.on >= 0) effectCue("inkbridge.coinLand", 150);
        // inkRev 10: the coin springs off a bounce cloud, and picks up a silver coin or the shamrock.
        if (state.cloudTick !== undefined && state.cloudTick !== prev.cloudTick && state.cloudTick === state.tick) effectCue("inkbridge.cloudBounce", 120);
        if ((state.silverGot ?? 0) !== (prev.silverGot ?? 0) && (state.silverGot ?? 0) !== 0) effectCue("inkbridge.silverCoin", 60);
        if (state.shamrockGot && !prev.shamrockGot) effectCue("inkbridge.shamrock");
        if (inkLiveNow(state) && !inkLiveNow(prev)) effectCue("inkbridge.liveLevel");
        // The ink meter and pen tip pulse red at the pre-release cap (as the renderer draws it).
        const cap = (INK_LIVE_PRE_CAP - 2) * 256;
        if (!state.dropping && state.preInkUsed >= cap && prev.preInkUsed < cap) effectCue("inkbridge.inkOut");
      }
      prev = state;
    },
    stop: () => stopCueLoop("inkbridge.coinRoll"),
  };
}

/** What the strain loop's file hums at (Hz), and the pitch the pluck's string was made at. */
const STRAIN_HZ = 200, PLUCK_HZ = 223;
/** A bridge's own note: lower the longer it is. */
const bridgeNote = (chord: number): number => Math.max(0.6, Math.min(1.45, (340 - 0.9 * chord) / PLUCK_HZ));

/** A loop that follows the thumb: louder and higher the further the pull, with no slow fade in. */
function strainCue(cue: "inkbridge.strain", level: number, rate: number): void {
  ensureCueLoop(cue, level);
  setLoopLevel(cue, level, 40);
  setCueLoopRate(cue, rate);
}

/** Rainbow Bridge inkRev 22 (the pluck): the strain under the thumb, the snap as it lets go, and the string that throws the coin. */
export function inkPluckSounds(): GameSounds<InkState> {
  let prev: InkState | null = null;
  const quietAll = (): void => {
    stopCueLoop("inkbridge.coinRoll");
    stopCueLoop("inkbridge.strain", 60);
  };
  return {
    frame(state, running) {
      beginFrame("inkbridge", state);
      const p = state.pluck, was = prev?.pluck;
      if (!p) return;
      loopCue("inkbridge.coinRoll", running && !!state.dropping && p.coin.on >= 0 && !p.bag && Math.abs(state.ball.sp) > INK_ROLL_SPEED, 0.25);
      const pull = running && p.hold ? p.hold.pull / 1024 : 0;
      if (pull > 0.04) {
        strainCue("inkbridge.strain", 0.1 + 0.3 * pull, (120 + 190 * pull) / STRAIN_HZ);
      } else stopCueLoop("inkbridge.strain", 40);
      if (prev && was && state.tick > prev.tick) {
        // A line begun, set down, or out of ink.
        if (p.raw.length && !was.raw.length) sfx("inkbridge.draw", "arc_rainbow", 0.5);
        if (p.dryAt !== was.dryAt && p.dryAt - was.dryAt > 20) effectCue("inkbridge.inkOut", 400);
        if (state.dropping && !prev.dropping) {
          effectCue("inkbridge.release");
          effectCue("inkbridge.coinWobble");
        }
        // Let go: the cord snaps free at once, whenever the coin lands.
        if (was.hold && !p.hold && was.hold.pull > 50 && state.dropping) effectCue("inkbridge.snap");
        const m = p.made[p.made.length - 1];
        if (m && p.made.length > was.made.length && m.share >= 62) {
          const rate = bridgeNote((p.bridges[m.i]?.chord ?? 0) / 4096) * (1 + 0.08 * (m.pull / 1024)), clean = m.share >= 1020;
          if (clean) {
            effectCue("inkbridge.pluck", 0, rate);
            feel("tick");
          } else effectCue("inkbridge.pluckDull", 0, rate);
        } else if (p.landAt !== was.landAt && p.landAt > 0) effectCue("inkbridge.coinLand", 120, Math.max(0.75, 1.15 - p.into / 4096 / 30));
        if (state.flashTick > prev.flashTick) {
          if (state.flashKind === 1) {
            sfx("inkbridge.pot", "arc_rainbow_pot");
            feel("success");
            if ((state.parLevels ?? 0) > (prev.parLevels ?? 0)) later(BONUS_AFTER_MS, () => effectCue("inkbridge.parFlourish"));
          } else if (p.missed?.how === "bird") effectCue("inkbridge.birdScatter");
          else effectCue("inkbridge.fail");
        }
        const lvl = state.list[Math.min(state.level, state.list.length - 1)];
        // Past the rim with nothing ahead to land on.
        if (lvl && state.dropping && p.lost === 1) effectCue("inkbridge.missWhistle", 600);
      }
      prev = state;
    },
    stop: quietAll,
  };
}

/* ============================== High Seas ============================== */

const WAVES_VOLUME = 0.18;

export function bubbleSounds(): GameSounds<BubState> {
  let prev: BubState | null = null;
  let lastPop = -1e9;
  const finish = plaqueFinish("bubble");
  return {
    frame(state, running) {
      beginFrame("bubble", state);
      finish(bubbleShowsFinish(state));
      if (running) ensureSlotLoop("bubble.waves", "arc_sea_waves", WAVES_VOLUME);
      else stopSlotLoop("bubble.waves", "arc_sea_waves");
      if (prev && state.tick > prev.tick) {
        // A shot fired (the next bubble loads); bubbleRev 12's fast shot (the drag's boost) whooshes in its place.
        if (state.queueAt > prev.queueAt) {
          if ((state.boost ?? 0) > 0) overCue("bubble.fastShot", () => sfx("bubble.load", "arc_sea_bubble", 0.7));
          else sfx("bubble.load", "arc_sea_bubble", 0.7);
        }
        // The shot in flight glancing off a side wall (the same shot, its sideways speed reversed).
        if (prev.flightColour !== 0 && state.flightColour !== 0 && state.queueAt === prev.queueAt && prev.vx !== 0 && state.vx !== 0 && prev.vx > 0 !== state.vx > 0) effectCue("bubble.wallBlip", 60);
        // Bubbles cut loose fall to the seabed; a treasure chest among them pops open in place of the splash.
        if (state.dropped > prev.dropped) {
          if ((state.chests ?? 0) > (prev.chests ?? 0)) effectCue("bubble.chestOpen");
          else effectCue("bubble.fallSplash", 120);
        }
        if (state.popped > prev.popped) {
          const now = typeof performance === "undefined" ? 0 : performance.now();
          if (now - lastPop >= 40) {
            lastPop = now;
            sfx("bubble.pop", "arc_sea_pop", 0.7, 1, true);
          }
        }
        // bubbleRev 17: an earned shot put in the gun, fired, and one earned; a cluster swinging by its last root.
        if ((state.arm ?? 0) > 0 && state.arm !== prev.arm) sfx("bubble.load", "arc_sea_bubble", 0.7);
        if ((state.specials ?? 0) > (prev.specials ?? 0)) overCue("bubble.fastShot", () => sfx("bubble.load", "arc_sea_bubble", 0.7));
        if ((state.earned ?? 0) > (prev.earned ?? 0)) sfx("bubble.earned", "arc_pickup", 0.7, 1, true);
        if ((state.swung ?? 0) > (prev.swung ?? 0)) sfx("bubble.swing", "arc_grapple", 0.6, 1, true);
        // bubbleRev 2 specials layer their own sound over the pop.
        if ((state.bombs ?? 0) > (prev.bombs ?? 0)) sfx("bubble.bomb", "arc_big_explode", 0.6, 1, true);
        if ((state.lines ?? 0) > (prev.lines ?? 0)) sfx("bubble.line", "arc_laser_beam", 0.55, 1.2, true);
        if ((state.jokers ?? 0) > (prev.jokers ?? 0)) sfx("bubble.jokerLand", "arc_rainbow", 0.6, 1, true);
        if (state.descents > prev.descents) { effectCue("bubble.descend"); effectCue("bubble.reefRumble"); }
        // 8 or more cleared by one shot sends a rush of bubbles up; the reef reaching the gun ends the run.
        if (state.popped + state.dropped - (prev.popped + prev.dropped) >= 8) effectCue("bubble.rush");
        if (state.dead && !prev.dead) effectCue("bubble.reefLost");
        // The Strategy overhaul, stage 2: the warning as the reef's lowest row comes within two rows of the line.
        if (bubbleNearLine(state) && !bubbleNearLine(prev)) effectCue("bubble.warning", 1500);
        // The Strategy overhaul (15 Nov 2026): a light success haptic when the reef is cleared.
        if (state.cleared && !prev.cleared) feel("success");
        // A shot that sticks without popping, dropping or setting off a special.
        const special = (s: BubState) => (s.bombs ?? 0) + (s.lines ?? 0) + (s.jokers ?? 0);
        if (state.shots > prev.shots && state.popped === prev.popped && state.dropped === prev.dropped && special(state) === special(prev)) overCue("bubble.thup", () => effectCue("bubble.stick"));
      }
      prev = state;
    },
    stop: () => stopSlotLoop("bubble.waves", "arc_sea_waves"),
  };
}

/** Orchard Snip; shared feedback owns the all-ten complete cue. */
export function snipSounds(): GameSounds<SnipState> {
  let prev: SnipState | null = null;
  return {
    frame(state) {
      beginFrame("snip", state);
      if (prev && state.tick > prev.tick) {
        if (state.cuts > prev.cuts) sfx("snip.cut", "arc_rope_cut", 0.8, 1, true);
        // snipRev 3: a springy branch bounce.
        if ((state.springHits ?? 0) > (prev.springHits ?? 0)) sfx("snip.springBounce", "arc_bounce", 0.7);
        // snipRev 5: a picker's crook snags the apple (a low, slow bounce: the vine taking it).
        if (state.hookTick !== undefined && state.hookTick !== prev.hookTick) sfx("snip.hook", "arc_bounce", 0.6, 0.7, true);
        const got = (s: SnipState) => s.starGot.reduce((n, g) => n + g, 0);
        const levelChanged = state.endTick !== prev.endTick;
        if (!levelChanged && state.level === prev.level && got(state) > got(prev)) sfx("snip.star", "arc_leaf_collect");
        if (state.course) {
          // snipRev 11: each fruit fed as it lands (the golden one with the spark chime), a ring's catch, a level
          // fed under its par time at par cuts (the leaf's chime, higher and softer), a level missed.
          if (state.eaten > prev.eaten) sfx("snip.basket", "arc_orchard_basket");
          if ((state.golden ?? 0) > (prev.golden ?? 0)) sfx("shared.celebrate.chime", "arc_leaf_collect", 0.7);
          if (state.ringTick !== undefined && state.ringTick !== prev.ringTick) sfx("snip.hook", "arc_bounce", 0.6, 1.2, true);
          if ((state.quickLevels ?? 0) > (prev.quickLevels ?? 0)) sfx("snip.star", "arc_leaf_collect", 0.6, 1.35);
          if (levelChanged && state.lastOutcome !== SNIP_EATEN) sfx("snip.miss", "arc_orchard_miss");
        } else if (levelChanged) {
          if (state.stars > prev.stars && got(prev) === 0) sfx("snip.star", "arc_leaf_collect");
          if (state.lastOutcome === SNIP_EATEN) sfx("snip.basket", "arc_orchard_basket");
          else sfx("snip.miss", "arc_orchard_miss");
        }
      }
      prev = state;
    },
    stop: () => {},
  };
}

/** Kitchen Slice: common arcade cues, no nautical ambience or launch sounds. */
export function sliceSounds(): GameSounds<SliceState> {
  let prev: SliceState | null = null;
  let lastCut = -1e9;
  return {
    frame(state) {
      beginFrame("slice", state);
      const now = typeof performance === "undefined" ? 0 : performance.now();
      if (prev && state.tick > prev.tick) {
        if (state.slices > prev.slices && now - lastCut >= 60) {
          lastCut = now;
          sfx("slice.cut", "arc_knife_slice", 0.8, 1, true);
        }
        if (state.bombsHit > prev.bombsHit) { sfx("slice.bomb", "arc_crash"); sfx("slice.bombBell", "arc_chilli_bell"); }
        if (state.frenzyFrom.length > prev.frenzyFrom.length) sfx("slice.frenzyStart", "arc_ketchup");
        if (state.slowFrom.length > prev.slowFrom.length) sfx("slice.slow", "arc_mustard");
        // Slice owns its combo cue; slice.tsx passes { combo: false } to arcadeFeedback.
        const combo = state.comboLive ? 1 + state.streak : 0;
        const prevCombo = prev.comboLive ? 1 + prev.streak : 0;
        if (combo > prevCombo && combo > 1) sfx("slice.comboUp", "arc_slice_combo", 0.8);
        // The combo meter runs out (a chilli ending it has its own sound).
        if (prev.comboLive && !state.comboLive && state.bombsHit === prev.bombsHit) effectCue("slice.comboEnd");
        // Food thrown up, or a chilli launched with its fizzing fuse.
        const thrown = state.objects.filter((o) => o.launchTick > prev!.tick && o.launchTick <= state.tick);
        // sliceRev 12's food board: Joe's chilli sizzle (6 Nov 2026) in place of the fuse; every earlier board keeps the fuse.
        if (thrown.some((o) => o.bomb)) {
          if (state.v12 && cueHasFile("slice.chilli")) effectCue("slice.chilli", 150);
          else effectCue("slice.fuse", 150);
        }
        // A special bottle thrown up: its own toss sound stands in for the plain whoosh once it has a file.
        const special = thrown.some((o) => o.special !== SLICE_SPECIAL_NONE);
        if (special) effectCue("slice.specialIn");
        if (thrown.some((o) => !o.bomb) && !(special && cueHasFile("slice.specialIn"))) effectCue("slice.toss");
      }
      prev = state;
    },
    stop: () => {},
  };
}

/** Colour Clash: lane moves and landings read from observed sim state only. */
export function colourClashSounds(): GameSounds<ClashState> {
  let prev: ClashState | null = null;
  return {
    frame(state) {
      beginFrame("stroop", state);
      if (prev && state.tick > prev.tick) {
        if (state.lane !== prev.lane) sfx("stroop.lane", "pz_clash_lane", 0.8, 1, true);
        if (state.correct > prev.correct) sfx("stroop.right", "pz_clash_right");
        if (state.wrong > prev.wrong) sfx("stroop.wrong", "pz_clash_wrong");
        if (state.dropping && !prev.dropping) effectCue("stroop.drop", 80);
        // Every 15 s the rule banner flashes and the gates reshuffle; at 30 s a lane is added too.
        if (!state.ended && !state.finishTick && Math.trunc(state.tick / 900) > Math.trunc(prev.tick / 900)) {
          if (prev.tick < CLASH_LANE_EXPAND_TICK && state.tick >= CLASH_LANE_EXPAND_TICK) effectCue("stroop.lanesGrow");
          else effectCue("stroop.ruleFlash");
        }
      }
      prev = state;
    },
    stop: () => {},
  };
}

/* ================================ Sports (30 Oct 2026) ================================ */
/*
 * Sound batch 6 (31 Oct 2026, docs/sound-cues/batch6-sports-cards.md): the Sports and Cards & Board games' own
 * recordings. A moment that played a shared sound keeps it as the fallback (sfx), so with its own file the generic
 * one is muted; a moment that was silent (effectCue / loopCue) stays silent until its file loads.
 */

/**
 * A moment that played one of the celebrations' recordings (a slot itself, so it can't be an sfx fallback): its own
 * file once loaded, else that recording exactly as before (playCueSlot, as expansionSounds played it).
 */
function ownCue(cue: string, shared: string, volume = 1): void {
  if (cueHasFile(cue)) effectCue(cue);
  else if (!quiet.has(cue)) playCueSlot(shared, volume);
}

/** A crowd bed under the music while the run is live (Home Run Derby, Free Kick). */
const CROWD_VOLUME = 0.26;
/** Rolling and sliding loops (Minigolf's ball, Curling's stone and brooms). */
const SURFACE_VOLUME = 0.32;

/** Minigolf: the putt, rails and logs, boulders and planters (a bush rustles in a planter), the roll, a splash, the cup and a birdie. */
export function minigolfSounds(): GameSounds<MinigolfState> {
  let prev: MinigolfState | null = null;
  const finish = plaqueFinish("minigolf");
  return {
    frame(state, running) {
      beginFrame("minigolf", state);
      finish(minigolfShowsFinish(state));
      loopCue("minigolf.roll", running && state.phase === MG_ROLL && Math.abs(state.vx) + Math.abs(state.vy) > MG_STOP_V * 4, SURFACE_VOLUME);
      if (prev && state.tick > prev.tick) {
        // golfRev 7: the sound of the strike comes with the club meeting the ball, not with letting go.
        if ((prev.phase === MG_AIM || prev.phase === MG_SWING) && state.phase === MG_ROLL) {
          // golfRev 3: a chip's crisp lofted click, a putt's short tock; both a light tap in the hand.
          if (state.rev >= 3 && state.shot === 2) sfx("minigolf.chip", "arc_wood_knock", 0.9);
          else sfx("minigolf.putt", "arc_wood_knock", 0.8);
          if (state.rev >= 3) feel("tick");
        }
        if (state.rev >= 3) {
          if (state.landTick > prev.landTick && state.landTick === state.tick) sfx("minigolf.land", "arc_bounce", 0.4);
          if (state.lips > prev.lips) sfx("minigolf.rattle", "arc_marble_clink", 0.6);
          if (state.loops > prev.loops) sfx("minigolf.loop", "arc_marble_roll", 0.7);
          if (state.loopBacks > prev.loopBacks) sfx("minigolf.loopBack", "arc_bounce", 0.5);
          if (state.sandStops > prev.sandStops) sfx("minigolf.sand", "arc_bounce", 0.3);
          if (state.waters > prev.waters) {
            sfx("minigolf.plip", "arc_sea_pop", 0.8);
            feel("impact");
          }
        }
        if (state.bounces > prev.bounces) {
          const struck = minigolfStruck(state);
          if (struck === "rail") sfx("minigolf.bounce", "arc_bounce", 0.6);
          else sfx("minigolf.stone", "arc_bounce", 0.6);
          if (struck === "planter") effectCue("minigolf.bush", 120);
        }
        if (state.waters > prev.waters) sfx("minigolf.water", "arc_sea_pop", 0.9);
        if (state.holedTick > prev.holedTick) {
          const h = state.hole;
          const under = (state.taken[h] ?? 9) < (state.pars[h] ?? 0);
          sfx("minigolf.holed", "arc_marble_clink");
          if (under) sfx("minigolf.birdie", "arc_fair_bell", 0.8);
          if (state.rev >= 3) feel("success");
          // A beat after the cup: the flag lifted out (on golfRev 3's birdie or better too, where the renderer bursts
          // its confetti as the flag lifts; the party popper was removed on 4 Dec 2026, Joe, the arcade finishes audit).
          later(MINIGOLF_FLAG_AFTER_MS, () => effectCue("minigolf.flag"));
        }
      }
      prev = state;
    },
    stop: () => loopCue("minigolf.roll", false),
  };
}

/** The flag lifts (and a birdie's confetti bursts) this long after the cup's sound. */
const MINIGOLF_FLAG_AFTER_MS = 220;

/**
 * Crazy Golf's aim meter (golfRev 3, the stage calls it at each twelfth of the pull): Joe's tick pitched by the pull's
 * power, the same steps as the synthesised tone it replaces (240–860 Hz, the recording's own pitch at the middle);
 * false until the file is loaded, so the stage keeps its tone.
 */
export function minigolfAimTick(power: number): boolean {
  if (!cueHasFile("minigolf.aim")) return false;
  effectCue("minigolf.aim", 0, (240 + power * 620) / 550);
  return true;
}

/** What the ball struck on a bounce tick: the nearest boulder or planter it touches, else a rail or log (display only). */
function minigolfStruck(s: MinigolfState): "rail" | "rock" | "planter" {
  const h = s.course[s.hole];
  if (!h) return "rail";
  const reach = (MG_BALL_R + 3) * 256;
  const touching = (c: { x: number; y: number; r: number }) => Math.hypot(s.x - c.x, s.y - c.y) <= c.r + reach;
  if (h.planters.some(touching)) return "planter";
  if (h.rocks.some(touching)) return "rock";
  return "rail";
}

/** Cue Ball live (src/lib/live/games/cueball/action.ts says when): Practice's own cues, the rival's shot a little quieter. */
export function cueBallLiveSounds() {
  quiet = new Set();
  const at = (mine: boolean) => (mine ? 1 : 0.65);
  return {
    strike(hard: boolean, mine: boolean) {
      if (mine && cueHasFile("pool.cueCrack")) effectCue("pool.cueCrack");
      else effectCue(hard ? "pool.cueHard" : "pool.cueSoft");
      if (mine) cardFeel();
    },
    click: (force: number, mine: boolean) => sfx("pool.click", "tick", (0.2 + 0.5 * force) * at(mine), 1, true),
    cushion: (_mine: boolean) => effectCue("pool.cushion", 60),
    pot(mine: boolean) {
      ownCue("pool.pocket", "shared.celebrate.countDing", 0.9);
      if (mine) cardFeel();
    },
    foul(mine: boolean) {
      ownCue("pool.foul", "shared.celebrate.zap", 0.7);
      if (mine) cardFeel();
    },
    turn: () => effectCue("pool.chalk"),
    hurry: () => sfx("pool.click", "tick", 0.8, 1.5, true),
    onBlack: () => effectCue("pool.blackUnlock"),
    end(won: boolean | null) {
      if (!won) return;
      ownCue("pool.blackWin", "shared.celebrate.chime");
      cardFeel();
    },
  };
}

/** Speed Pool: the cue (soft or hard), ball on ball, cushions, pockets, fouls, the chalk at the start and the black. */
export function poolSounds(): GameSounds<PoolState> {
  let prev: PoolState | null = null;
  const finish = plaqueFinish("pool");
  return {
    frame(state) {
      beginFrame("pool", state);
      finish(poolShowsFinish(state));
      if (prev && state.tick > prev.tick) {
        if (prev.tick === 0) effectCue("pool.chalk");
        if (prev.phase === POOL_AIM && state.phase === POOL_ROLL) {
          const cue = state.balls[POOL_CUE];
          const speed = cue ? Math.hypot(cue.vx, cue.vy) : 0;
          // The Sports overhaul (stage 2): the cue's crack, once Joe's file is in; until then the soft or hard strike.
          if (cueHasFile("pool.cueCrack")) effectCue("pool.cueCrack");
          else effectCue(speed >= POOL_HARD_V ? "pool.cueHard" : "pool.cueSoft");
        }
        if (state.hits > prev.hits) sfx("pool.click", "tick", 0.5, 1, true);
        if (state.cushionTick !== prev.cushionTick) effectCue("pool.cushion", 60);
        // A ball off a pocket's jaw (the art's shiver): the rattle, a library knock until its file.
        if (state.cushionTick > prev.cushionTick && poolJawContact(state) !== null) sfx("pool.jawRattle", "arc_bounce", 0.55, 1, true);
        // The seven down: the black unlocks; a run of pots grows; a potted ball lands in the rack (silent until their files).
        if (poolBlackOpen(state) && !poolBlackOpen(prev)) effectCue("pool.blackUnlock");
        if (state.streak >= 2 && state.streak > prev.streak) effectCue("pool.streakUp");
        if (state.rev >= 2) {
          for (const b of state.balls) {
            if (b.downAt === undefined || b.id < 1 || b.id > POOL_SPOTS) continue;
            const lands = b.downAt + POOL_FX_DROP_TICKS + POOL_FX_FLIGHT_TICKS;
            if (prev.tick < lands && state.tick >= lands) effectCue("pool.rackRoll", 80);
          }
        }
        // poolRev 2 rolls a potted ball into the mouth before it drops away (the art, from its drop tick): the pocket
        // sounds as it reaches the mouth. poolRev 1 sounds on the drop itself.
        if (state.rev >= 2) {
          state.balls.forEach((b, i) => {
            if (b.downAt === undefined) return;
            const at = b.downAt + POOL_DROP_MOUTH_TICKS;
            if (prev!.tick < at && state.tick >= at) {
              ownCue("pool.pocket", "shared.celebrate.countDing", 0.9);
              // A pot (the cue ball's scratch is a foul, felt below).
              if (i !== POOL_CUE) feel("success");
            }
          });
        } else if (state.pots > prev.pots || state.scratches > prev.scratches) {
          ownCue("pool.pocket", "shared.celebrate.countDing", 0.9);
          if (state.pots > prev.pots) feel("success");
        }
        if (state.fouls > prev.fouls) { ownCue("pool.foul", "shared.celebrate.zap", 0.7); feel("error"); }
        // The Sports overhaul's haptics: the black down legally (the clear) and the black down too soon.
        if (state.black === 1 && prev.black !== 1) { ownCue("pool.blackWin", "shared.celebrate.chime"); feel("celebrate"); }
        if (state.black === 2 && prev.black !== 2) feel("error");
      }
      prev = state;
    },
    stop() {
      prev = null;
    },
  };
}
/** A shot at least this fast (units a tick) is a power shot: the upper 45 % of the cue's range. */
const POOL_HARD_V = POOL_MIN_V + Math.floor(((POOL_MAX_V - POOL_MIN_V) * 55) / 100);

/** The sweep loop holds this long after a broom stroke (ticks): strokes come every few frames while brushing. */
const SWEEP_HOLD_TICKS = 20;

/** Curling: the release, the stone's slide and the brooms, stone on stone, the boards, applause for a good stone and the shot stone. */
export function curlingSounds(): GameSounds<CurlingState> {
  let prev: CurlingState | null = null;
  let lastStroke = -1;
  // The sheet as the stone left the hand: a red is knocked out, and shot taken, while it travels, so the stone's
  // verdict at rest (applause, the shot, the "aw") is judged against the sheet before the throw, not the frame before.
  let atRelease: { takeouts: number; shot: number } | null = null;
  return {
    frame(state, running) {
      beginFrame("curling", state);
      if (prev && state.tick < prev.tick) atRelease = null;
      const travelling = running && state.active >= 0;
      // curlRev 7: from the push-off, as the hero slides out with the stone, through the release.
      loopCue("curling.slide", travelling || (running && state.phase === CURL_SLIDE), SURFACE_VOLUME);
      // The brooms sound while strokes keep coming (curlRev 1's sweeps and curlRev 2's brushing either side alike):
      // on with a stroke, off a third of a second after the last one.
      if (state.sweeps > (prev?.sweeps ?? state.sweeps)) lastStroke = state.tick;
      else if (prev && state.tick < prev.tick) lastStroke = -1;
      loopCue("curling.sweep", travelling && lastStroke >= 0 && state.tick - lastStroke < SWEEP_HOLD_TICKS, SURFACE_VOLUME);
      if (prev && state.tick > prev.tick) {
        // Haptics (the Sports overhaul, 15 Nov 2026): the release, stone on stone, and a stone coming to rest counting
        // or after a takeout (the end has the shared arcade buzzer's).
        if (state.thrown > prev.thrown) {
          atRelease = { takeouts: curlTakeouts(prev), shot: curlShotTeam(prev) };
          effectCue("curling.release");
          feel("tick");
        }
        if (state.hits > prev.hits) {
          // The clack (the Sports overhaul's effects): its own recording once it has one, today's hit until then.
          // Joe (19 Nov 2026): a collision plays curling.hit, as before #453 (curling.clack.mp3 is kept, unused).
          effectCue("curling.hit", 80);
          feel("impact");
        }
        // A red knocked out of the house: the crowd's "ooh" as it goes (silent until its recording; the applause still
        // plays when the stone comes to rest).
        // curlRev 5: a red the red team throws leaves the waiting list off the house; only one leaving the house is an "ooh".
        if (state.rev >= 5 ? curlRedsLeftHouse(prev, state) > 0 : curlTakeouts(state) > curlTakeouts(prev)) effectCue("curling.ooh");
        for (let i = 0; i < prev.live.length; i++) {
          // Out over a side or back board while moving (a hog-line stone at the settle is not a board).
          if (prev.live[i] === 1 && state.live[i] === 0 && state.restTick === prev.restTick) {
            effectCue("curling.board", 120);
            break;
          }
        }
        if (state.restTick !== prev.restTick && state.pts.length > prev.pts.length) {
          const takeout = curlTakeouts(state) > curlTakeouts(prev);
          if (takeout || (state.pts[state.pts.length - 1] ?? 0) > 0) feel("success");
          const before = atRelease ?? { takeouts: curlTakeouts(prev), shot: curlShotTeam(prev) };
          const tookOut = curlTakeouts(state) > before.takeouts;
          if (curlShotTeam(state) === TEAM_MINE && before.shot !== TEAM_MINE) effectCue("curling.shot");
          else if (state.four[state.four.length - 1] === 1 || tookOut) effectCue("curling.applause");
          // A near miss (curlingFx.ts: scored nothing, but would have NEAR_MISS_CM nearer the button): a soft "aw".
          else if ((state.pts[state.pts.length - 1] ?? 0) === 0 && curlShortBy(state, state.theirs + state.pts.length - 1) <= NEAR_MISS_CM) effectCue("curling.aw");
        }
      }
      prev = state;
    },
    stop() {
      loopCue("curling.slide", false);
      loopCue("curling.sweep", false);
      prev = null;
      lastStroke = -1;
      atRelease = null;
    },
  };
}

/* ============================ The Sports group (30 Oct 2026) ============================ */

/** Home Run Derby: the crowd, each pitch, the swing, the crack of the bat, home runs (the organ and a roar), signs, fouls, whiffs and the mitt. */
/** Iron Wall (bastionRev 3): is a drone in the sky (not yet downed)? */
function bastionDroneUp(s: BastionTankState): boolean {
  if (s.rev < BASTION_REV_IRON) return false;
  return bastionDronesOf(s).some((d, n) => !(s.droneMask & (1 << n)) && bastionDronePos(d, s.tick) !== null);
}

/** Iron Wall's base is hit: its crash and the game's one haptic. */
function baseHit(gain: number): void {
  sfx("bastion.baseHit", "arc_crash", gain);
  feel("impact");
}

/**
 * Iron Wall's River Valley (bastionRev 8, 22 Dec 2026), on the game's own slots: the cannon, each landing (hull, a part
 * broken, a tank destroyed, a miss), the reload, a dry click, each wave, an enemy cannon and a breach (with the base-hit
 * haptic), and the end card's sting while the wall stands.
 */
export function bastionValleySounds(): GameSounds<ValleyState> {
  let prev: ValleyState | null = null;
  return {
    frame(state, running) {
      beginFrame("bastion", state);
      if (prev && state.tick > prev.tick) {
        if (state.shots > prev.shots) sfx("bastion.cannon", "arc_blaster", 0.85, 0.8);
        if (state.dry > prev.dry) sfx("bastion.dry", "tick", 0.5);
        if (state.reloads > prev.reloads) sfx("bastion.reload", "arc_latch", 0.7);
        if (state.fast > prev.fast) sfx("bastion.fastReload", "arc_retro_coin", 0.8);
        if (prev.reloadAt >= 0 && state.reloadAt < 0) sfx("bastion.loaded", "arc_latch", 0.5, 1.3);
        for (const m of state.marks) {
          if (m.t <= prev.tick) continue;
          if (m.r === 4) {
            sfx("bastion.kill", "arc_big_explode", 0.9);
            effectCue("bastion.debris");
          } else if (m.r === 2 || m.r === 3) sfx("bastion.weak", "arc_pickup", 0.8);
          else if (m.r === 1 || m.r === 7) sfx("bastion.hit", "arc_retro_hit", m.r === 7 ? 1 : 0.8);
          else if (m.r === 0) sfx("bastion.miss", "arc_fair_thud", 0.5);
        }
        if (state.health < prev.health) {
          baseHit(state.breached > prev.breached ? 1 : 0.7);
        }
        const first = VALLEY.waveStart[0];
        if (valleyWave(state) !== valleyWave(prev) || (prev.tick < first && state.tick >= first)) sfx("bastion.wave", "arc_horn", 0.6);
        if (prev.ended === 0 && (state.ended === 1 || state.ended === 3)) effectCue("bastion.wallHeld");
      }
      void running;
      prev = state;
    },
    stop() {
      prev = null;
    },
  };
}

/**
 * Iron Wall (id bastion; bastionRev 2 and 3): the cannon, a shell landing (a hull hit, a weak-spot hit, a tank destroyed, a miss), the
 * reload (its start, a fast reload, a jam), a dry click, each wave rolling in and a base hit. Each slot falls back to
 * the shared sound until its own recording is set (docs/sound-cues/arcade.md "Bastion"). Haptics: a base hit only
 * (the buzzer's is the shared arcade one). bastionRev 3 adds the drone's quiet loop while one is in the sky
 * (`bastion.drone`, silent until it has a file) and its fall (`bastion.droneDown`).
 */
export function bastionTankSounds(): GameSounds<BastionTankState> {
  let prev: BastionTankState | null = null;
  // The end card (stage 2): when the run ended on this phone's clock, the wave rows already ticked, and the stamp.
  let endAt: number | null = null;
  let tallied = 0;
  let stamped = false;
  return {
    frame(state, running) {
      beginFrame("bastion", state);
      void running;
      if (prev && state.tick > prev.tick && state.rev === prev.rev) {
        if (state.shots > prev.shots) sfx("bastion.cannon", "arc_blaster", 0.85, 0.8);
        if (state.dry > prev.dry) sfx("bastion.dry", "tick", 0.5);
        if (state.reloads > prev.reloads) sfx("bastion.reload", "arc_latch", 0.7);
        if (state.fast > prev.fast) sfx("bastion.fastReload", "arc_retro_coin", 0.8);
        if (state.jams > prev.jams) {
          sfx("bastion.jam", "arc_clank", 0.9);
          effectCue("bastion.jamGrind");
        }
        // The one-time reload tip (Action overhaul): a soft cue as it appears.
        if (bastionSwipeHint(state) && !bastionSwipeHint(prev)) effectCue("bastion.tip");
        // A fast reload's shells snapping in one by one as it ends (stage 2): a click for each, as the slots light.
        if (state.reloadAt < 0 && state.reloadTap === 1)
          for (let n = 0; n < BT2_MAG; n++) {
            const at = state.reloadEnd + BT_SNAP_STEP * n;
            if (prev.tick < at && state.tick >= at) effectCue("bastion.shellIn", 0, 1 + 0.04 * n);
          }
        if (prev.reloadAt >= 0 && state.reloadAt < 0) sfx("bastion.loaded", "arc_latch", 0.5, 1.3);
        const fresh = state.impacts.filter((m) => m.t > prev!.tick);
        for (const m of fresh) {
          if (m.r === 5) sfx("bastion.droneDown", "arc_retro_explode", 0.85);
          else if (m.r >= 3) {
            sfx("bastion.kill", "arc_big_explode", 0.9);
            effectCue("bastion.debris");
            if (m.r === 4) effectCue("bastion.weakTing");
          } else if (m.r === 2) {
            sfx("bastion.weak", "arc_pickup", 0.8);
            effectCue("bastion.weakTing");
          }
          else if (m.r === 1) sfx("bastion.hit", "arc_retro_hit", 0.8);
          else {
            sfx("bastion.miss", "arc_fair_thud", 0.5);
            if (bastionNearMiss(state, m)) effectCue("bastion.nearMiss");
          }
        }
        if (state.breached > prev.breached) {
          effectCue("bastion.panelCrack");
          baseHit(1);
        }
        if (bastionWave(state) !== bastionWave(prev) || (prev.tick < BT2_WAVE_START[0] && state.tick >= BT2_WAVE_START[0])) sfx("bastion.wave", "arc_horn", 0.6);
        if (prev.ended === 0 && state.ended !== 0) {
          endAt = typeof performance !== "undefined" ? performance.now() : 0;
          tallied = 0;
          stamped = false;
        }
      }
      // The end card (stage 2, on the art's timing, bastionLook.ts): a tick a step higher as each wave's row lands,
      // then, the wall held (the clock ran out or every tank is gone with the base standing), its sting.
      if (endAt !== null && state.ended !== 0) {
        const ms = (typeof performance !== "undefined" ? performance.now() : 0) - endAt;
        const rows = bastionTallyRows(ms);
        while (tallied < rows) effectCue("bastion.tally", 0, 1 + 0.06 * tallied++);
        if (!stamped && ms >= BT_HELD_AT_MS) {
          stamped = true;
          if (state.ended === 1 || state.ended === 3) effectCue("bastion.wallHeld");
        }
      }
      loopCue("bastion.drone", running && state.ended === 0 && bastionDroneUp(state));
      // The setting's ambience (Action overhaul): desert wind in waves 3–4, the storm's fires in wave 5.
      const setting = bastionSettingNow(state);
      ambienceCue("bastion.dustWind", running && state.ended === 0 && setting === 1);
      ambienceCue("bastion.stormFire", running && state.ended === 0 && setting === 2);
      prev = state;
    },
    stop() {
      loopCue("bastion.drone", false);
      loopCue("bastion.dustWind", false);
      loopCue("bastion.stormFire", false);
      prev = null;
      endAt = null;
    },
  };
}

/**
 * homerunRev 5's innings (15 Nov 2026): the pitch, the swing, the crack, the umpire's calls (strike, ball, out, strike
 * three), the batted ball's landing, the runners' footsteps and slides, a run scoring, a catch and the groan, a home
 * run's organ and roar, the perfect streak climbing a note, the innings' end. Haptics on a home run (success), a
 * strikeout (impact) and a run scoring (tick).
 */
function inningsSound(prev: HomerunState, state: HomerunState, catchAt: { t: number }): void {
  const was = prev.inn!;
  const inn = state.inn!;
  if (inn.endAt === 0 && prev.tick < inn.release && state.tick >= inn.release) effectCue("homerun.pitch");
  if (inn.st >= 0 && was.st < 0) {
    sfx("homerun.swing", "arc_hover_tap", 0.5, 1.4);
    // The aim line drops onto the field with the swipe.
    effectCue("homerun.aimThunk");
  }
  if (catchAt.t > 0 && prev.tick < catchAt.t && state.tick >= catchAt.t) {
    catchAt.t = -1;
    sfx("homerun.catch", "arc_fair_thud", 0.8);
    effectCue("homerun.groan");
    sfx("homerun.umpOut", "arc_fair_thud", 0.4, 0.8);
  }
  if (inn.hits.length > was.hits.length) {
    const hit = inn.hits[inn.hits.length - 1]!;
    const swung = hit.st >= 0 && hit.out !== HR5_WHIFF;
    if (swung && hit.out !== HR5_FOUL) sfx("homerun.crack", "arc_wood_knock", hit.q >= 600 ? 1 : 0.6, hit.q >= 900 ? 1.15 : 1);
    if (hit.out === HR5_FOUL) sfx("homerun.foul", "arc_bounce", 0.7);
    if (hit.out === HR5_WHIFF) effectCue("homerun.whiff");
    // homerunRev 10 holds the outs at three, so a strikeout there is read from the two strikes before it.
    const strikeOut = (inn.outs > was.outs || (inn.kept !== undefined && was.strikes === 2)) && (hit.out === HR5_WHIFF || hit.out === HR5_STRIKE_CALLED);
    if (strikeOut) {
      sfx("homerun.strikeout", "arc_fair_thud", 0.9, 0.7);
      feel("impact");
    } else if (hit.out === HR5_WHIFF || hit.out === HR5_STRIKE_CALLED) {
      sfx("homerun.strike", "arc_fair_thud", 0.6);
      effectCue("homerun.umpStrike");
    }
    if (hit.out === HR5_BALL) {
      if (inn.balls === 0 && was.balls === 3) sfx("homerun.walk", "arc_hover_tap", 0.5);
      else effectCue("homerun.umpBall");
    }
    if (hit.out === HR5_OUT_CAUGHT) catchAt.t = state.tick + Math.max(30, 40 + Math.round(hit.feet / 9) - 3);
    if (hit.out === HR5_HOMER) {
      sfx("homerun.homer", "arc_fair_sting", 0.9);
      feel("success");
      effectCue("homerun.roar");
    }
    if (hit.out >= HR5_SINGLE && hit.out <= HR5_CHOICE && hit.out !== HR5_HOMER) effectCue("homerun.footsteps");
    if (hit.perfect) sfx("homerun.perfect", "arc_fair_bell", 0.55, Math.min(1.6, 1 + 0.06 * (inn.streak - 1)));
  }
  // The runners reach their bases (the art's 70-tick run): the slide, and each run home.
  const last = inn.hits[inn.hits.length - 1];
  if (last && prev.tick < last.at + 62 && state.tick >= last.at + 62 && last.out >= HR5_SINGLE && last.out !== HR5_HOMER) sfx("homerun.slide", "arc_bounce", 0.4, 0.7);
  if (inn.runs > was.runs) {
    sfx("homerun.runScores", "arc_fair_bell", 0.7);
    feel("tick");
  }
  // homerunRev 10: the bell of each innings.
  if (inn.kept && was.kept) {
    if (inn.kept.length > was.kept.length) effectCue("homerun.inningsEnd");
  } else if (inn.endAt > 0 && was.endAt === 0) effectCue("homerun.inningsEnd");
}

export function homerunSounds(): GameSounds<HomerunState> {
  let prev: HomerunState | null = null;
  const inningsCatch = { t: -1 };
  /** homerunRev 4: the tick a caught ball reaches the glove (the art's flight), when the catch sounds. */
  let catchAt = -1;
  return {
    frame(state, running) {
      beginFrame("homerun", state);
      loopCue("homerun.crowd", running, CROWD_VOLUME);
      if (prev && state.tick > prev.tick && state.inn && prev.inn) inningsSound(prev, state, inningsCatch);
      else if (prev && state.tick > prev.tick) {
        const pitch = homerunPlan(state.seed, state.rev).pitches[state.pitch];
        if (pitch && prev.tick < pitch.release && state.tick >= pitch.release) effectCue("homerun.pitch");
        if (state.swingTick >= 0 && prev.swingTick < 0) sfx("homerun.swing", "arc_hover_tap", 0.5, 1.4);
        if (catchAt > 0 && prev.tick < catchAt && state.tick >= catchAt) {
          catchAt = -1;
          sfx("homerun.catch", "arc_fair_thud", 0.8);
        }
        if (state.hits.length > prev.hits.length) {
          const hit = state.hits[state.hits.length - 1]!;
          const weak = hit.out === OUT_FAIR && hit.q < HOMERUN_WEAK_Q && cueHasFile("homerun.foul");
          if ((hit.out === OUT_HOMER || hit.out === OUT_FAIR || hit.out === OUT_CAUGHT) && !weak) sfx("homerun.crack", "arc_wood_knock", 1, hit.q >= 900 ? 1.15 : 1);
          // homerunRev 4: a fielder catches it (the glove's pop as it comes down) and the crowd groans.
          if (hit.out === OUT_CAUGHT) {
            catchAt = state.tick + Math.max(30, 60 + Math.round(hit.feet / 10) - 4);
            effectCue("homerun.groan");
          }
          if (hit.out === OUT_HOMER) {
            sfx("homerun.homer", "arc_fair_sting", 0.9);
            feel("success");
            effectCue("homerun.roar");
          }
          if (hit.sign >= 0) sfx("homerun.sign", "arc_fair_bell", 0.9);
          if (hit.out === OUT_FOUL || weak) sfx("homerun.foul", "arc_bounce", 0.7);
          // Just short of the fence: the crowd groans.
          if (hit.out === OUT_FAIR && hit.feet >= homerunFence(hit.spray) - HOMERUN_NEAR_FT) effectCue("homerun.groan");
          if (hit.out === OUT_WHIFF) effectCue("homerun.whiff");
          if (hit.out === OUT_WHIFF || hit.out === OUT_TAKEN) sfx("homerun.strike", "arc_fair_thud", 0.6);
        }
      }
      prev = state;
    },
    stop() {
      loopCue("homerun.crowd", false);
      prev = null;
      catchAt = -1;
      inningsCatch.t = -1;
    },
  };
}
/** A fair ball under this contact quality (per mille) is weak contact: the foul's dull knock, not the crack. */
const HOMERUN_WEAK_Q = 400;
/** A fair ball this close to the fence (feet) is a near miss. */
const HOMERUN_NEAR_FT = 30;

/** Free Kick: the crowd, the whistle, the strike, woodwork, the wall, saves, goals (the net and a roar), near misses and targets. */
/**
 * freekickRev 5's layers (15 Nov 2026): the flag's wind loop while a kick is set (louder with the wind), the bend's
 * whistle rising with the drawn curve, the power tone rising with the bar and a tick through the gold, the wall's jump,
 * the keeper's dive and a save's spill, the crowd's chant on five in a row, the hoop shrinking for the next kick.
 */
function layeredSound(prev: FreekickState, state: FreekickState, running: boolean): void {
  const aiming = running && state.phase === FK_AIM;
  const k = fkKickOf(state);
  loopCue("freekick.windFlag", aiming && k.wind !== 0, 0.12 + 0.04 * Math.abs(k.wind));
  const live = freekickV4Ui.live;
  const bend = live && live.length > 2 ? Math.min(1, Math.abs(strokeBow(live)) / 0.25) : 0;
  loopCue("freekick.bendWhistle", aiming && bend > 0.12, 0.25);
  if (bend > 0.12) setCueLoopRate("freekick.bendWhistle", 0.8 + 0.6 * bend);
  const metering = aiming && (state.meterAt ?? -1) >= 0;
  loopCue("freekick.powerTone", metering, 0.3);
  if (metering) {
    const L = FK_LEVEL_SETTINGS[fkLevelOf(state.level)];
    const v = fkV3Meter(state.tick - (state.meterAt ?? 0));
    const was = fkV3Meter(prev.tick - (prev.meterAt ?? 0));
    setCueLoopRate("freekick.powerTone", 0.75 + 0.6 * (v / 1000));
    if ((prev.meterAt ?? -1) >= 0 && (v >= L.zoneLo) !== (was >= L.zoneLo)) sfx("freekick.goldTick", "arc_hover_tap", 0.45, 1.6);
  }
  const f = state.fl;
  const was = prev.fl;
  if (f && was && state.kickTick === prev.kickTick) {
    if (k.v5?.jump && was.t < FK_V5_JUMP_FROM && f.t >= FK_V5_JUMP_FROM) effectCue("freekick.wallJump");
    if (f.react >= 0 && was.t < f.react && f.t >= f.react) effectCue("freekick.dive");
    if (f.out === FK_OUT_SAVED && was.out !== FK_OUT_SAVED) effectCue("freekick.spill");
  }
  if (state.best >= 5 && prev.best < 5) effectCue("freekick.chant");
  if (state.k > prev.k && state.k < 10 && fkKickOf(state).target !== 0 && fkKickOf(state).target !== 3) effectCue("freekick.hoopShrink");
}

/** A drawn stroke's bow (its widest sideways gap from its chord, a share of the chord). */
function strokeBow(pts: readonly { x: number; y: number }[]): number {
  const s = pts[0]!;
  const e = pts[pts.length - 1]!;
  const cx = e.x - s.x;
  const cy = e.y - s.y;
  const len = Math.hypot(cx, cy) || 1;
  let bow = 0;
  for (const p of pts) {
    const c = (cx * (p.y - s.y) - cy * (p.x - s.x)) / len;
    if (Math.abs(c) > Math.abs(bow)) bow = c;
  }
  return bow / len;
}

/** Top Bins freekickRev 8: the whistle, the strike, the wall's jump, the keeper's save, the net and the hoop. */
function fk8Sound(prev: Fk8State, state: Fk8State): void {
  if (prev.phase !== FK8_AIM && state.phase === FK8_AIM && state.k === 0) effectCue("freekick.whistle");
  if (prev.phase !== FK8_FLIGHT && state.phase === FK8_FLIGHT) sfx("freekick.kick", "arc_fair_thud", state.freekickRev >= FREEKICK_REV_11 ? 0.75 + 0.25 * Math.min(1, Math.max(0, ((state.strike?.pace ?? 400) - 300) / 190)) : 0.9, 1.1);
  // freekickRev 11: the woodwork is heard as it is struck.
  if (state.freekickRev >= FREEKICK_REV_11 && state.fly?.frame && !prev.fly?.frame) sfx("freekick.post", "arc_clank", 0.95);
  const i = Math.min(state.k, 9);
  if (prev.outs[i] !== state.outs[i] && state.outs[i] !== undefined && state.outs[i]! >= 0) {
    const out = state.outs[i]!;
    if (out === FK8_OUT_GOAL) {
      sfx("freekick.goal", "arc_fair_sting", 0.95);
      feel("success");
      effectCue("freekick.roar");
      if ((state.flags[i] ?? 0) & 1) sfx("freekick.target", "arc_fair_bell", 0.9);
    } else if (out === FK8_OUT_SAVED) {
      sfx("freekick.save", "arc_wood_knock", 0.9);
      effectCue("freekick.groan");
    } else if (out === FK8_OUT_WALL) sfx("freekick.wall", "arc_wood_knock", 0.65, 0.85);
    else effectCue("freekick.groan");
  }
}

export function freekickSounds(): GameSounds<FreekickState> {
  let prev: FreekickState | null = null;
  const finish = plaqueFinish("freekick");
  return {
    frame(state, running) {
      beginFrame("freekick", state);
      finish(freekickShowsFinish(state));
      loopCue("freekick.crowd", running, CROWD_VOLUME);
      // freekickRev 8 (comebacks build 2): its own state (freekickV8.ts), heard here.
      if (state.freekickRev >= FREEKICK_REV_8) {
        if (prev && state.tick > prev.tick) fk8Sound(prev as unknown as Fk8State, state as unknown as Fk8State);
        prev = state;
        return;
      }
      if (prev && state.tick > prev.tick && state.freekickRev >= FREEKICK_REV_5) layeredSound(prev, state, running);
      if (prev && state.tick > prev.tick) {
        const f = state.fl;
        const was = prev.fl;
        // The whistle once, before the first kick only (3 Nov 2026, every revision; sound only).
        if (prev.phase !== FK_AIM && state.phase === FK_AIM && state.k === 0) effectCue("freekick.whistle");
        if (prev.phase !== FK_FLIGHT && state.phase === FK_FLIGHT) sfx("freekick.kick", "arc_fair_thud", 0.9, 1.1);
        if (f && was && state.kickTick === prev.kickTick) {
          const woodwork = (f.post && !was.post) || (f.bar && !was.bar);
          if (woodwork) sfx("freekick.post", "arc_clank", 0.9);
          if (f.out === FK_OUT_SAVED && was.out !== FK_OUT_SAVED) {
            sfx("freekick.save", "arc_wood_knock", 0.9);
            effectCue("freekick.groan");
          }
          if (f.out === FK_OUT_WALL && was.out !== FK_OUT_WALL) sfx("freekick.wall", "arc_wood_knock", 0.65, 0.85);
          if (f.out === FK_OUT_GOAL && was.out !== FK_OUT_GOAL) {
            sfx("freekick.goal", "arc_fair_sting", 0.95);
            feel("success");
            effectCue("freekick.roar");
          }
          if (f.out === FK_OUT_WIDE && was.out !== FK_OUT_WIDE && (f.post || f.bar)) effectCue("freekick.groan");
          // The goal's own recording is the net: the generic net bounce stays for the shared sound only.
          if (f.out === FK_OUT_GOAL && f.z >= FK_NET_Z && was.z < FK_NET_Z && !cueHasFile("freekick.goal")) sfx("freekick.net", "arc_bounce", 0.6, 0.8);
        }
        if (state.targets > prev.targets) sfx("freekick.target", "arc_fair_bell", 0.9);
      }
      prev = state;
    },
    stop() {
      loopCue("freekick.crowd", false);
      for (const c of ["freekick.windFlag", "freekick.bendWhistle", "freekick.powerTone"]) loopCue(c, false);
      prev = null;
    },
  };
}

/** Racing's engine: idle on the grid, then the drive loop pitched by speed (0.7× at rest to 1.5× flat out). */
const ENGINE_VOLUME = 0.3;
const ENGINE_RATE_LO = 0.7;
const ENGINE_RATE_HI = 1.5;
/** Tyres squeal past this share of the corner's balance speed (per mille), at most once in 1.5 s. */
const SQUEAL_AT = 900;
/** Apex (racing): the start lights and lights out (racingRev 2) or the first throttle (racingRev 1), the engine, kerbs, grass, squeals, the wall, sectors, laps and the finish. */
export function racingSounds(): GameSounds<RacingState> {
  let prev: RacingState | null = null;
  let started = false;
  let squealing = false;
  const finish = plaqueFinish("racing");
  return {
    frame(state, running) {
      beginFrame("racing", state);
      finish(racingShowsTimeUp(state));
      const gridded = running && state.s === 0 && state.v === 0;
      const driving = running && !gridded && state.finishTick === 0;
      loopCue("racing.idle", gridded, ENGINE_VOLUME);
      loopCue("racing.drive", driving, ENGINE_VOLUME);
      if (driving) setCueLoopRate("racing.drive", ENGINE_RATE_LO + ((ENGINE_RATE_HI - ENGINE_RATE_LO) * state.v) / RACING_VMAX);
      const onKerb = !state.off && !state.wall && Math.abs(state.x) + RACING_CAR_HALF > (state.lv ? state.lv.road : RACING_ROAD_X);
      loopCue("racing.kerb", driving && onKerb && state.v > 0, 0.25);
      loopCue("racing.grassLoop", driving && state.off === 1 && state.v > 0, 0.25);
      // Stage 2 (the Sports overhaul): the wind past the cockpit with the speed lines, above 200 km/h (silent until
      // racing.speedRush has a file).
      loopCue("racing.speedRush", driving && state.v * RACING_KMH_AT_VMAX > RACING_VMAX * 200, 0.2);
      if (prev && state.tick > prev.tick) {
        // racingRev 2 (T2): a light as each of the five red lights comes on, the horn's slot at lights out;
        // racingRev 1: the horn on the first throttle, as it always was.
        const lit = racingLightsOn(state.rev, state.tick);
        if (lit > racingLightsOn(prev.rev, prev.tick)) sfx("racing.light", "countdown_step", 0.55);
        const go = racingGoTick(state.rev);
        if (!started && (go > 0 ? state.tick >= go && prev.tick < go : state.pedal > 0)) {
          started = true;
          sfx("racing.go", "arc_horn", 0.5);
          feel("go");
        }
        if (state.wallHits > prev.wallHits) { sfx("racing.wall", "arc_crash", 0.8); feel("impact"); }
        // A scrape along the tyre wall, still moving (stage 2's sparks): its own slot, silent until it has a file.
        else if (state.wall && prev.wall && state.v >= RACING_VMAX / 8) effectCue("racing.scrape", 800);
        else if (state.off && !prev.off) {
          if (!cueHasFile("racing.grassLoop")) sfx("racing.grass", "arc_bounce", 0.6, 0.8);
          feel("error");
        }
        // The kerb's rumble under the thumb (the Sports overhaul, 15 Nov 2026): a tick every 10 ticks while on it.
        if (onKerb && driving && state.v > 0 && state.tick % 10 === 0) feel("tick");
        const c = racingTrackOf(state).curve[racingSegAt(state.s)] ?? 0;
        const limit = racingBalanceSpeed(c);
        const hard = c !== 0 && !state.off && state.v * 1000 >= limit * SQUEAL_AT;
        if (hard && !squealing) effectCue("racing.squeal", 1500);
        squealing = hard;
        if (state.clean > prev.clean) {
          sfx("racing.sector", "arc_retro_coin", 0.6);
          feel("success");
        }
        if (state.finishTick > 0 && prev.finishTick === 0) {
          sfx("racing.finish", "arc_fair_sting", 0.9);
          feel("celebrate");
          effectCue("racing.roar");
          // The chequered flag (stage 2): the crowd and an air horn, silent until racing.chequer has a file.
          effectCue("racing.chequer");
        } else if (Math.floor(state.s / RACING_LAP) > Math.floor(prev.s / RACING_LAP)) sfx("racing.lap", "arc_fair_bell", 0.8);
      } else if (prev && state.tick < prev.tick) started = false;
      prev = state;
    },
    stop() {
      for (const loop of ["racing.idle", "racing.drive", "racing.kerb", "racing.grassLoop", "racing.speedRush"]) loopCue(loop, false);
      prev = null;
      started = false;
      squealing = false;
    },
  };
}

/* ============================ Cards & Board (30 Oct 2026) ============================ */

/** Minefield (minesweeper): a square opened (an area opening is the cascade), flags placed and lifted, a mine and the clear. */
/** Minefield: a number tapped before its flags add up (the stage calls it; a dull knock). */
export function minesTapNumberSound(): void {
  effectCue("minesweeper.tapNumber", 60);
}

/**
 * Minefield's finish on the board (the Logic redesign, 14 Dec 2026; the stage plays them in step with the renderer's
 * plan, minesweeperView.ts): each mine's flag turning gold on the win, every mine shown at the buzzer, the flags judged.
 */
export function minesFinishCue(cue: "minesweeper.flagGold" | "minesweeper.minesShown" | "minesweeper.flagsJudged", rate?: number): void {
  effectCue(cue, 0, rate);
}

export function minesweeperSounds(): GameSounds<MinesState> {
  let prev: MinesState | null = null;
  let defused = 0;
  return {
    frame(state) {
      beginFrame("minesweeper", state);
      if (prev && state.tick > prev.tick) {
        if (state.reveals + state.chords > prev.reveals + prev.chords) {
          const opened = state.revealed - prev.revealed;
          if (opened >= MINES_CASCADE_AT) {
            sfx("minesweeper.cascade", "tick", 0.6);
            // The ripple's ticks, rising in pitch with the count (Logic overhaul 1): one per few squares, 45 ms apart.
            const ticks = Math.min(8, Math.ceil(opened / 5));
            for (let i = 0; i < ticks; i++) window.setTimeout(() => effectCue("minesweeper.cascadeTick", 0, 1 + i * 0.07), i * 45);
          } else sfx("minesweeper.reveal", "tick", 0.6);
        }
        if (state.hits > prev.hits) ownCue("minesweeper.hit", "shared.celebrate.zap");
        if (state.flags > prev.flags) sfx("minesweeper.flag", "tick", 0.35);
        else if (state.flags < prev.flags) effectCue("minesweeper.unflag");
        if (state.clearedTick > 0 && prev.clearedTick === 0) ownCue("minesweeper.clear", "shared.celebrate.chime");
        // The clear's defuse (the renderer shows one mine every MINES_DEFUSE_TICKS): one soft click each.
        if (state.clearedTick > 0) {
          const hidden = state.mines.reduce((n: number, m: number, cell: number) => n + (m && state.open[cell] !== MINES_BOOM ? 1 : 0), 0);
          const due = Math.min(hidden, Math.floor((state.tick - state.clearedTick) / MINES_DEFUSE_TICKS) + 1);
          while (defused < due) {
            defused++;
            effectCue("minesweeper.defuse", 0, 1 + defused * 0.02);
          }
        }
      }
      prev = state;
    },
    stop() {
      prev = null;
      defused = 0;
    },
  };
}
/** A tap that opens this many squares or more is an area opening up. */
const MINES_CASCADE_AT = 6;

/** Mahjong: a tile selected, a pair taken, no match or a tile that can't move, Undo and Reset, the Shuffle and the clear. */
/**
 * The difficulty levels' shared moments (the Cards & Board overhaul's stage 3; silent until Joe's files are set): a hint
 * asked for, Easy's hint glow arriving by itself after 8 s without a move, and a dead end's words appearing. `quiet` is
 * the tick of the game's last move (the idle glow counts from it, or from the last hint).
 */
const IDLE_HINT_TICKS = 8 * 60;
function levelCues(state: { tick: number; lv?: number; hints?: number; hintTick?: number }, prev: { lv?: number; hints?: number }, quiet: number, dead: boolean, wasDead: boolean): void {
  if (dead && !wasDead) liveCue("cards.deadEnd", 400);
  if (!state.lv) return;
  if ((state.hints ?? 0) > (prev.hints ?? 0)) liveCue("cards.hint", 150);
  if (state.lv === 1 && state.tick - Math.max(quiet, state.hintTick ?? 0) === IDLE_HINT_TICKS) liveCue("cards.hintIdle", 400);
}

export function mahjongSounds(): GameSounds<MahjongState> {
  let prev: MahjongState | null = null;
  let chain = 0;
  let lastPairAt = -1e9;
  const finish = plaqueFinish("mahjong");
  return {
    frame(state) {
      beginFrame("mahjong", state);
      finish(mahjongShowsFinish(state));
      if (prev && state.tick > prev.tick) {
        levelCues(state, prev, Math.max(state.lastPairTick, state.lastShuffleTick, state.lastUndoTick ?? 0, state.lastResetTick ?? 0), false, false);
        if (state.pairs > prev.pairs) {
          // The pair flies off (stage 2), a step higher for each pair taken quickly after the last.
          const now = typeof performance !== "undefined" ? performance.now() : 0;
          chain = now - lastPairAt < 1600 ? Math.min(7, chain + 1) : 0;
          lastPairAt = now;
          overCue("mahjong.pairFly", () => ownCue("mahjong.match", "shared.celebrate.countDing", 0.7), 2 ** (chain / 12));
          cardFeel();
        }
        else if (state.misses > prev.misses) overCue("mahjong.wrongPair", () => effectCue("mahjong.invalid"));
        else if (state.sel >= 0 && state.sel !== prev.sel) { effectCue("mahjong.select"); cardFeel(); }
        if (state.blocked > prev.blocked) overCue("mahjong.blockers", () => sfx("mahjong.blocked", "tick", 0.4));
        if (state.shuffles > prev.shuffles) overCue("mahjong.spin", () => ownCue("mahjong.shuffle", "shared.celebrate.zap"));
        const all = state.face.length / 2;
        if ((all - state.pairs) * 2 <= 6 && (all - prev.pairs) * 2 > 6 && state.pairs < all) effectCue("mahjong.nearEnd");
        // mahjongRev 2's Undo and Reset: their own slots (the overhaul), the sounds they had (tick and zap) until set.
        if ((state.undos ?? 0) > (prev.undos ?? 0)) ownCue("mahjong.undo", "tick", 0.6);
        if ((state.resets ?? 0) > (prev.resets ?? 0)) ownCue("mahjong.reset", "shared.celebrate.zap", 0.6);
        if (state.clearedTick > 0 && prev.clearedTick === 0) overCue("mahjong.shower", () => ownCue("mahjong.clear", "shared.celebrate.chime"));
      }
      prev = state;
    },
    stop() {
      prev = null;
    },
  };
}


/** Free Cell: a move placed, a card home, the auto moves home, a refused tap and the solve. */
export function freecellSounds(): GameSounds<FcState> {
  let prev: FcState | null = null;
  const finish = plaqueFinish("freecell");
  return {
    frame(state) {
      beginFrame("freecell", state);
      finish(freecellShowsFinish(state));
      if (prev && state.tick > prev.tick) {
        levelCues(state, prev, Math.max(state.lastTick, state.noteTick ?? 0), fcNoMoves(state), fcNoMoves(prev));
        if (prev.tick === 0) effectCue("freecell.shuffle");
        // Undo and Reset count as moves; each has its own slot (the overhaul), the place sound until set.
        const undid = (state.undos ?? 0) > (prev.undos ?? 0);
        const reset = (state.resets ?? 0) > (prev.resets ?? 0);
        if (undid) ownCue("freecell.undo", "place", 0.8);
        else if (reset) ownCue("freecell.reset", "place", 0.8);
        else if (state.moves > prev.moves) sfx("freecell.place", "place", 0.8);
        if (state.moves > prev.moves) cardFeel();
        const home = fcHomeCount(state) - fcHomeCount(prev);
        if (state.autos - prev.autos >= 2) overCue("freecell.combo", () => sfx("freecell.cascade", "correct", 0.55, 1 + Math.min(0.5, fcHomeCount(state) / 104)));
        else if (home > 0) sfx("freecell.home", "correct", 0.55, fcHomeRate(state, prev));
        if (state.rejects > prev.rejects) overCue("freecell.wobble", () => sfx("freecell.invalid", "wrong", 0.5));
        if (state.ended === 1 && prev.ended === 0) overCue("freecell.bounce", () => sfx("freecell.win", "complete"));
      }
      prev = state;
    },
    stop() {
      prev = null;
    },
  };
}

/**
 * A card home climbs its suit's own scale (the overhaul's stage 2): the Ace on the root, each rank a step of the major
 * scale higher, so a whole suit going home plays a scale. The highest suit that grew sets the note.
 */
const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21];
export function fcHomeRate(state: Pick<FcState, "home">, prev: Pick<FcState, "home">): number {
  let rank = 1;
  for (let s = 0; s < 4; s++) if ((state.home[s] ?? 0) > (prev.home[s] ?? 0)) rank = Math.max(rank, state.home[s]!);
  return 2 ** (MAJOR_STEPS[Math.min(12, rank - 1)]! / 12) * 0.8;
}

/**
 * A stage-2 moment's own slot (the Cards & Board overhaul): once Joe's file is set it plays in place of the sound that
 * played there before (`before`), at the same pitch.
 */
function overCue(cue: string, before: () => void, rate?: number): void {
  if (cueHasFile(cue)) effectCue(cue, 0, rate);
  else before();
}

/** Reset's question opening (Free Cell, Mahjong, Thirteen; the stage calls it; silent until its file is set). */
export function cardConfirmCue(): void {
  liveCue("cards.confirm", 200);
}

/** Summit's peak cards turned face up so far (played ones included: a play only ever adds to it). */
function tpFaceUpCount(state: TpState): number {
  let n = 0;
  for (let i = 0; i < state.tab.length; i++) if (state.cleared[i] || tpFree(state, i)) n++;
  return n;
}

/** Free Cell's card lift as a drag starts (the stage calls it; the sim never sees it). */
export function freecellPick(): void {
  liveCue("freecell.pick", 60);
  cardFeel();
}

/** Summit (TriPeaks): each run card a semitone higher than the last (up to an octave), the stock's next card, peaks, a refused tap and the clear. */
export function tripeaksSounds(): GameSounds<TpState> {
  let prev: TpState | null = null;
  const finish = plaqueFinish("tripeaks");
  return {
    frame(state) {
      beginFrame("tripeaks", state);
      finish(tripeaksShowsFinish(state));
      if (prev && state.tick > prev.tick) {
        levelCues(state, prev, state.lastTick, state.ended === 3, prev.ended === 3);
        if (prev.tick === 0) effectCue("tripeaks.shuffle");
        if (state.plays > prev.plays) {
          cardFeel();
          if (cueHasFile("tripeaks.run")) sfx("tripeaks.run", "place", 0.8, 2 ** (Math.min(12, Math.max(0, state.run - 1)) / 12), false, true);
          else sfx("tripeaks.run", state.run >= 3 ? "combo" : "place", 0.8, 1 + Math.min(0.6, state.run * 0.05));
        }
        if (state.turns > prev.turns) {
          sfx("tripeaks.deal", "move", 0.8);
          if (prev.run >= 2) effectCue("tripeaks.ladderBreak");
        }
        // tripeaksRev 8: a card parked slides over with the deal's sound.
        if ((state.parkUsed ?? 0) > (prev.parkUsed ?? 0)) sfx("tripeaks.deal", "move", 0.8);
        // A peak card turned face up by the play (the overhaul's flip; silent until its file is set).
        if (tpFaceUpCount(state) > tpFaceUpCount(prev)) effectCue("tripeaks.flip");
        if (state.peaks > prev.peaks) overCue("tripeaks.peakFly", () => sfx("tripeaks.peak", "correct", 0.7));
        if (state.rejects > prev.rejects) overCue("tripeaks.nudge", () => sfx("tripeaks.invalid", "wrong", 0.5));
        if (state.ended === 1 && prev.ended === 0) overCue("tripeaks.peaksLight", () => sfx("tripeaks.clear", "complete"));
        if (state.ended === 3 && prev.ended === 0) overCue("tripeaks.stuck", () => playCueSlot("wrong", 0.35));
      }
      prev = state;
    },
    stop() {
      prev = null;
    },
  };
}

/** Full House (Poker Squares): a card placed, a hand made (a straight or better the big one), a refused tap and the grid scored. */
export function pokerSquaresSounds(): GameSounds<PsState> {
  let prev: PsState | null = null;
  return {
    frame(state) {
      beginFrame("pokersquares", state);
      if (prev && state.tick > prev.tick) {
        if (prev.tick === 0) effectCue("pokersquares.shuffle");
        if (state.next > prev.next) {
          let best = 0;
          for (let l = 0; l < PS_LINES; l++) {
            const after = psLineHand(state.grid, l).points;
            if (after > psLineHand(prev.grid, l).points) best = Math.max(best, after);
          }
          if (best >= PS_BIG_HAND) sfx("pokersquares.bigHand", "correct", 0.8);
          else if (best > 0) sfx("pokersquares.hand", "correct", 0.8);
          else if (psTotals(state.grid).total > psTotals(prev.grid).total) sfx("pokersquares.place", "combo", 0.8);
          else sfx("pokersquares.place", "place", 0.8);
        }
        if (state.rejects > prev.rejects) sfx("pokersquares.invalid", "wrong", 0.5);
        if (state.ended !== 0 && prev.ended === 0) effectCue("pokersquares.final");
      }
      prev = state;
    },
    stop() {
      prev = null;
    },
  };
}
/** A straight or better (points): the big hand. */
const PS_BIG_HAND = 10;

/**
 * Five Hands: Full House's sounds (the shared cards, the hands, the scored grid; its bed is music_pokersquares too): a
 * card placed, a hand made on its row (a straight or better the big one), a refused tap and the rows scored.
 */
export function fiveHandsSounds(): GameSounds<FhState> {
  let prev: FhState | null = null;
  const finish = plaqueFinish("fivehands");
  return {
    frame(state) {
      beginFrame("fivehands", state);
      finish(fiveHandsShowsFinish(state));
      if (prev && state.tick > prev.tick) {
        levelCues(state, prev, state.lastTick, false, false);
        if (prev.tick === 0) effectCue("fivehands.shuffle");
        if (state.turn > prev.turn) {
          cardFeel();
          let best = 0;
          state.rows.forEach((row, r) => {
            const after = psHand(row).points;
            if (after > psHand(prev!.rows[r] ?? []).points) best = Math.max(best, after);
          });
          if (best >= PS_BIG_HAND) overCue("fivehands.bigStamp", () => sfx("fivehands.bigHand", "correct", 0.8));
          else if (best > 0) overCue("fivehands.stamp", () => sfx("fivehands.hand", "correct", 0.8));
          else if (fhTotals(state.rows).total > fhTotals(prev.rows).total) sfx("fivehands.place", "combo", 0.8);
          else sfx("fivehands.place", "place", 0.8);
        }
        if (state.turn > prev.turn) effectCue("fivehands.flip");
        // The column pick: a tick as each of its five cards lifts, then its points count in (stage 2).
        if ((state.pick ?? -1) >= 0 && (prev.pick ?? -1) < 0 && typeof setTimeout !== "undefined") {
          for (let k = 0; k < 5; k++) setTimeout(() => overCue("fivehands.columnTick", () => playCueSlot("tick", 0.5)), k * 90);
          setTimeout(() => effectCue("fivehands.countUp"), 900);
        }
        if (state.rejects > prev.rejects) sfx("fivehands.invalid", "wrong", 0.5);
        if (state.ended === 1 && prev.ended === 0) ownCue("fivehands.final", "complete");
        else if (state.ended === 2 && prev.ended === 0) effectCue("fivehands.final");
      }
      prev = state;
    },
    stop() {
      prev = null;
    },
  };
}

/**
 * Ricochet (ricoRev 2, the ninja wall-climb) and Moon Climb (ricoRev 3): a leap, the double jump, a landing (on moss
 * or ice, a slip; on a mid-ledge, the ledge), a scroll and a hit (with the impact haptic). Rev 2: a coin and a gold
 * lantern (library sounds; their slots were retired with Moon Climb). Rev 3: a sky lantern grabbed, its ride (a quiet
 * loop) and each Flow step. Every slot plays a library sound until Joe's file is set.
 */
/** A scroll's flight to the HUD (ticks): MOON_FX_SCROLL_TICKS in ricochetNinja.renderer.ts (ricochet-overhaul-check holds them equal). */
export const MOON_SCROLL_TALLY_TICKS = 24;
export function ninjaSounds(): GameSounds<NinjaState> {
  let prev: NinjaState | null = null;
  const finish = plaqueFinish("ricochet");
  return {
    frame(state, running) {
      beginFrame("ricochet", state);
      finish(isMoonState(state) && state.ended !== 0);
      const moon = isMoonState(state) ? (state as MoonState) : null;
      loopCue("ricochet.lanternRide", running && moon !== null && moon.mode === MODE_RIDE && moon.ended === 0);
      // The Action overhaul (15 Nov 2026): a scuff loop while sliding on moss or ice (silent until its file is set).
      const sliding =
        running && moon !== null && prev !== null && moon.ended === 0 && moon.mode === MODE_CLING && moon.ledge < 0 && state.y < prev.y &&
        ninjaSurface(state.tower.patches, state.wall, state.y >> 8) !== SURF_STONE;
      loopCue("ricochet.scuff", sliding);
      if (prev && state.tick > prev.tick) {
        const was = prev as MoonState;
        if (state.hits > prev.hits) {
          sfx("ricochet.hit", "arc_crash");
          feel("impact");
          if (moon) effectCue("ricochet.fallWhistle");
        } else {
          // A Flow streak of 3 or more broken by a slide (silent until its file is set).
          if (moon && (was.streak ?? 0) >= 3 && moon.streak === 0) effectCue("ricochet.flowBreak", 300);
          if (state.leaps > prev.leaps) sfx("ricochet.leap", "arc_gravity_flip", 0.5);
          if (state.djs > prev.djs) sfx("ricochet.doubleJump", "arc_gravity_flip", 0.6, 1.25);
          if (prev.mode === MODE_FLIGHT && state.mode === MODE_CLING) {
            if (moon && moon.ledge >= 0) sfx("ricochet.ledge", "arc_retro_hit", 0.4);
            else if (ninjaSurface(state.tower.patches, state.wall, state.y >> 8) !== SURF_STONE) sfx("ricochet.slip", "arc_retro_blip", 0.35, 0.8);
            else sfx("ricochet.land", "arc_retro_hit", 0.3);
          }
          if (moon && moon.rides > (was.rides ?? 0)) {
            sfx("ricochet.lanternGrab", "arc_pickup", 0.8);
            // Stage 2's effects: the grabbed lantern brightens and sways (silent until its file is set).
            effectCue("ricochet.lanternSway");
          }
          if (moon && moon.flow > (was.flow ?? 0)) sfx("ricochet.flow", "combo", 0.75);
        }
        // Stage 2's effects: a taken scroll lands on the HUD's SCROLLS count MOON_SCROLL_TALLY_TICKS later (silent until its file is set).
        if (moon && moon.scrolls > 0 && prev.tick - moon.pickTick < MOON_SCROLL_TALLY_TICKS && state.tick - moon.pickTick >= MOON_SCROLL_TALLY_TICKS) effectCue("ricochet.scrollTally");
        if (state.scrolls > prev.scrolls) sfx("ricochet.scroll", "correct", 0.9);
        else if (state.lanterns > prev.lanterns) sfx("combo", "combo", 0.85);
        else if (state.coins > prev.coins) sfx("arc_pickup", "arc_pickup", 0.8);
      }
      prev = state;
    },
    stop: () => {
      loopCue("ricochet.lanternRide", false);
      loopCue("ricochet.scuff", false);
    },
  };
}

/**
 * Blockfall / Blockzone (1 Nov 2026; library sounds until Joe's files, docs/sound-cues/arcade.md): a move, a turn, a
 * piece landing, a clear (three or four rows at once the big one, with a haptic), the speed-up every 15 s and a
 * top-out (a hold on blockfallRev 1 and 6 plays the library note).
 */
export function blockfallSounds(): GameSounds<BfState> {
  let prev: BfState | null = null;
  let prevGhost = 0;
  // The coin when the run starts, as every Retro game (15 Nov 2026).
  const start = retroStart("blockfall.start");
  return {
    frame(state, running) {
      beginFrame("blockfall", state);
      start(running);
      if (prev && state.tick > prev.tick) {
        const p = state.piece;
        const q = prev.piece;
        if (state.pieces === prev.pieces && state.held === prev.held && p.turn !== q.turn) sfx("blockfall.turn", "arc_retro_blip", 0.45);
        else if (state.pieces === prev.pieces && state.held === prev.held && p.x !== q.x) sfx("blockfall.move", "arc_retro_blip", 0.3, 0.8);
        // A held piece (blockfallRev 1 and 6; blockfallRev 2 to 5 have no hold): the library note.
        if (state.held > prev.held) sfx("arc_retro_note", "arc_retro_note", 0.5);
        const cleared = state.lines - prev.lines;
        if (cleared >= 3) {
          sfx("blockfall.bigClear", "arc_retro_pickup", 0.9);
          feel("success");
        } else if (cleared > 0) sfx("blockfall.clear", "arc_retro_coin", 0.8);
        // The Retro overhaul, stage 2: the clear's sweep across the rows.
        if (cleared > 0) effectCue("blockfall.sweep");
        else if (state.pieces > prev.pieces) sfx("blockfall.lock", "arc_retro_hit", 0.45);
        if (bfLevelFor(state.tick, state.rev) > bfLevelFor(prev.tick, prev.rev)) sfx("blockfall.speedUp", "arc_retro_note", 0.6, 1.25);
        // A top-out ends the run early: an `impact` haptic, as every other Retro game's run-ending crash (15 Nov 2026).
        if (state.ended === 2 && prev.ended === 0) { sfx("blockfall.topOut", "arc_retro_explode", 0.8); feel("impact"); }
        // The run's end: the lines count up (after the top-out's crash when the stack topped out).
        if (state.ended !== 0 && prev.ended === 0 && state.lines > 0) later(state.ended === 2 ? TALLY_AFTER_CRASH_MS : 0, () => effectCue("blockfall.linesCount"));
        // Stage 12 F4: a run with no lines still sounds its finish as the marquee opens.
        if (state.ended !== 0 && prev.ended === 0 && state.lines === 0) retroFinishSound("blockfall", true, false, state.ended === 2 ? TALLY_AFTER_CRASH_MS : 0);
        // The Retro overhaul, stage 2: a refused move or turn dunks, a hard drop whooshes.
        if (state.rejects > prev.rejects) effectCue("blockfall.turnRefused", 120);
        if (bfHardDropped(prev, state, prevGhost)) effectCue("blockfall.hardDrop");
      }
      // A stack within three rows of the top: the rim's heartbeat (a loop while it lasts).
      loopCue("blockfall.heartbeat", running && bfNearTop(state));
      prevGhost = state.ended === 0 ? bfGhostY(state.board, state.piece) : state.piece.y;
      prev = state;
    },
    stop() {
      prev = null;
      stopCueLoop("blockfall.heartbeat");
    },
  };
}

/**
 * The Storm (Joulz, 18 Dec 2026; docs/sound-cues/storm.md): a threat's warning
 * starting, a bolt, a lane pattern and a sweep striking, a closing ring closing, a close call, a gold cell, a hit (with a
 * haptic), the storm rising, and the run's end (struck down or outlasted). Every slot is silent until it has a file; the
 * library sound stands in. stormRev 3: struck out of a storm sounds as struck down, and the rise is the shared return.
 */
export function stormSounds(): GameSounds<StormState> {
  let prev: StormState | null = null;
  return {
    frame(state, running) {
      beginFrame("storm", state);
      if (prev && state.tick > prev.tick && running) {
        for (const th of state.plan.threats) {
          if (th.t0 > prev.tick && th.t0 <= state.tick) sfx("storm.warn", "arc_retro_blip", 0.35, 0.8);
          if (th.go > prev.tick && th.go <= state.tick) {
            if (th.k === STORM_LANES) sfx("storm.lanes", "arc_retro_explode", 0.75);
            else if (th.k === STORM_BOLT) sfx("storm.bolt", "arc_retro_hit", 0.6);
            else if (th.k === STORM_CLOSE) sfx("storm.closingRing", "arc_retro_note", 0.55, 0.7);
            else if (th.k === STORM_SWEEP) sfx("storm.sweep", "arc_retro_hit", 0.55, 0.8);
          }
        }
        if (state.closes > prev.closes) sfx("storm.close", "arc_pickup", 0.7, 1.2);
        if (state.cells > prev.cells) sfx("storm.cell", "arc_retro_coin", 0.75);
        if (state.hits > prev.hits && state.ended !== 2) {
          if (stormIsOut(state)) sfx("storm.struck", "arc_retro_explode", 0.9);
          else sfx("storm.hit", "arc_lose_life", 0.85);
          feel("impact");
        }
        if (state.lived ? stormThreeOf(state.tick + 1) > stormThreeOf(prev.tick + 1) : stormStage(state.tick) > stormStage(prev.tick)) sfx("storm.rise", "arc_retro_note", 0.6, 1.25);
      }
      if (prev && state.ended !== 0 && prev.ended === 0) {
        if (state.ended === 2) {
          sfx("storm.struck", "arc_retro_explode", 0.9);
          feel("impact");
        } else sfx("storm.outlasted", "arc_retro_pickup", 0.9);
      }
      prev = state;
    },
    stop() {
      prev = null;
    },
  };
}

/**
 * The Storm live (live/games/storm/action.ts says when): The Storm's own sounds for this player's run, and its cues again, higher or
 * lower, for what passes between the two.
 */
export function stormLiveSounds() {
  const own = stormSounds();
  const attack = attackSounds();
  return {
    run: (state: StormState, running: boolean) => own.frame(state, running),
    // What is sent, taken off and on its way sounds as it does in every live game with an attack.
    sent: attack.send,
    off: attack.cancel,
    coming: attack.coming,
    marked: () => sfx("storm.warn", "arc_retro_blip", 0.7, 1.2),
    strikes: () => sfx("storm.bolt", "arc_retro_hit", 0.8, 1.15),
    hitThem() {
      sfx("storm.hit", "arc_lose_life", 0.6, 1.3);
      cardFeel();
    },
  };
}

/**
 * Charge & Bank (Joulz, 18 Dec 2026; docs/sound-cues/chargebank.md): a counted
 * tap, a deposit (a clutch bank the big one, with a haptic), each warning light, a fizzle, the surge (a wipe with a
 * haptic when it took charge) and the buzzer. The library sound stands in for a slot with no file.
 */
export function chargebankSounds(): GameSounds<CbState> {
  let prev: CbState | null = null;
  return {
    frame(state, running) {
      beginFrame("chargebank", state);
      if (prev && state.tick > prev.tick && running) {
        if (state.taps > prev.taps) sfx("chargebank.charge", "arc_retro_blip", 0.35, 0.9 + Math.min(0.5, state.charge / 20_000), false, true);
        if (state.deposits > prev.deposits) {
          if (state.clutches > prev.clutches) {
            sfx("chargebank.clutch", "arc_retro_pickup", 0.95);
            feel("success");
          } else sfx("chargebank.bank", "arc_retro_coin", 0.8);
        }
        const now = cbPhase(state.cycles, state.ci, state.tick);
        const was = cbPhase(prev.cycles, prev.ci, prev.tick);
        // bankRev 2: the lights rise in pitch for a real surge and fall for a false alarm (the chevrons already say it).
        if (now.lit > was.lit) sfx("chargebank.light", "arc_retro_note", 0.55, state.rev >= 2 && !now.cycle?.surge ? 1.26 - now.lit * 0.12 : 0.9 + now.lit * 0.12, false, true);
        if (now.fizzledAgo !== null && was.fizzledAgo === null) sfx("chargebank.fizzle", "arc_retro_blip", 0.45, 0.6);
        if (state.surges > prev.surges) {
          if (state.wipes > prev.wipes) {
            sfx("chargebank.wipe", "arc_retro_explode", 0.85);
            feel("impact");
          } else sfx("chargebank.surge", "arc_retro_hit", 0.6);
        }
      }
      if (prev && state.ended !== 0 && prev.ended === 0) sfx("chargebank.buzzer", "arc_retro_pickup", 0.8, 0.8);
      prev = state;
    },
    stop() {
      prev = null;
    },
  };
}

/**
 * Charge & Bank, bankRev 4 (1 Jan 2027; docs/sound-cues/chargebank.md "The beat"). `answer` is called from the tap itself with the
 * state as that tap leaves it, so its sound and its touch never wait for a frame; `frame` says whatever no tap brought (a
 * beat gone by, a surge not caught) and keeps the beat, the lights and the climb. The beat is the round's music, so the bed
 * goes quiet under it.
 */
export function chargebank4Sounds(hand: Cb4Hand): GameSounds<CbState> & { answer: (state: Cb4State) => void } {
  let prev: Cb4State | null = null;
  let heard = 0;
  let sent = -1;
  let climbing = -1;
  const answer = (s: Cb4State): void => {
    if (s.says === heard) return;
    heard = s.says;
    switch (s.say) {
      case CB4_PERFECT:
      case CB4_GOOD:
        beatHit(cb4MultOf(s.notch, s.tune), s.say === CB4_PERFECT, s.upU === s.sayU);
        feel(s.upU === s.sayU ? "go" : "tick");
        break;
      case CB4_EARLY:
      case CB4_GONE:
      case CB4_LATE:
        beatMiss();
        break;
      case CB4_BANKED: {
        surgeHush();
        const late = s.lastBankClutch === 1;
        if (late) sfx("chargebank.clutch", "arc_retro_pickup", 0.95);
        else sfx("chargebank.bank", "arc_retro_coin", 0.8);
        feel(late ? "success" : "go");
        break;
      }
      case CB4_CAUGHT:
        surgeHush();
        sfx("chargebank.clutch", "arc_retro_pickup", 1);
        sfx("chargebank.surge", "arc_retro_hit", 0.7, 1, true);
        catchBoom();
        feel("success");
        break;
      case CB4_WIPE_EARLY:
      case CB4_WIPE_LATE:
      case CB4_WIPE_NONE:
        surgeHush();
        sfx("chargebank.wipe", "arc_retro_explode", 0.9);
        feel("impact");
        break;
    }
  };
  const quietAll = (): void => {
    beatDrop();
    surgeHush();
    sent = -1;
    climbing = -1;
  };
  return {
    answer,
    frame(state, running) {
      beginFrame("chargebank", state);
      if (!isCb4(state)) return;
      hand.see(running ? state : null);
      if (!running || state.ended) {
        if (prev && state.ended !== 0 && prev.ended === 0) sfx("chargebank.buzzer", "arc_retro_pickup", 0.8, 0.8);
        quietAll();
        setRoundBed(1);
        prev = state;
        return;
      }
      setRoundBed(0);
      const s = hand.ahead(state);
      const now = cb4FrameNow();
      if (!prev || state.tick < prev.tick) heard = s.says;
      else {
        answer(s);
        const lit = cbPhase(state.cycles, state.ci, state.tick);
        const was = cbPhase(prev.cycles, prev.ci, prev.tick);
        // The lights rise in pitch for a real surge and fall for a false alarm (the chevrons already say it).
        if (lit.lit > was.lit) sfx("chargebank.light", "arc_retro_note", 0.55, lit.cycle?.surge ? 0.9 + lit.lit * 0.12 : 1.26 - lit.lit * 0.12, false, true);
        if (lit.fizzledAgo !== null && was.fizzledAgo === null) sfx("chargebank.fizzle", "arc_retro_blip", 0.45, 0.6);
        // A surge through an empty dial takes nothing.
        if (state.surges > prev.surges && state.wipes === prev.wipes && state.catches === prev.catches) sfx("chargebank.surge", "arc_retro_hit", 0.5);
      }
      // The next beat, put on the audio clock just ahead of time. One called off before it fell is taken back; one tapped a little early still falls.
      if (sent >= 0 && s.beatU !== sent && s.prevU !== sent && s.beatU !== s.prevU) {
        beatDrop();
        sent = -1;
      }
      if (s.beatU >= 0 && s.beatU !== sent) {
        const ms = hand.msTo(state, s.beatU, now);
        if (ms !== null && beatPulse(ms, cb4MultOf(s.notch, s.tune))) sent = s.beatU;
      }
      // The bolts away with something to take: the climb to their meeting.
      const bolts = s.charge > 0 ? cb4Running(s, state.tick * CB4_UNIT) : null;
      if (bolts && climbing !== s.ci) {
        const ms = hand.msTo(state, bolts.end * CB4_UNIT, now);
        if (ms !== null) {
          climbing = s.ci;
          surgeClimb(ms);
        }
      }
      prev = state;
    },
    stop() {
      hand.see(null);
      quietAll();
      setRoundBed(1);
      prev = null;
      heard = 0;
    },
  };
}

/**
 * Ringer (Alley Roll; library sounds until Joe's recordings, docs/sound-cues/blockfall-alleyroll.md): the roll, the
 * rumble up the lane (a loop), off the ramp, the ball dropping into a cup, a 100 pocket and the gold cup (each with a
 * haptic), the gutter, and the roll streak's chime when a ball keeps it going.
 */
export function alleyRollSounds(): GameSounds<ArState> {
  let prev: ArState | null = null;
  return {
    frame(state, running) {
      beginFrame("alleyroll", state);
      loopCue("alleyroll.rolling", running && state.phase === AR_ROLL, SURFACE_VOLUME);
      if (prev && state.tick > prev.tick) {
        if (state.phase === AR_ROLL && prev.phase !== AR_ROLL) sfx("alleyroll.roll", "arc_wood_knock", 0.8);
        if (state.phase === AR_FLY && prev.phase === AR_ROLL) sfx("alleyroll.ramp", "arc_wood_knock", 0.6, 1.3);
        if (state.phase === AR_SHOW && prev.phase === AR_FLY) {
          const pts = state.balls[state.balls.length - 1]?.points ?? 0;
          const before = state.balls[state.balls.length - 2]?.points ?? -1;
          const at = arBoardPoints(state.rev, state.rev >= ALLEYROLL_REV_RINGER ? AR2_STREAK_AT : AR_STREAK_AT);
          if (pts === (state.rev >= ALLEYROLL_REV_SUM ? arBoardPoints(state.rev, AR3_CALLED_POINTS) : AR2_GOLD_POINTS)) {
            sfx("alleyroll.goldCup", "arc_fair_bell", 0.9);
            feel("success");
          } else if (pts === arBoardPoints(state.rev, AR_POCKET_POINTS)) {
            sfx("alleyroll.pocket", "arc_fair_sting", 0.9);
            feel("success");
          } else if (pts > 0) sfx("alleyroll.ring", "arc_fair_bucket", 0.8);
          else sfx("alleyroll.gutter", "arc_fair_thud", 0.7);
          if (pts >= at && before >= at) sfx("alleyroll.streak", "combo", 0.6, 1, true);
        }
      }
      prev = state;
    },
    stop: () => loopCue("alleyroll.rolling", false),
  };
}

/* Pyramid, Golf Solitaire and Muggins (1 Nov 2026): the existing card and tile recordings (manifest slots of their own,
   files shared); Undo and Reset as Mahjong's (tick, zap). */

/** Pyramid: a card chosen, a pair of 13, a King alone, a stock card turned, the waste turned back, a refused tap, the clear. */
export function pyramidSounds(): GameSounds<PyState> {
  let prev: PyState | null = null;
  let chain = 0;
  let lastPairAt = -1e9;
  const finish = plaqueFinish("pyramid");
  return {
    frame(state) {
      beginFrame("pyramid", state);
      finish(pyramidShowsFinish(state));
      if (prev && state.tick > prev.tick) {
        levelCues(state, prev, state.lastTick, pyDeadEnd(state) !== null, pyDeadEnd(prev) !== null);
        if (prev.tick === 0) effectCue("pyramid.shuffle");
        if (state.pairs > prev.pairs) {
          // The pair flies off (stage 2), a step higher for each pair in a quick chain.
          const now = typeof performance !== "undefined" ? performance.now() : 0;
          chain = now - lastPairAt < 1600 ? Math.min(7, chain + 1) : 0;
          lastPairAt = now;
          overCue("pyramid.pairFly", () => sfx("pyramid.pair", "correct", 0.8, 2 ** (chain / 12)), 2 ** (chain / 12));
          cardFeel();
        }
        else if (state.kings > prev.kings) { overCue("pyramid.kingFlourish", () => sfx("pyramid.king", "place", 0.8)); cardFeel(); }
        // A refused pair moves the selection too; it plays only its refusal (one sound, 15 Nov 2026).
        else if (state.sel >= 0 && state.sel !== prev.sel && state.rejects === prev.rejects) effectCue("pyramid.select");
        // The light touch on picking a card (a pair and a King feel theirs above).
        if (state.pairs === prev.pairs && state.kings === prev.kings && state.sel >= 0 && state.sel !== prev.sel && state.rejects === prev.rejects) cardFeel();
        if (state.draws > prev.draws) sfx("pyramid.deal", "move", 0.8);
        if (state.pass > prev.pass) effectCue("pyramid.turn");
        if (state.rejects > prev.rejects) overCue("pyramid.wrongPair", () => sfx("pyramid.invalid", "wrong", 0.5));
        if (state.pairs + state.kings > prev.pairs + prev.kings && state.removed < 28) effectCue("pyramid.uncover", 120);
        if (state.undos > prev.undos) ownCue("pyramid.undo", "tick", 0.6);
        if (state.resets > prev.resets) ownCue("pyramid.reset", "shared.celebrate.zap", 0.6);
        if (state.ended === 1 && prev.ended === 0) overCue("pyramid.outline", () => sfx("pyramid.clear", "complete"));
      }
      prev = state;
    },
    stop() {
      prev = null;
    },
  };
}

/** Golf Solitaire: a card played (rising a semitone a card in the run), a draw, a run of five, a refused tap, the clear. */
export function golfSolSounds(): GameSounds<GsState> {
  let prev: GsState | null = null;
  return {
    frame(state) {
      beginFrame("golfsol", state);
      if (prev && state.tick > prev.tick) {
        if (prev.tick === 0) effectCue("golfsol.shuffle");
        if (state.plays > prev.plays) sfx("golfsol.play", "place", 0.8, 2 ** (Math.min(12, Math.max(0, state.run - 1)) / 12), false, true);
        if (state.draws > prev.draws) sfx("golfsol.deal", "move", 0.8);
        if (state.runs > prev.runs) sfx("golfsol.run", "correct", 0.7);
        if (state.rejects > prev.rejects) sfx("golfsol.invalid", "wrong", 0.5);
        if (state.undos > prev.undos) playCueSlot("tick", 0.6);
        if (state.resets > prev.resets) playCueSlot("shared.celebrate.zap", 0.6);
        if (state.ended === 1 && prev.ended === 0) sfx("golfsol.clear", "complete");
      }
      prev = state;
    },
    stop() {
      prev = null;
    },
  };
}

/** Rummy Rush: the shuffle, a draw, a discard (a meld chime when it lifts the melded count), a refused tap, going
 * out (RUMMY!) and the buzzer or an empty stock. */
export function rummySounds(): GameSounds<RummyState> {
  let prev: RummyState | null = null;
  let melded = 0;
  return {
    frame(state) {
      beginFrame("rummy", state);
      if (prev && state.tick > prev.tick) {
        if (prev.tick === 0) effectCue("rummy.shuffle");
        if (state.stockPos > prev.stockPos || state.pileDraws > prev.pileDraws) sfx("rummy.draw", "move", 0.8);
        if (state.turns > prev.turns) {
          const now = state.ended === 1 ? 7 : rummyArrange(state.rest).melded;
          if (now > melded && state.ended !== 1) sfx("rummy.meld", "correct", 0.7);
          else sfx("rummy.discard", "place", 0.8);
          melded = now;
        }
        if (state.rejects > prev.rejects) sfx("rummy.invalid", "wrong", 0.5);
        if (state.ended === 1 && prev.ended === 0) sfx("rummy.out", "complete");
        if (state.ended > 1 && prev.ended === 0) sfx("rummy.buzzer", "wrong", 0.6);
      } else if (!prev) melded = rummyArrange(state.rest).melded;
      prev = state;
    },
    stop() {
      prev = null;
      melded = 0;
    },
  };
}

/** Muggins: a tile laid, a scoring play (15 or 20 the big one), a draw, a refused play, the hand cleared. */
export function mugginsSounds(): GameSounds<MgState> {
  let prev: MgState | null = null;
  return {
    frame(state) {
      beginFrame("muggins", state);
      if (prev && state.tick > prev.tick) {
        if (prev.tick === 0) effectCue("muggins.shuffle");
        if (state.plays > prev.plays) {
          if (state.lastScore >= MG_BIG_AT) sfx("muggins.big", "correct", 0.8);
          else if (state.lastScore > 0) sfx("muggins.score", "correct", 0.8);
          else sfx("muggins.place", "place", 0.8);
        }
        if (state.draws > prev.draws) sfx("muggins.draw", "move", 0.7);
        if (state.rejects > prev.rejects) sfx("muggins.invalid", "wrong", 0.5);
        if (state.undos > prev.undos) playCueSlot("tick", 0.6);
        if (state.resets > prev.resets) playCueSlot("shared.celebrate.zap", 0.6);
        if (state.ended === 1 && prev.ended === 0) sfx("muggins.clear", "complete");
      }
      prev = state;
    },
    stop() {
      prev = null;
    },
  };
}

/**
 * Gemstone (the Strategy overhaul, 15 Nov 2026): a light success haptic on a cascade (a swap whose clear set off a
 * second match by itself). The stage calls it each sim step with the state before and after.
 */
export function matchupCascadeFeel(prev: { cascades?: number }, state: { cascades?: number }): void {
  if ((state.cascades ?? 0) > (prev.cascades ?? 0)) feel("success");
}

/** Night Shift: a soft step a tile, the gold (shiftRev 1: the battery; the same cue), the exit unlocking, being spotted, a floor cleared, the clean finish
 *  and the buzzer. Display and sound only: it reads the sim's state, never writes it. */
export function nightshiftSounds(): GameSounds<NsState> {
  let prev: NsState | null = null;
  return {
    frame(state) {
      beginFrame("nightshift", state);
      if (prev && state.tick > prev.tick) {
        if (state.steps > prev.steps && state.seen === prev.seen && state.fi === prev.fi) sfx("nightshift.step", "move", 0.35);
        if (state.battery && !prev.battery) {
          sfx("nightshift.battery", "correct", 0.8);
          effectCue("nightshift.unlock");
        }
        if (state.seen > prev.seen) sfx("nightshift.spotted", "wrong", 0.6);
        if (state.fi > prev.fi && state.fi < NS_FLOORS) sfx("nightshift.floor", "correct", 0.8);
        if (state.ended && !prev.ended) {
          if (state.fi >= NS_FLOORS) sfx("nightshift.clear", "complete");
          else sfx("nightshift.buzzer", "wrong", 0.6);
        }
      }
      prev = state;
    },
    stop() {
      prev = null;
    },
  };
}

/**
 * Downhill (Sports, Dec 2026): a clean gate, a missed one, a pole, a gold flag, the fence's scrape, the pole push (full
 * or half) and the tuck, the snow's hiss while he carves, and the finish (applause under par) or the lights going out at
 * the buzzer. Every slot plays a library stand-in until Joe's recordings (manifest.ts "Downhill"). On the race (downhillRev 5) a pole is a
 * knock he wants, the push lands with weight, and the skid, the fall and the landing have their own.
 */
export function downhillSounds(): GameSounds<DownhillState> {
  let prev: DownhillState | null = null;
  return {
    frame(state, running) {
      beginFrame("downhill", state);
      const q = state.ski;
      const carving = running && !state.ended && (q ? !q.air && !q.hold && Math.abs(q.edge) > 900 && q.v > 6 * DR_MS : Math.abs(state.vx) > DH_FLAT_VX * 2);
      loopCue("downhill.carve", carving, SURFACE_VOLUME);
      if (prev && state.tick > prev.tick) {
        for (const p of state.pops) {
          if (p.t <= prev.tick) continue;
          // Haptics (Dec 2026): a missed gate and the buzzer err, a pole or the fence knocks, gold succeeds, a perfect
          // push ticks, and the finish succeeds (celebrates under par).
          if (q && p.k === 3) { effectCue("downhill.pole", 80); effectCue("downhill.gate", 60); feel("tick"); }
          else if (q && p.k === 7) { effectCue("downhill.push"); feel("impact"); }
          else if (q && p.k === 8) { effectCue("downhill.halfPush"); feel("tick"); }
          else if (p.k === 13) { effectCue("downhill.fall"); feel("error"); }
          else if (p.k === 16) { effectCue("downhill.land", 200); feel("impact"); }
          else if (p.k === 17) effectCue("downhill.tuck", 200);
          else if (p.k === 18) effectCue("downhill.skid", 250);
          else if (p.k === 1) effectCue("downhill.gate", 60);
          else if (p.k === 2) { effectCue("downhill.miss", 120); feel("error"); }
          else if (p.k === 3) { effectCue("downhill.pole", 80); feel("impact"); }
          else if (p.k === 4) { effectCue("downhill.gold", 60); feel("success"); }
          else if (p.k === 5) { effectCue("downhill.fence", 400); feel("impact"); }
          else if (p.k === 7) { effectCue("downhill.push"); feel("tick"); }
          else if (p.k === 8) effectCue("downhill.halfPush");
          else if (p.k === 11) effectCue("downhill.tuck", 300);
        }
        if (state.ended && !prev.ended) {
          if (state.ended === 1) {
            effectCue("downhill.finish");
            if (downhillTime(state) <= state.plan.par) { effectCue("downhill.underPar"); feel("celebrate"); }
            else feel("success");
          } else { effectCue("downhill.lightsOut"); feel("error"); }
        }
      }
      prev = state;
    },
    stop() {
      loopCue("downhill.carve", false);
      loopCue("slipstream.wind", false);
      prev = null;
    },
  };
}
/** The furthest rival's distance at a tick (the race leader among the rivals; display only). */
function slipstreamLeader(state: SlipstreamState, tick: number): number {
  let best = 0;
  for (let i = 0; i < SS_RIVALS; i++) best = Math.max(best, rivalAt(state.rivals, i, tick).pos);
  return best;
}

/**
 * Slipstream (Sports, Dec 2026): into a slipstream, a pass (a slingshot rings), being passed, out of energy, the climb,
 * the swoop (perfect, good or mistimed), the cover, the bell as the leader starts the last lap, the wind while you
 * sprint, and the finish (applause for a win, the crowd's groan otherwise). Every slot plays a library stand-in until
 * Joe's recordings (manifest.ts "Slipstream").
 */
export function slipstreamSounds(): GameSounds<SlipstreamState> {
  let prev: SlipstreamState | null = null;
  return {
    frame(state, running) {
      beginFrame("slipstream", state);
      loopCue("slipstream.wind", running && !state.ended && state.sprint === 1 && state.energy > 0, SURFACE_VOLUME);
      if (prev && state.tick > prev.tick) {
        for (const p of state.pops) {
          if (p.t <= prev.tick) continue;
          // Haptics (Dec 2026): a slingshot succeeds, a perfect swoop and a cover tick, running out of energy errs, and
          // the finish celebrates a win (succeeds otherwise).
          if (p.k === 1) effectCue("slipstream.pass", 120);
          else if (p.k === 2) { effectCue("slipstream.slingshot", 120); feel("success"); }
          else if (p.k === 3) effectCue("slipstream.draftIn", 600);
          else if (p.k === 4) effectCue("slipstream.passedBy", 200);
          else if (p.k === 6) { effectCue("slipstream.empty", 600); feel("error"); }
          else if (p.k === 7) { effectCue("slipstream.perfectSwoop"); feel("tick"); }
          else if (p.k === 8) effectCue("slipstream.swoop");
          else if (p.k === 9) { effectCue("slipstream.cover"); feel("tick"); }
          else if (p.k === 10) effectCue("slipstream.missDive");
          else if (p.k === 11) effectCue("slipstream.climb", 300);
        }
        if (slipstreamLeader(state, state.tick) >= 2 * SS_LAP && slipstreamLeader(prev, prev.tick) < 2 * SS_LAP) effectCue("slipstream.bell");
        if (state.ended && !prev.ended) {
          if (state.ended === 1) effectCue("slipstream.finish");
          const won = state.ended === 1 && slipstreamPlace(state) === 1;
          effectCue(won ? "slipstream.win" : "slipstream.loss");
          if (won) feel("celebrate");
          else if (state.ended === 1) feel("success");
        }
      }
      prev = state;
    },
    stop() {
      loopCue("downhill.carve", false);
      loopCue("slipstream.wind", false);
      prev = null;
    },
  };
}

/** circuitRev 3 (1 Jan 2027): a terminal, a split and a loop closing have slots of their own; each thing that happened says so once. */
function circuit3Sounds(s: C3State, from: number): void {
  for (const e of s.events) {
    if (e.t <= from) continue;
    if (e.kind === "tile") {
      // The pitch climbs with the Overdrive hold, as its worth does.
      if (e.worth > 0) sfx("circuit.fresh", "arc_retro_coin", e.od ? 0.5 : 0.4, 1 + Math.min(0.5, (e.od ? s.held : 0) / 24), false, true);
    } else if (e.kind === "gold") sfx("circuit.gold", "arc_retro_pickup", 0.8, 1.1);
    else if (e.kind === "arm") sfx("circuit.armed", "arc_retro_blip", 0.7, 1.5);
    else if (e.kind === "split") sfx("circuit.split", "arc_laser_beam", 0.6, 1.4);
    else if (e.kind === "loop") {
      sfx("circuit.loop", "arc_fair_sting", 0.9, 1 + Math.min(0.3, e.worth / 100));
      feel("success");
    } else if (e.kind === "turn" || e.kind === "aim") sfx("circuit.turn", "arc_retro_blip", 0.4);
    else if (e.kind === "early" || e.kind === "locked") sfx("circuit.refused", "arc_retro_hit", 0.35, 0.7);
    else if (e.kind === "go") sfx("circuit.launch", "arc_retro_note", 0.55);
    else if (e.kind === "burn" && s.ended !== 2) {
      sfx("circuit.burn", "arc_lose_life", 0.85);
      feel("impact");
    }
  }
}

/**
 * Circuit Duel (Joulz, 18 Dec 2026; library sounds until Joe's recordings, docs/sound-cues/circuit.md): a tile turned, a
 * turn refused, the pulse running a fresh tile, overdrive on (a loop while held with a pulse running), a burn-out (with
 * a haptic), the pulse released from a source, and the run's end. Every slot is silent until it has a file; the
 * library sound stands in.
 */
export function circuitSounds(): GameSounds<CtState> {
  let prev: CtState | null = null;
  return {
    frame(state, running) {
      beginFrame("circuit", state);
      loopCue("circuit.overdrive", running && state.od === 1 && state.pulse !== null);
      if (isC3(state)) {
        if (prev && state.tick > prev.tick && running) circuit3Sounds(state, prev.tick);
      } else if (prev && state.tick > prev.tick && running) {
        const turned = state.turned.some((t, i) => t !== prev!.turned[i]);
        if (turned) sfx("circuit.turn", "arc_retro_blip", 0.4);
        if (state.refused > prev.refused) sfx("circuit.refused", "arc_retro_hit", 0.35, 0.7);
        if (state.fresh > prev.fresh) sfx("circuit.fresh", "arc_retro_coin", 0.45, 1 + Math.min(0.5, state.streak / 48), false, true);
        if (state.burns > prev.burns && state.ended !== 2) {
          sfx("circuit.burn", "arc_lose_life", 0.85);
          feel("impact");
        }
        if (state.pulse && !prev.pulse) sfx("circuit.launch", "arc_retro_note", 0.55);
      }
      if (prev && state.ended !== 0 && prev.ended === 0) {
        if (state.ended === 2) {
          sfx("circuit.dead", "arc_retro_explode", 0.9);
          feel("impact");
        } else sfx("circuit.stillLive", "arc_retro_pickup", 0.9);
      }
      prev = state;
    },
    stop() {
      prev = null;
      stopCueLoop("circuit.overdrive");
    },
  };
}

/**
 * Puck Rush (Joe's sounds since 27 Dec 2026, a library sound where a slot has none): the shot, a rail bank, the
 * keeper's save (a haptic), a goal (a haptic), the beat-the-read sting on top, the buzzer's miss, and the finish.
 */
export function puckRushSounds(): GameSounds<PrState> {
  let prev: PrState | null = null;
  const finish = plaqueFinish("puckrush");
  return {
    frame(state, running) {
      beginFrame("puckrush", state);
      finish(state.ended === 1);
      loopCue("puckrush.glide", running && state.phase === PR_LIVE, SURFACE_VOLUME);
      if (prev && state.tick > prev.tick) {
        // puckRev 3: every knock of the stick on the puck, as loud as it was hard (a full strike changes its speed by 0.15 a tick).
        if (state.rev >= PUCKRUSH_REV_STICK) {
          const hard = Math.min(1, (state.hitV ?? 0) / PR3_TRIAL.puckMax);
          if ((state.hits ?? 0) > (prev.hits ?? 0) && hard > 0.05) sfx("puckrush.shot", "arc_wood_knock", 0.25 + 0.65 * hard, 1 + 0.2 * hard, true, true);
        } else if (state.shots > prev.shots) sfx("puckrush.shot", "arc_wood_knock", 0.9, 1.2);
        if (state.rails > prev.rails && state.phase === PR_LIVE) sfx("puckrush.rail", "arc_bounce", 0.7, 1.1, true);
        if (state.saves > prev.saves) {
          sfx("puckrush.save", "arc_clank", 0.85);
          feel("impact");
        }
        if (state.goals > prev.goals) {
          sfx("puckrush.goal", "arc_fair_sting", 0.95);
          if (state.beats > prev.beats) sfx("puckrush.beat", "combo", 0.7, 1, true);
          feel("success");
        }
        if (state.ended === 2 && prev.ended !== 2) sfx("puckrush.buzzer", "arc_fair_thud", 0.8);
      }
      prev = state;
    },
    stop: () => loopCue("puckrush.glide", false),
  };
}

/* Pyramid, Golf Solitaire and Muggins (1 Nov 2026): the existing card and tile recordings (manifest slots of their own,
   files shared); Undo and Reset as Mahjong's (tick, zap). */

/**
 * Vertigo (Joe's sounds since 27 Dec 2026, a library sound where a slot has none): the hum while flying, a hop,
 * a landing, a gem, a boost cell paid, a boost fired, the drop over the edge (a haptic), and the gate's finish.
 */
export function vertigoSounds(): GameSounds<VgState> {
  let prev: VgState | null = null;
  const finish = plaqueFinish("vertigo");
  return {
    frame(state, running) {
      beginFrame("vertigo", state);
      finish(state.ended === 1);
      loopCue("vertigo.hum", running && state.phase === VG_RUN && !state.ended, SURFACE_VOLUME);
      if (prev && state.tick > prev.tick) {
        if (state.hops > prev.hops) sfx("vertigo.hop", "arc_hover_tap", 0.8, 1.2);
        if (prev.air > 0 && state.air === 0 && state.phase === VG_RUN) sfx("vertigo.land", "arc_wood_knock", 0.6, 1.1, true);
        if (state.gems > prev.gems) sfx("vertigo.gem", "arc_pickup", 0.8, 1.1, true);
        if (state.cells > prev.cells) sfx("vertigo.cell", "combo", 0.7);
        if (state.boosts > prev.boosts) {
          sfx("vertigo.boost", "arc_thruster", 0.85);
          feel("success");
        }
        if (state.phase === VG_FALL && prev.phase !== VG_FALL) {
          sfx("vertigo.fall", "arc_fair_thud", 0.85);
          feel("impact");
        }
      }
      prev = state;
    },
    stop: () => loopCue("vertigo.hum", false),
  };
}

/**
 * Vertigo's rolling race (vertigoRev 4): the hum rises and falls with the ball's speed, so its weight is heard; each thing the
 * ball does has its own sound. A kerb shot and a fall are also felt.
 */
export function vertigoRollSounds(): GameSounds<VrState> {
  let prev: VrState | null = null;
  const finish = plaqueFinish("vertigo"), E = VR_EV;
  return {
    frame(state, running) {
      beginFrame("vertigo", state);
      finish(state.ended === 1);
      const rolls = running && state.phase === 1 && !state.ended && !state.air;
      loopCue("vertigo.hum", rolls, SURFACE_VOLUME);
      if (rolls) setCueLoopRate("vertigo.hum", 0.62 + Math.min(9, (state.v * 60) / VR_U) * 0.09);
      if (prev && state.tick > prev.tick && !state.ended) {
        if (state.hops > prev.hops) sfx("vertigo.hop", "arc_hover_tap", 0.8, 1.2);
        if (state.spins > prev.spins) sfx("vertigo.spin", "arc_hover_tap", 0.6, 1.7, true);
        if (state.shots > prev.shots) {
          sfx("vertigo.shot", "arc_bounce", 0.95, 1.15);
          feel("success");
        }
        if (state.bites > prev.bites) sfx("vertigo.bite", "arc_clank", 0.6, 0.8);
        else if (state.hooks > prev.hooks) sfx("vertigo.hook", "arc_bounce", 0.6, 1.3);
        else if (state.runs > prev.runs) sfx("vertigo.run", "combo", 0.8, 1.1);
        else if (prev.air === 1 && state.air === 0 && state.phase === 1) sfx("vertigo.land", "arc_wood_knock", 0.6, 1.1, true);
        if (state.evT > prev.evT) {
          if (state.ev === E.square) sfx("vertigo.square", "arc_wood_knock", 0.9, 0.7);
          else if (state.ev === E.strip) sfx("vertigo.boost", "arc_thruster", 0.85);
        }
        if (state.falls > prev.falls) {
          sfx("vertigo.fall", "arc_fair_thud", 0.85);
          feel("impact");
        }
      }
      prev = state;
    },
    stop: () => loopCue("vertigo.hum", false),
  };
}

/* Pyramid, Golf Solitaire and Muggins (1 Nov 2026): the existing card and tile recordings (manifest slots of their own,
   files shared); Undo and Reset as Mahjong's (tick, zap). */

/**
 * Swish's comeback (binRev 10): the same boardwalk cues on its own phases (swish10.ts): the throw, a knock on each
 * bank, the bucket, the bell for all ten, the rim and a miss.
 */
export function swish10Sounds(): GameSounds<BinTossState> {
  let prev: SwState | null = null;
  const perfect = fairPerfect("bintoss.perfect");
  return {
    frame(raw, running) {
      const state = raw as SwState;
      beginFrame("bintoss", raw);
      ambienceCue("bintoss.ambience", running);
      if (prev && state.tick > prev.tick) {
        if (state.baskets > prev.baskets) {
          sfx("bintoss.basket", "arc_fair_bucket");
          if (state.baskets === SW_THROWS) sfx("bintoss.allBaskets", "arc_fair_bell");
        } else if (state.resolved > prev.resolved) sfx("bintoss.missBounce", "arc_bounce", 0.7);
        if (state.wobbleTick !== prev.wobbleTick && state.wobbleTick > 0 && state.phase === SW_FLY) sfx("bintoss.wobble", "arc_bounce", 0.7, 1, true);
        if ((state.ball?.order.length ?? 0) > (prev.ball?.order.length ?? 0) && state.phase === SW_FLY) effectCue("bintoss.spinnerKnock", 100);
        if (prev.phase === SW_READY && state.phase === SW_FLY) effectCue("bintoss.throw");
        // binRev 11 has no all-ten award: its flourish is the full 200.
        perfect((state.rev ?? 0) >= BINTOSS_REV_ROUTE ? sw11Points(state) >= SW11_FULL : state.baskets === SW_THROWS);
      }
      prev = state;
    },
    stop: () => stopCueLoop("bintoss.ambience"),
  };
}

/** Flightpath bullRev 10 (the comeback): the bow's release, the thud in the boss, a bell for a ten, the X's chime. */
export function flight10Sounds(): GameSounds<BullseyeState> {
  let prev: FpState | null = null;
  const perfect = fairPerfect("bullseye.perfect");
  return {
    frame(raw, running) {
      const state = raw as unknown as FpState;
      beginFrame("bullseye", raw);
      ambienceCue("bullseye.ambience", running);
      if (prev && state.tick > prev.tick) {
        if (prev.phase !== FP_FLY && state.phase === FP_FLY) effectCue("bullseye.dartThrow");
        if (state.arrows.length > prev.arrows.length) {
          const a = state.arrows[state.arrows.length - 1]!;
          sfx("bullseye.thud", "arc_fair_thud");
          if (a.x10) effectCue("bullseye.innerBull");
          else if (a.ring === 10) sfx("bullseye.bull", "arc_fair_bell");
        }
        perfect(state.arrows.length === FP_ARROWS && state.arrows.every((a) => a.x10 === 1));
      }
      prev = state;
    },
    stop: () => stopCueLoop("bullseye.ambience"),
  };
}

/**
 * Swerve's comeback (swerveRev 2): bolts, breaks and splits, shards collected, the near miss, the Lance, a shield lost
 * and the finishes. Every cue falls back to a shared arcade sound until it has its own file.
 */
export function swerve2Sounds(): GameSounds<SvState> {
  let prev: SvState | null = null;
  return {
    frame(state) {
      beginFrame("swerve", state);
      if (prev && state.tick > prev.tick) {
        // swerveRev 5's gun never stops: its shots sit under everything else, so the Lance and the near misses are heard.
        const auto = state.rev >= SWERVE_REV_AUTO;
        if (auto ? state.cool > prev.cool : state.bolts.length > prev.bolts.length) sfx("swerve.fire", "arc_blaster", auto ? 0.2 : 0.5, 1, true);
        if (state.lances > prev.lances) sfx("swerve.lanceFire", "arc_laser_beam");
        else if ((state.blasts ?? 0) > (prev.blasts ?? 0)) sfx("swerve.split", "arc_retro_explode");
        else if (state.lastSplit && state.lastSplit.tick !== prev.lastSplit?.tick) sfx("swerve.split", "arc_retro_explode", 0.8);
        else if (state.clouds.length > prev.clouds.length) sfx("swerve.break", "arc_shape_pop", 0.7, 1, true);
        if (state.shards > prev.shards) sfx("swerve.shards", "arc_pickup", 0.6, 1, true);
        if (state.near > prev.near) sfx("swerve.nearMiss", "arc_thruster", 0.7);
        if (state.hits > prev.hits) {
          if (state.ended === 2) sfx("swerve.hullBreached", "arc_crash");
          else sfx("swerve.shieldHit", "arc_clank");
        }
        if (state.ended === 1 && prev.ended === 0 && state.hits === 0) sfx("swerve.cleanRun", "arc_fair_sting");
      }
      prev = state;
    },
    stop: () => {},
  };
}

/**
 * Swerve's race (swerveRev 6): the engine's hum while it burns, the flip and burn, a roll and a flip and what each earned, a
 * pass close to rock, the boost, a hit and the way back, and the line. New slots (docs/sound-cues/README.md) play a shared
 * arcade sound until Joe's recordings.
 */
export function swerveRaceSounds(): GameSounds<SvrState> {
  let prev: SvrState | null = null;
  const quietAll = (): void => { loopCue("swerve.engine", false); loopCue("swerve.boosting", false); };
  return {
    frame(state, running) {
      beginFrame("swerve", state);
      const flying = running && !state.done && !state.holdT;
      const burning = flying && state.engine === 1;
      loopCue("swerve.engine", burning, 0.24);
      // The note climbs with the speed, and dips as a burn throws the ship round.
      if (burning) setCueLoopRate("swerve.engine", Math.min(1.4, 0.72 + (state.speed * 60) / 65536 / 150 + (state.boostT ? 0.12 : 0) - (state.burn ? 0.1 : 0)));
      loopCue("swerve.boosting", flying && state.boostT > 0, 0.3);
      if (prev && state.tick > prev.tick) {
        if (state.crashes > prev.crashes) {
          sfx("swerve.crash", "arc_crash");
          feel("impact");
        } else if (state.done && !prev.done) {
          sfx("swerve.line", "arc_fair_sting");
          feel("celebrate");
        } else {
          if (state.burns > prev.burns) sfx("swerve.burn", "arc_thruster", 0.6, 0.85, true);
          if (state.boosts > prev.boosts) sfx("swerve.boost", "arc_laser_beam", 0.6);
          if (state.rolls > prev.rolls) sfx("swerve.rollPaid", "arc_pickup", 0.6, 1, true);
          else if (state.flips > prev.flips) sfx("swerve.flipPaid", "arc_pickup", 0.7, 0.85, true);
          else if (state.rollT > 0 && !prev.rollT) sfx("swerve.roll", "arc_thruster", 0.35, 1.2, true);
          else if (state.flipT > 0 && !prev.flipT) sfx("swerve.flip", "arc_thruster", 0.4, 1, true);
          if (state.passes > prev.passes) sfx("swerve.pass", "arc_thruster", 0.35, 1, true);
          if (prev.holdT > 0 && !state.holdT) sfx("swerve.back", "arc_thruster", 0.4);
        }
      }
      prev = state;
    },
    stop() {
      quietAll();
      prev = null;
    },
  };
}

/**
 * Stampede (Action, 27 Dec 2026): the squad packing and fanning, a gate (a perfect split its own), a waiting man picked up,
 * men lost to a saw or a mob, the climb over a wall, and the end. Every slot is silent until Joe's recordings.
 */
export function stampedeSounds(): GameSounds<StState> {
  let prev: StState | null = null;
  return {
    frame(state) {
      beginFrame("stampede", state);
      if (prev && state.tick > prev.tick) {
        if (state.acted && prev.acted && state.held !== prev.held) effectCue(state.held ? "stampede.pack" : "stampede.fan", 120);
        if (state.passed > prev.passed) {
          effectCue("stampede.gate");
          feel("impact");
        }
        // The best split is known once the squad is past the saw or mob after the gate.
        if (state.gate && state.gate.pay >= 100 && !(prev.gate?.row === state.gate.row && prev.gate.pay >= 0)) {
          effectCue("stampede.perfect");
          feel("success");
        }
        if (state.men > prev.men) effectCue("stampede.men", 80);
        if (state.traps > prev.traps && state.clean === prev.clean) {
          effectCue(state.lostAt >= 0 && state.lost > 5 ? "stampede.mob" : "stampede.saw");
          feel("error");
        }
        if (state.climb && !prev.climb) effectCue("stampede.climb");
        if (state.ended && !prev.ended) {
          effectCue(state.ended === 1 ? "stampede.win" : "stampede.short");
          feel(state.ended === 1 ? "celebrate" : "error");
        }
      }
      prev = state;
    },
    stop() {
      prev = null;
    },
  };
}

/**
 * Gold Rush (Retro, Dec 2026): a dig, a gem into the pack, a rock starting to shake and landing, a prop going in, the TNT,
 * a beetle's bite, the way down to the next depth, and the finish (out by the ladder, or crushed / the lamp out). Every
 * slot plays a library stand-in until Joe's recordings (manifest.ts "Gold Rush"). goldrushRev 2 (the surface depot) plays
 * the same cues: the way-down cue as the depot banks, the crush for a lost vehicle, the prop's for a crate or a charge.
 */
export function goldrushSounds(): GameSounds<GoldrushState | Goldrush2State> {
  let prev: GoldrushState | Goldrush2State | null = null;
  return {
    frame(state, running) {
      beginFrame("goldrush", state);
      const shaking = running && !state.ended && ("gr2" in state ? state.loose : state.rocks).some((r) => r.st === 1);
      loopCue("goldrush.rumble", shaking, SURFACE_VOLUME);
      if (prev && state.tick > prev.tick) {
        for (const p of state.pops) {
          if (p.t <= prev.tick) continue;
          // Haptics: a gem succeeds, a rock landing or a blast knocks, a beetle's bite errs.
          if (p.k === 1) { effectCue("goldrush.gem", 60); feel("success"); }
          else if (p.k === 2) effectCue("goldrush.dig", 90);
          else if (p.k === 3) { effectCue("goldrush.rockLand", 120); feel("impact"); }
          else if (p.k === 4 || p.k === 12 || p.k === 13) effectCue("goldrush.prop");
          else if (p.k === 5) { effectCue("goldrush.tnt"); feel("impact"); }
          else if (p.k === 6 || ("gr2" in state && (p.k === 7 || p.k === 15))) { effectCue(p.k === 6 ? "goldrush.hurt" : "goldrush.crush", 200); feel("error"); }
          else if (p.k === 8) effectCue("goldrush.deeper");
          else if (p.k === 11) effectCue("goldrush.wobble", 300);
        }
        if (state.ended && !prev.ended) {
          if (state.ended === 1) { effectCue("goldrush.escape"); feel("celebrate"); }
          else { effectCue("why" in state && state.why === 1 ? "goldrush.crush" : "goldrush.lampOut"); feel("error"); }
        }
      }
      prev = state;
    },
    stop() {
      loopCue("goldrush.rumble", false);
      prev = null;
    },
  };
}

/** Fragile (27 Dec 2026): the flick, a globe turning gold, the ring, the glass; an observer of the sim's pops. */
export function fragileSounds(): GameSounds<FragileState> {
  let prev: FragileState | null = null;
  return {
    frame(state) {
      beginFrame("fragile", state);
      if (prev && state.tick > prev.tick) {
        for (const p of state.pops) {
          if (p.t <= prev.tick) continue;
          if (p.k === FR_POP.launch) effectCue("fragile.launch");
          else if (p.k === FR_POP.flick) effectCue("fragile.flick", 60);
          else if (p.k === FR_POP.full) effectCue("fragile.gold");
          else if (p.k === FR_POP.bank) {
            effectCue("fragile.bank");
            feel("success");
          } else if (p.k === FR_POP.rim) effectCue("fragile.rim", 120);
          else if (p.k === FR_POP.clink) effectCue("fragile.clink", 120);
          else if (p.k === FR_POP.crack) effectCue("fragile.crack");
          else if (p.k === FR_POP.smash) {
            effectCue("fragile.smash");
            feel("impact");
          } else if (p.k === FR_POP.fade) effectCue("fragile.fade");
        }
      }
      prev = state;
    },
    stop() {
      prev = null;
    },
  };
}

/** Bring It Down (27 Dec 2026): the charge, the topple, the landing, a home; an observer of the sim's pops. */
export function bringdownSounds(): GameSounds<BringdownState> {
  let prev: BringdownState | null = null;
  return {
    frame(state) {
      beginFrame("bringdown", state);
      if (prev && state.tick > prev.tick) {
        for (const p of state.pops) {
          if (p.t <= prev.tick) continue;
          if (p.k === BD_POP.charge) effectCue("bringdown.charge");
          else if (p.k === BD_POP.topple) effectCue("bringdown.topple");
          else if (p.k === BD_POP.far) effectCue("bringdown.far");
          else if (p.k === BD_POP.hit) effectCue("bringdown.hit", 80);
          else if (p.k === BD_POP.land) {
            effectCue("bringdown.land");
            feel("impact");
          } else if (p.k === BD_POP.settle) effectCue("bringdown.settle");
          else if (p.k === BD_POP.home) {
            effectCue("bringdown.home");
            feel("error");
          } else if (p.k === BD_POP.clang) effectCue("bringdown.clang");
          else if (p.k === BD_POP.clear) {
            effectCue("bringdown.clear");
            if (p.z === 1) feel("success");
          } else if (p.k === BD_POP.no) effectCue("bringdown.no", 200);
        }
      }
      prev = state;
    },
    stop() {
      prev = null;
    },
  };
}

/**
 * Swallow the Sun (Retro, 27 Dec 2026): each world eaten, a rumble while a bigger one is peeled, a skim made good, a tear,
 * and the end (the sun swallowed, or the hole gone). Library stand-ins until Joe's recordings (manifest.ts).
 */
export function swallowSounds(): GameSounds<SwallowState> {
  let prev: SwallowState | null = null;
  return {
    frame(state, running) {
      beginFrame("swallow", state);
      loopCue("swallow.peel", running && !state.ended && state.skimming >= 0, state.full ? SURFACE_VOLUME : SURFACE_VOLUME * 0.5);
      if (prev && state.tick > prev.tick) {
        for (const e of state.events) {
          if (e.t <= prev.tick) continue;
          if (e.k === "eat") effectCue("swallow.eat", 70);
          else if (e.k === "skim") effectCue("swallow.skim");
          else if (e.k === "tear" || e.k === "burn") { effectCue("swallow.tear", 200); feel("error"); }
          else if (e.k === "sun") { effectCue("swallow.sun"); feel("celebrate"); }
          else if (e.k === "gone") effectCue("swallow.gone");
        }
      }
      prev = state;
    },
    stop() {
      loopCue("swallow.peel", false);
      prev = null;
    },
  };
}

/**
 * Flail (Retro, 27 Dec 2026): the ball burning (a loop while it does), a wreck, a hit armour or a plate shrugs off, a twin
 * going down and getting up, a mine, a hit on the boss, a big swing, a shield lost, a new wave (and a cold ball lit again) and the end. Library
 * stand-ins until Joe's recordings (manifest.ts).
 * flailRev 3 (1 Jan 2027): the swing is heard by its speed, a throw by its power, each ship of one cut a step higher than the
 * last, then the call, the catch and the big cut as it lands home.
 */
export function flailSounds(): GameSounds<FlailAnyState> {
  let prev: FlailAnyState | null = null;
  return {
    frame(state, running) {
      beginFrame("flail", state);
      const live = running && !state.ended;
      const thrown = isFlailThrow(state);
      loopCue("flail.burn", live && !thrown && flailHot(state), SURFACE_VOLUME);
      if (thrown) {
        loopCue("flail.whirr", live && state.speed >= FLAIL_THROW_MIN, SURFACE_VOLUME);
        setCueLoopRate("flail.whirr", 0.55 + Math.min(1.3, state.speed / FLAIL_THROW_LEVELS[state.plan.level].full) * 1.05);
      }
      if (prev && state.tick > prev.tick) {
        for (const e of state.events) {
          if (e.t <= prev.tick) continue;
          const cut = "cut" in e ? e.cut : 0;
          if (e.k === "kill") effectCue("flail.kill", thrown ? 30 : 50, thrown ? (state.mode === BALL_CHAIN ? 0.85 : Math.min(2.2, 0.9 + cut * 0.1) * (e.n === ARMOUR ? 0.7 : 1)) : undefined);
          else if (e.k === "throw") { effectCue("flail.throw", 0, 0.75 + e.n * 0.15); if (e.n === 3) feel("impact"); }
          else if (e.k === "call") effectCue("flail.call", 0, 1.2);
          else if (e.k === "catch") { effectCue("flail.catch"); if (cut >= FLAIL_CUT) effectCue("flail.big", 0, Math.min(1.5, 0.85 + cut * 0.05)); }
          else if (e.k === "clang" || e.k === "plate") effectCue("flail.clang", 120);
          else if (e.k === "down") effectCue("flail.down");
          else if (e.k === "up") effectCue("flail.up", 120);
          else if (e.k === "blast") { effectCue("flail.blast"); feel("impact"); }
          else if (e.k === "bossHit") { effectCue("flail.bossHit"); feel("impact"); }
          else if (e.k === "big" || e.k === "cut") { if (!thrown) effectCue("flail.big"); feel("success"); }
          else if (e.k === "hurt") { effectCue("flail.hurt", 200); feel("error"); }
          else if (e.k === "wave" || e.k === "relit") effectCue("flail.wave");
          else if (e.k === "win") { effectCue("flail.win"); feel("celebrate"); }
          else if (e.k === "lost") effectCue("flail.lost");
        }
      }
      prev = state;
    },
    stop() {
      loopCue("flail.burn", false);
      loopCue("flail.whirr", false);
      prev = null;
    },
  };
}

/**
 * Touchdown (Retro, Dec 2026): the engine's burn (a loop while it burns), each landing (a clean one soft and central
 * louder), a crash, the tank running dry, a gust reaching the craft, the next pad, and the run won. Every slot is silent
 * until Joe's recordings (manifest.ts "Touchdown").
 */
export function touchdownSounds(): GameSounds<TouchdownState> {
  let prev: TouchdownState | null = null;
  return {
    frame(state, running) {
      beginFrame("touchdown", state);
      loopCue("touchdown.burn", running && !state.ended && state.burning === 1, SURFACE_VOLUME);
      if (prev && state.tick > prev.tick) {
        for (const p of state.pops) {
          if (p.t <= prev.tick) continue;
          if (p.k === 1) {
            effectCue(p.z === 2 && p.s === 1000 ? "touchdown.clean" : "touchdown.land");
            feel("success");
          } else if (p.k === 2) {
            effectCue("touchdown.crash");
            feel("error");
          } else if (p.k === 3) effectCue("touchdown.dry");
          else if (p.k === 5) effectCue("touchdown.gust", 400);
          else if (p.k === 4 || p.k === 7) effectCue("touchdown.nextPad");
          else if (p.k === 8) effectCue("touchdown.land");
        }
        if (state.ended === 1 && !prev.ended) {
          effectCue("touchdown.win");
          feel("celebrate");
        }
      }
      prev = state;
    },
    stop() {
      loopCue("touchdown.burn", false);
      prev = null;
    },
  };
}

/** One Bolt (Action, 27 Dec 2026): the sim's own event list. Library sounds stand in until its slots have files. */
export function oneboltSounds(): GameSounds<ObState> {
  let prev: ObState | null = null;
  return {
    frame(state, running) {
      beginFrame("onebolt", state);
      if (prev && state.tick > prev.tick && running) {
        for (const e of state.ev) {
          if (e.t <= prev.tick) continue;
          if (e.k === OB_EV.launch) sfx("onebolt.launch", "arc_laser_beam", 0.5, 1.2);
          else if (e.k === OB_EV.zap) sfx("onebolt.zap", "arc_marble_clink", 0.7, Math.min(1.7, 0.9 + e.n * 0.06), false, true);
          else if (e.k === OB_EV.crack) sfx("onebolt.crack", "arc_crash", 0.6, 1.4);
          else if (e.k === OB_EV.wall) sfx("onebolt.wall", "arc_bounce", 0.4, 0.8);
          else if (e.k === OB_EV.post || e.k === OB_EV.glass) sfx("onebolt.post", "arc_bounce", 0.5, 1.25);
          else if (e.k === OB_EV.steel) sfx("onebolt.steel", "arc_clank", 0.6);
          else if (e.k === OB_EV.strike) sfx("onebolt.strike", "arc_blaster", 0.3, 1.3);
          else if (e.k === OB_EV.fizzle && !state.ended) {
            sfx("onebolt.fizzle", "arc_lose_life", 0.8);
            feel("impact");
          } else if (e.k === OB_EV.wired) {
            sfx("onebolt.wired", "arc_fair_sting", 0.8);
            feel("success");
          } else if (e.k === OB_EV.blow) sfx("onebolt.blow", "arc_big_explode", 0.5, Math.min(1.5, 0.9 + e.n * 0.04), false, true);
          else if (e.k === OB_EV.hall) sfx("onebolt.hall", "arc_fair_bell", 0.4);
        }
      }
      if (prev && state.ended !== 0 && prev.ended === 0) {
        if (state.ended === 1) sfx("onebolt.won", "arc_retro_pickup", 0.9);
        else {
          sfx("onebolt.lost", "arc_lose_life", 0.9);
          feel("impact");
        }
      }
      prev = state;
    },
    stop() {
      prev = null;
    },
  };
}

/** All-Rounder's rhythmic clap in the run-ups: ticks between claps in the first event, and what each later one takes off. */
const ROUNDER_CLAP = 40;
/** A meeting the stand cheers (the finish's own line, ROUNDER_WIN in allrounder.renderer.ts). */
const ROUNDER_CHEER = 120;
/**
 * All-Rounder (Sports, 2 Jan 2027): the sim's own event list, and the stand's clap through every run-up and spin, quicker and
 * louder with each event, so the pole vault is the loudest. Library sounds stand in until its slots have files.
 */
export function rounderSounds(): GameSounds<RounderState> {
  let prev: RounderState | null = null;
  return {
    frame(state, running) {
      beginFrame("allrounder", state);
      if (prev && state.tick > prev.tick && running) {
        for (const e of state.ev) {
          if (e.t <= prev.tick) continue;
          if (e.k === AR_EV.gun) sfx("allrounder.gun", "arc_blaster", 0.9, 0.7);
          else if (e.k === AR_EV.falseStart) {
            sfx("allrounder.falseStart", "arc_horn", 0.6);
            feel("error");
          } else if (e.k === AR_EV.step) sfx("allrounder.step", "arc_wood_knock", 0.35, 0.8 + Math.min(2000, e.n) / 5000, false, true);
          else if (e.k === AR_EV.trip) {
            sfx("allrounder.trip", "arc_fair_thud", 0.7);
            feel("error");
          } else if (e.k === AR_EV.line) sfx("allrounder.line", "arc_fair_bell", 0.7);
          else if (e.k === AR_EV.push) sfx("allrounder.push", "arc_wood_knock", 0.5, 1.1);
          else if (e.k === AR_EV.leap) sfx("allrounder.leap", "arc_hover_tap", 0.7, 0.8 + e.n / 2500);
          else if (e.k === AR_EV.through) sfx("allrounder.through", "arc_orchard_miss", 0.6);
          else if (e.k === AR_EV.land) {
            sfx("allrounder.land", "arc_fair_thud", 0.8, 0.9);
            feel("impact");
          } else if (e.k === AR_EV.foul) {
            sfx("allrounder.foul", "arc_horn", 0.6, 0.8);
            feel("error");
          } else if (e.k === AR_EV.plant) sfx("allrounder.plant", "arc_clank", 0.6, 0.8);
          else if (e.k === AR_EV.clear) {
            sfx("allrounder.clear", "arc_fair_sting", 0.9);
            feel("success");
          } else if (e.k === AR_EV.down) sfx("allrounder.down", "arc_clank", 0.7, 1.3);
          else if (e.k === AR_EV.turn) sfx("allrounder.turn", "arc_thruster", 0.4, Math.min(1.8, 0.8 + e.n * 0.14), false, true);
          else if (e.k === AR_EV.away) {
            sfx("allrounder.away", "arc_laser_beam", 0.6, 0.7 + e.n / 2500);
            feel("impact");
          } else if (e.k === AR_EV.net) sfx("allrounder.net", "arc_crash", 0.6, 0.8);
          else if (e.k === AR_EV.dizzy) sfx("allrounder.dizzy", "arc_honk", 0.7);
          else if (e.k === AR_EV.peg) sfx("allrounder.peg", "arc_latch", 0.5, 1.2);
          else if (e.k === AR_EV.spring) sfx("allrounder.spring", "arc_bounce", 0.8, 0.8 + e.n / 2500);
          else if (e.k === AR_EV.points) sfx("allrounder.points", "arc_retro_coin", 0.6, 0.9 + e.n / 100);
          else if (e.k === AR_EV.next) sfx("allrounder.next", "arc_fair_bell", 0.5, 1.2);
        }
        const moving = state.ph === AR_PH.play && arEvent(state) !== AR_SPRINT && (state.act === AR_DO.run || state.act === AR_DO.spin);
        const gap = ROUNDER_CLAP - state.at * 5;
        if (moving && Math.trunc(state.tick / gap) > Math.trunc(prev.tick / gap)) sfx("allrounder.clap", "arc_fair_bucket", 0.18 + state.at * 0.08, 1.3);
      }
      if (prev && state.ended !== 0 && prev.ended === 0) {
        if (rounderScore(state) >= ROUNDER_CHEER) {
          sfx("allrounder.won", "arc_retro_pickup", 0.9);
          feel("celebrate");
        } else sfx("allrounder.lost", "arc_lose_life", 0.6);
      }
      prev = state;
    },
    stop() {
      prev = null;
    },
  };
}

/** Hit Me (Cards & Board, 27 Dec 2026): the sim's own event list. Library sounds stand in until its slots have files. */
export function hitmeSounds(): GameSounds<HmState> {
  let prev: HmState | null = null;
  return {
    frame(state, running) {
      beginFrame("hitme", state);
      if (prev && state.tick > prev.tick && running) {
        for (const e of state.ev) {
          if (e.t <= prev.tick) continue;
          if (e.k === HM_EV.deal) sfx("hitme.deal", "arc_wood_knock", 0.45, 1.3);
          else if (e.k === HM_EV.jam) {
            sfx("hitme.jam", "arc_clank", 0.8, 0.8);
            feel("error");
          } else if (e.k === HM_EV.beam && e.n >= 4) sfx("hitme.twentyOne", "arc_gem_bomb", 0.8);
          else if (e.k === HM_EV.beam && !state.ev.some((q) => q.t === e.t && q.k === HM_EV.natural)) sfx("hitme.fire", "arc_laser_beam", 0.6, 0.9 + e.n * 0.1);
          else if (e.k === HM_EV.natural) {
            sfx("hitme.allGuns", "arc_multiball", 0.9);
            feel("success");
          } else if (e.k === HM_EV.kill) sfx("hitme.kill", "arc_retro_explode", 0.55, 1.2 - e.n * 0.12, false, true);
          else if (e.k === HM_EV.dent) sfx("hitme.dent", "arc_retro_hit", 0.5);
          else if (e.k === HM_EV.shield) sfx("hitme.shield", "arc_shape_pop", 0.7);
          else if (e.k === HM_EV.block) sfx("hitme.block", "arc_clank", 0.5, 1.3);
          else if (e.k === HM_EV.land && !state.ended) {
            sfx("hitme.land", "arc_lose_life", 0.9);
            feel("impact");
          } else if (e.k === HM_EV.pack) sfx("hitme.pack", "arc_marble_roll", 0.4);
        }
      }
      if (prev && state.ended !== 0 && prev.ended === 0) {
        if (state.ended === 1) sfx("hitme.won", "arc_retro_pickup", 0.9);
        else {
          sfx("hitme.lost", "arc_big_explode", 0.9);
          feel("impact");
        }
      }
      prev = state;
    },
    stop() {
      prev = null;
    },
  };
}

/**
 * The Divide (Joulz, 19 Dec 2026; library sounds until Joe's recordings, docs/sound-cues/divide.md): a turn, stepping off
 * your land, a loop closing (the claim front), the chain rising, a beacon taken, a near miss, a cut trail (with a haptic),
 * the target reached, the edge patrol coming out, and the run's end (won or lost). divideRev 3 (1 Jan 2027) adds the
 * wire catching light, the fire starting to run, home ahead of it, a spark caged, the charge and lightning. Every slot is
 * silent until it has a file; the library sound stands in.
 */
export function divideSounds(): GameSounds<DivideState> {
  let prev: DivideState | null = null;
  return {
    frame(state, running) {
      beginFrame("divide", state);
      if (prev && state.tick > prev.tick && running) {
        if (state.dir && state.dir !== prev.dir) sfx("divide.turn", "arc_retro_blip", 0.25, 1.3);
        if (state.trail.length && !prev.trail.length) sfx("divide.leave", "arc_retro_blip", 0.4, 0.8);
        if (state.loops.length > prev.loops.length) sfx("divide.claim", "arc_retro_pickup", 0.85);
        if (state.chainPts > prev.chainPts) sfx("divide.chain", "arc_retro_note", 0.7, state.chain >= 3 ? 1.3 : 1.12, false, true);
        if (state.beacons > prev.beacons) sfx("divide.beacon", "arc_retro_coin", 0.8);
        if (state.nears > prev.nears) sfx("divide.close", "arc_pickup", 0.6, 1.2);
        if (isDivide3(state)) {
          const runs = (s: DivideState) => (s as Divide3State).fires.some((f) => !f.hold);
          const now = state.tick;
          const pop = (k: number) => state.pops.some((p) => p.k === k && p.t === now);
          if (pop(9)) sfx("divide.lit", "arc_retro_blip", 0.8, 0.55);
          // The smoulder is over: the fire runs.
          if (runs(state) && !runs(prev)) sfx("divide.burn", "arc_laser_beam", 0.7, 0.8);
          if (pop(12)) sfx("divide.saved", "arc_retro_coin", 0.8, 1.25);
          if (pop(8)) sfx("divide.cage", "arc_latch", 0.9);
          if (pop(10)) sfx("divide.charged", "arc_retro_note", 0.8, 1.3);
          if (pop(11)) {
            sfx("divide.bolt", "arc_blaster", 0.9);
            feel("impact");
          }
        }
        if (state.cuts > prev.cuts && state.ended !== 2) {
          sfx("divide.cut", "arc_lose_life", 0.85);
          feel("impact");
        }
        if (state.targetTick && !prev.targetTick) sfx("divide.target", "arc_fair_bell", 0.8);
        for (const h of state.plan.hazards) if (h.k === DIVIDE_PATROL && h.from > prev.tick && h.from <= state.tick) sfx("divide.patrol", "arc_siren", 0.5);
      }
      if (prev && state.ended !== 0 && prev.ended === 0) {
        if (state.ended === 2) {
          sfx("divide.lost", "arc_retro_explode", 0.9);
          feel("impact");
        } else sfx("divide.won", "arc_retro_pickup", 0.9);
      }
      prev = state;
    },
    stop() {
      prev = null;
    },
  };
}

/** The Divide live (live/games/divide/DivideBoard.tsx says when): The Divide's own cues, and nothing new. The rival's are further away. */
export function divideLiveSounds() {
  quiet = new Set();
  return {
    turn: () => sfx("divide.turn", "arc_retro_blip", 0.25, 1.3),
    leave: () => sfx("divide.leave", "arc_retro_blip", 0.4, 0.8),
    claim: (mine: boolean) => sfx("divide.claim", "arc_retro_pickup", mine ? 0.85 : 0.4),
    beacon: (mine: boolean) => sfx("divide.beacon", "arc_retro_coin", mine ? 0.8 : 0.35),
    lit: () => sfx("divide.lit", "arc_retro_blip", 0.8, 0.55),
    burn: () => sfx("divide.burn", "arc_laser_beam", 0.7, 0.8),
    /** A wire burnt: this player's own (felt as well), or the rival's. */
    cut(mine: boolean) {
      if (!mine) return sfx("divide.saved", "arc_retro_coin", 0.8, 1.25);
      sfx("divide.cut", "arc_lose_life", 0.85);
      feel("impact");
    },
  };
}
/** Circuit Duel live (2 Jan 2027): Circuit Duel's own cues, the rival's softer. */
export function circuitLiveSounds() {
  quiet = new Set();
  return {
    turn: (mine: boolean) => sfx("circuit.turn", "arc_retro_blip", mine ? 0.4 : 0.2, mine ? 1 : 0.8),
    refused: () => sfx("circuit.refused", "arc_retro_hit", 0.35, 0.7),
    launch: () => sfx("circuit.launch", "arc_retro_note", 0.55),
    gold: (mine: boolean) => sfx("circuit.gold", "arc_retro_pickup", mine ? 0.8 : 0.35, 1.1),
    loop: (mine: boolean, points: number) => (points > 0 ? sfx("circuit.loop", "arc_fair_sting", mine ? 0.9 : 0.4, 1 + Math.min(0.3, points / 30)) : undefined),
    /** A spark burnt out: this player's own (felt as well), or the rival's. */
    burn(mine: boolean) {
      sfx("circuit.burn", "arc_lose_life", mine ? 0.85 : 0.35);
      if (mine) feel("impact");
    },
  };
}

/** Common Ground live (src/lib/live/games/common/, and the room's): a card taken, a wrong tap, one just missed, a new ground. The puzzle's own cues, played as the puzzles play theirs. */
export function commonLiveSounds() {
  return {
    take: (mine: boolean, gold: boolean) => playGameCue("commonground.pair", mine ? (gold ? 1 : 0.85) : 0.3),
    wrong() {
      playGameCue("commonground.wrong", 0.8);
      feel("error");
    },
    late: () => playGameCue("commonground.wrong", 0.3),
    ground: () => playGameCue("commonground.pair", 0.2),
  };
}

/** Trio live (src/lib/live/games/trio/, and the room's): a tile picked, a trio claimed, a wrong claim, one just missed, new tiles. */
export function trioLiveSounds() {
  return {
    pick: () => playGameCue("trio.pick", 0.6),
    take: (mine: boolean, full: boolean) => playGameCue("trio.found", mine ? (full ? 1 : 0.85) : 0.3),
    wrong() {
      playGameCue("trio.wrong", 0.8);
      feel("error");
    },
    late: () => playGameCue("trio.wrong", 0.3),
    laid: () => playGameCue("trio.pick", 0.25),
  };
}

/** Word Thief live (src/lib/live/games/thief/): a letter, a word made, one stolen (either way), one refused or just missed. */
export function thiefLiveSounds() {
  return {
    letter: () => playGameCue("wordthief.letter", 0.4),
    bank: (mine: boolean) => playGameCue("wordthief.bank", mine ? 0.85 : 0.3),
    /** A word grown or stolen: theirs taken is this player's best moment; their own gone is felt. */
    steal(mine: boolean, stolen: boolean) {
      playGameCue("wordthief.grow", mine || stolen ? 0.9 : 0.35);
      if (stolen && !mine) feel("impact");
    },
    refused() {
      playGameCue("wordthief.refused", 0.8);
      feel("error");
    },
    late: () => playGameCue("wordthief.refused", 0.3),
  };
}

/** An enemy at Outpost's base, on every stamp. */
function outpostHit(): void {
  sfx("outpost.heart", "arc_lose_life", 0.85);
  feel("impact");
}

/**
 * Outpost (library sounds until Joe's recordings; every slot `url: null` in manifest.ts): a tower built, an upgrade, the
 * Bolt's shot and the Mortar's thump, an orb destroyed, each special (Chain, Freeze, Barrage), a ring filling, a wave
 * starting, Send early, a heart lost (a haptic), the outpost falling (a haptic) and the held outpost's finish.
 */
export function outpostSounds(): GameSounds<OpState> {
  let prev: OpState | null = null;
  const finish = plaqueFinish("outpost");
  return {
    frame(state) {
      beginFrame("outpost", state);
      finish(state.ended === 1);
      if (prev && state.tick > prev.tick) {
        const built = state.tw.filter((t) => t >= 0).length;
        if (built > prev.tw.filter((t) => t >= 0).length) sfx("outpost.build", "place", 0.8);
        if (state.upgrades > prev.upgrades) sfx("outpost.upgrade", "arc_fair_bell", 0.8);
        let bolt = false;
        let mortar = false;
        let ready = false;
        for (let p = 0; p < state.tw.length; p++) {
          if (state.shot[p] === state.tick && state.tw[p] === 0) bolt = true;
          if (state.shot[p] === state.tick && state.tw[p] === 2) mortar = true;
          if (state.tw[p]! >= 0 && state.cd[p] === 0 && (prev.cd[p] ?? 0) > 0) ready = true;
        }
        if (bolt) sfx("outpost.bolt", "arc_laser_beam", 0.35, 1.2, true);
        if (mortar) sfx("outpost.mortar", "arc_wood_knock", 0.5, 0.8, true);
        if (ready) sfx("outpost.ready", "arc_retro_note", 0.5);
        if (state.kills > prev.kills) sfx("outpost.pop", "arc_sea_pop", 0.6, 1, true);
        if (state.specials > prev.specials) {
          const kind = state.fx[2] ?? 0;
          if (kind === 0) sfx("outpost.chain", "arc_blaster", 0.85);
          else if (kind === 1) sfx("outpost.freeze", "arc_rainbow", 0.85);
          else sfx("outpost.barrage", "arc_big_explode", 0.85);
          if ((state.fx[3] ?? 0) >= 3) feel("success");
        }
        // One literal sfx call per cue (sound-manifest-check reads the cue names from the calls); same sound as before.
        if (state.wv > prev.wv) {
          if (state.early > prev.early) sfx("outpost.send", "arc_horn", 0.6);
          else sfx("outpost.wave", "arc_horn", 0.6);
        }
        if (state.hearts < prev.hearts) outpostHit();
        if (state.ended === 2 && prev.ended !== 2) sfx("outpost.fall", "arc_crash", 0.9);
      }
      prev = state;
    },
    stop: () => undefined,
  };
}

/**
 * Outpost on outpostRev 3 (2 Jan 2027): the same game's cues (docs/sound-cues/outpost.md), read from the sim's own notes: a build, an
 * upgrade, each tower's shot, a blast, an enemy stopped, the wave, Go, the bridge, a tip into the river and the base hit.
 */
export function valleysSounds(): GameSounds<VyState> {
  let prev: VyState | null = null;
  const finish = plaqueFinish("outpost");
  return {
    frame(state) {
      beginFrame("outpost", state);
      finish(state.ended === 1);
      if (prev && state.tick > prev.tick) {
        const heard = new Set<number>();
        for (const n of state.notes) if (n[0] > prev.tick) heard.add(n[1]);
        if (heard.has(N_BUILD) || heard.has(N_SELL)) sfx("outpost.build", "place", 0.8);
        if (heard.has(N_UP)) sfx("outpost.upgrade", "arc_fair_bell", 0.8);
        if (heard.has(N_BOLT)) sfx("outpost.bolt", "arc_laser_beam", 0.3, 1.2, true);
        if (heard.has(N_LANCE)) sfx("outpost.bolt", "arc_laser_beam", 0.6, 0.6, true);
        if (heard.has(N_THUMP)) sfx("outpost.mortar", "arc_wood_knock", 0.5, 0.8, true);
        if (heard.has(N_BOOM)) sfx("outpost.barrage", "arc_big_explode", 0.3, 1.25, true);
        if (heard.has(N_ARC)) sfx("outpost.chain", "arc_blaster", 0.4, 1, true);
        if (heard.has(N_FLAME)) sfx("outpost.mortar", "arc_wood_knock", 0.2, 1.7, true);
        if (heard.has(N_FROST)) sfx("outpost.freeze", "arc_rainbow", 0.16, 1.3, true);
        if (heard.has(N_FELL)) sfx("outpost.pop", "arc_sea_pop", 0.55, 1, true);
        if (heard.has(N_RAISE) || heard.has(N_DROP)) sfx("outpost.ready", "arc_retro_note", 0.6, heard.has(N_RAISE) ? 1 : 0.7);
        if (heard.has(N_TIP)) sfx("outpost.barrage", "arc_big_explode", 0.5, 0.8);
        if (heard.has(N_MARCH)) {
          if (state.early > 0) sfx("outpost.send", "arc_horn", 0.6);
          else sfx("outpost.wave", "arc_horn", 0.6);
        }
        if (heard.has(N_LEAK)) outpostHit();
        if (state.ended === 2 && prev.ended !== 2) sfx("outpost.fall", "arc_crash", 0.9);
      }
      prev = state;
    },
    stop: () => undefined,
  };
}


/* Pyramid, Golf Solitaire and Muggins (1 Nov 2026): the existing card and tile recordings (manifest slots of their own,
   files shared); Undo and Reset as Mahjong's (tick, zap). */

/**
 * Past Lives (Action, 27 Dec 2026; docs/sound-cues/pastlives.md): a cell (a step higher for each of this life's), a life lived
 * and the ghosts setting off, a touch (with a haptic; the last shield has its own) and the run's end. Every slot is silent until
 * it has a file; the library sound stands in.
 */
export function pastSounds(): GameSounds<PastState> {
  let prev: PastState | null = null;
  return {
    frame(state, running) {
      beginFrame("pastlives", state);
      if (prev && state.tick > prev.tick && running) {
        for (const m of state.moments) {
          if (m.t <= prev.tick) continue;
          if (m.k === "cell") sfx("pastlives.cell", "arc_pickup", 0.7, 0.92 + 0.07 * m.n);
          else if (m.k === "life") {
            sfx("pastlives.life", "combo", 0.75);
            sfx("pastlives.ghost", "arc_retro_blip", 0.4, 0.7);
          } else if (m.k === "near") sfx("pastlives.ghost", "arc_retro_blip", 0.4, 1.6);
          else if (m.k === "touch") {
            if (state.shields === 1) sfx("pastlives.lastShield", "arc_lose_life", 0.95, 0.85);
            else sfx("pastlives.touch", "arc_lose_life", 0.85);
            feel("impact");
          }
        }
      }
      if (prev && state.ended !== 0 && prev.ended === 0) {
        if (state.ended === 1) sfx("pastlives.lived", "arc_retro_pickup", 0.9);
        else {
          sfx("pastlives.over", "arc_retro_explode", 0.85);
          if (state.ended === 2) feel("impact");
        }
      }
      prev = state;
    },
    stop() {
      prev = null;
    },
  };
}

/**
 * Return to Sender (Action, 27 Dec 2026; docs/sound-cues/sender.md): a ship's shot, the well opening, its hum while it holds, a
 * missile caught and one that has become yours, the lift, a snap, a missile blowing the well up, a hit, armour, a ship going down
 * (by its own missile it has its own), a dome cracking and falling, a wave and the run's end. Every slot is silent until it has a
 * file; the library sound stands in.
 */
/** How high each one home after the first is called: up a scale, so a volley coming home is heard to climb. */
const SENDER_LADDER = [1, 1.12, 1.26, 1.5, 1.68];
/** senderRev 3 (1 Jan 2027): the hum climbs a step a lap and drops away while the thumb is off, each throw as hard as it was swung. */
function volleySounds(): GameSounds<VolleyState> {
  let prev: VolleyState | null = null;
  return {
    frame(state, running) {
      beginFrame("sender", state);
      const open = running && state.well !== null && state.ended === 0;
      loopCue("sender.hold", open, SURFACE_VOLUME);
      if (open) {
        const front = volleyFront(state) ?? state.held[0];
        setCueLoopRate("sender.hold", state.well!.off ? 0.55 : 0.75 + 0.3 * Math.min(3, (front?.swept ?? 0) / VOLLEY_TURN));
      }
      if (prev && state.tick > prev.tick && running) {
        for (const m of state.moments) {
          if (m.t <= prev.tick) continue;
          if (m.k === "fire") sfx("sender.fire", "arc_retro_blip", 0.22, 0.7);
          else if (m.k === "well") sfx("sender.open", "arc_retro_note", 0.4, 0.8);
          else if (m.k === "catch") sfx("sender.catch", "arc_pickup", 0.5, 0.85 + 0.08 * m.n, true);
          else if (m.k === "lap") {
            if (m.own) sfx("sender.lap", "arc_retro_note", 0.4, 1.1 + 0.22 * m.n, true);
          } else if (m.k === "throw") sfx("sender.lift", "arc_thruster", 0.4 + 0.12 * Math.min(3, m.n), 1.5 - 0.16 * Math.min(3, m.n), true);
          else if (m.k === "blink") sfx("sender.blink", "arc_retro_blip", 0.5, 1.7);
          else if (m.k === "snap") sfx("sender.snap", "arc_lose_life", 0.6, 1.1);
          else if (m.k === "burst") sfx("sender.burst", "arc_retro_explode", 0.35, 1.3);
          else if (m.k === "hit") sfx("sender.hit", "arc_retro_hit", 0.6);
          else if (m.k === "strip") sfx("sender.strip", "arc_wood_knock", 0.75, 0.8);
          else if (m.k === "armour") sfx("sender.armour", "arc_wood_knock", 0.6, 1.3);
          else if (m.k === "sunk") {
            if (m.own) {
              sfx("sender.returnedSunk", "arc_retro_explode", 0.85);
              sfx("sender.yours", "arc_retro_coin", 0.35, 1, true);
            } else sfx("sender.sunk", "arc_retro_explode", 0.65, 1.15);
          } else if (m.k === "chain") sfx("sender.chain", "arc_retro_coin", 0.7, SENDER_LADDER[Math.min(4, m.n - 1)]!, true);
          else if (m.k === "full") {
            sfx("sender.full", "arc_fair_sting", 1, 1, true);
            feel("celebrate");
          } else if (m.k === "crack") {
            sfx("sender.dome", "arc_retro_hit", 0.85, 0.8);
            feel("impact");
          } else if (m.k === "dome") {
            sfx("sender.domeDown", "arc_retro_explode", 1, 0.8);
            feel("impact");
          } else if (m.k === "wave") sfx("sender.wave", "arc_retro_note", 0.5, 1.2);
        }
      }
      if (prev && state.ended !== 0 && prev.ended === 0) {
        if (state.ended === 1) sfx("sender.saved", "arc_retro_pickup", 0.95);
        else sfx("sender.lost", "arc_retro_explode", 0.9, 0.85);
      }
      prev = state;
    },
    stop() {
      loopCue("sender.hold", false);
      prev = null;
    },
  };
}
/** Return to Sender on any stamp. */
export function senderSounds(): GameSounds<SenderAnyState> {
  const now = volleySounds();
  const old = pastSenderSounds();
  return {
    frame: (state, running) => (isVolley(state) ? now.frame(state, running) : old.frame(state, running)),
    stop() {
      now.stop();
      old.stop();
    },
  };
}
/** senderRev 1 and 2. */
function pastSenderSounds(): GameSounds<SenderState> {
  let prev: SenderState | null = null;
  const yours = (s: SenderState) => s.missiles.reduce((n, m) => n + (m.yours ? 1 : 0), 0);
  return {
    frame(state, running) {
      beginFrame("sender", state);
      loopCue("sender.hold", running && state.well !== null && state.ended === 0, SURFACE_VOLUME);
      if (prev && state.tick > prev.tick && running) {
        for (const m of state.moments) {
          if (m.t <= prev.tick) continue;
          if (m.k === "fire") sfx("sender.fire", "arc_retro_blip", 0.3, 0.7);
          else if (m.k === "well") sfx("sender.open", "arc_retro_note", 0.45, 0.8);
          else if (m.k === "catch") sfx("sender.catch", "arc_pickup", 0.6, 0.9);
          else if (m.k === "lift") sfx("sender.lift", "arc_thruster", 0.6, 1.2);
          else if (m.k === "snap") sfx("sender.snap", "arc_lose_life", 0.6, 1.1);
          else if (m.k === "burst") {
            sfx("sender.burst", "arc_retro_explode", 0.7, 1.1);
            feel("impact");
          } else if (m.k === "hit") sfx("sender.hit", "arc_retro_hit", 0.7);
          else if (m.k === "armour") sfx("sender.armour", "arc_wood_knock", 0.6, 1.3);
          else if (m.k === "sunk") {
            if (m.own) sfx("sender.returnedSunk", "arc_retro_explode", 0.95);
            else sfx("sender.sunk", "arc_retro_explode", 0.75, 1.15);
          } else if (m.k === "double") sfx("sender.yours", "arc_retro_coin", 0.95, 1.5, true);
          else if (m.k === "crack") {
            sfx("sender.dome", "arc_retro_hit", 0.85, 0.8);
            feel("impact");
          } else if (m.k === "dome") {
            sfx("sender.domeDown", "arc_retro_explode", 1, 0.8);
            feel("impact");
          } else if (m.k === "wave") sfx("sender.wave", "arc_retro_note", 0.55, 1.2);
        }
        if (yours(state) > yours(prev)) sfx("sender.yours", "arc_retro_coin", 0.45);
      }
      if (prev && state.ended !== 0 && prev.ended === 0) {
        if (state.ended === 1) sfx("sender.saved", "arc_retro_pickup", 0.95);
        else sfx("sender.lost", "arc_retro_explode", 0.9, 0.85);
      }
      prev = state;
    },
    stop() {
      loopCue("sender.hold", false);
      prev = null;
    },
  };
}

/**
 * A party game's controller as it is felt (components/party/PartyPad.tsx): one light touch for a press or for something of this
 * player's landing, three in a row when they are hit (the phone plays none closer than HAPTIC_GAP_MS). The player is looking at the TV, so the phone has to say it.
 */
export function partyFeel(what: "press" | "knock" | "hit"): void {
  cardFeel();
  if (what === "hit") for (const ms of [170, 340]) setTimeout(cardFeel, ms);
}
