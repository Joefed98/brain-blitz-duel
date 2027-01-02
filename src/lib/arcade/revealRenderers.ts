/**
 * Per-game drawing config for the shared ArcadeReveal backdrop: how to rebuild
 * the run's final tick from the stored seed + stored input log, how to draw it
 * with the game's own renderer, and (where known) where the run ended. This is
 * visual only — the score, lines, tiles and axis come from round_results.
 */
import { isGrState, SWING_REV_FOREST } from "@/lib/arcade/grapplerRace";
import { drawGrapplerRace } from "@/lib/arcade/grapplerRaceEnd.renderer";
import { replayGrapplerRun } from "@/lib/duel/grapplerRace";
import { puzzleLevel } from "@/lib/levels/levels";
import { bastionGame, BAS_WORLD_H, BAS_WORLD_W } from "./bastion";
import { BT2_WORLD_H, BT2_WORLD_W } from "./bastionTank";
import { bastionTankArtGame } from "./bastionTank.renderer";
import { drawValley } from "./bastionValley.renderer";
import { isBastionTank, isBastionValley, replayBastionRun, replayBastionTankRun, replayBastionValleyRun } from "@/lib/duel/bastion";
import { isBallTrackArcade, type PuzzleData } from "@/lib/duel/types";

import { hoverArtGame as hoverGame, hoverRevealGame } from "./hover.renderer";
import { skylineArtGame as skylineGame, skylineRevealGame } from "./skyline.renderer";
import { binTossArtGame as binTossGame } from "./binTossArt.renderer";
import { drawBullseye } from "./bullseye.renderer";
import { binTossIsExpand, BINTOSS_V7_WORLD_H, BINTOSS_V7_WORLD_W, type BinTossState } from "./binToss";
import { BINTOSS_REV_COMEBACK, SW_MARK, swLevelOf, type SwState } from "./swish10";
import { drawSwish, swNewView } from "./swish10.renderer";
import { drawSwishLook, swSignedLook } from "./swishLook.renderer";
import { FP_MARK, type FpState } from "./flight10";
import { drawFlightReveal } from "./flight10.renderer";
import { SV_MARK, SWERVE_REV_COMEBACK, type SvState } from "./swerve2";
import { drawSwerveReveal } from "./swerve2.renderer";
import { isSvrState, SWERVE_REV_RACE } from "./swerveRace";
import { drawSvrReveal } from "./swerveRace.renderer";
import { replaySwerveRaceRun } from "@/lib/duel/swerveRace";
import { replaySwerve2Run } from "@/lib/duel/swerve2";
import { swerveGame, SWERVE_WORLD_H, SWERVE_WORLD_W } from "./swerve";
import { replaySwerveRun } from "@/lib/duel/swerve";
import { replayFlight10Run } from "@/lib/duel/flight10";
import { matchupArtGame as matchupGame } from "./matchup.renderer";
import { matchupWorldHFor } from "./matchup";
import { breakerArtGameFor } from "./breaker.renderer";
import { breakerWorldHFor, breakerWorldWFor } from "./breaker";
import { rallyWorldHFor, rallyWorldWFor } from "./rally";
import { BULLSEYE_V8_WORLD_H, bullseyeTallRev } from "./bullseye";
/** A stored round's world height in the reveal's 390-wide box: the 420-wide expansion court (brkRev 9) scales down whole. */
const in390 = (w: number, h: number) => (w === 390 ? h : Math.round((h * 390) / w));
import { drawPinballAny, pinballWorldHFor } from "./pinball4.renderer";
import { PIN_WORLD_H, PIN_WORLD_W } from "./pinball";
import { rallyArtGame as rallyGame, rallyRevealGame } from "./rally.renderer";
import { sliceGame, sliceWorldHFor, SLICE_REV_BIG, SLICE_REV_EXPAND, SLICE_REV_STANDARD, SLICE_V9_H, SLICE_V9_W } from "./slice";
import { sliceArtGame } from "./slice.renderer";
import { coralIntro, rainbowIntro } from "./strategyIntro.renderer";
import { bubbleArtGame as bubbleGame } from "./bubble.renderer";
import { bubbleWorldHFor } from "./bubble";
import { beatArtGame as beatGame } from "./beat.renderer";
import { beatWorldHFor } from "./beat";
import { SNAKE_WORLD_H, SNAKE_WORLD_W, snakeWorldHForRev } from "./snake";
import { hoverWorldHFor } from "./hover";
import { inkWorldHFor } from "./inkBridge";
import { skylineWorldHFor } from "./skyline";
import { snakeArtGame as snakeGame } from "./snake.renderer";
import { crossArtGame as crossGame, crossRevealGame } from "./cross.renderer";
import { wavShipY, wavefrontWorldHFor } from "./wavefront";
import { wavefrontArtGame as wavefrontGame } from "./wavefront.renderer";
import { flipArtGame as flipGame } from "./flipArt.renderer";
import { junctionArtGame as junctionGame, junctionRevealGame } from "./junction.renderer";
import { inkBridgeArtGame as inkBridgeGame } from "./inkBridge.renderer";
import { BURST_FLOOR_Y, burstWorldHFor } from "./burst";
import { burstArtGameFor } from "./burst.renderer";
import { orbitArtGame as orbitGame, orbitArtGameFor, orbitDrawHFor, orbitRev3ArtGame } from "./orbit.renderer";
import { decodeOrbitRun } from "@/lib/duel/orbit";
import { checkInputEvents } from "./engine";
import { ORBIT_REV3, ORBIT_REV4, ORBIT_REV_BAND, ORBIT_REV_SWEPT, ORBIT_REV_TALL, ORBIT_REV_TARGET, ORBIT_REV_STRICT, ORBIT_REV_TUNED, ORBIT_REV_XP, orbitXpRev } from "./orbit";
import { decodeOrbitHoles, decodeRev3Planets, initRev3From, initRev4From, initSweptFrom, initTallFrom, initTargetFrom, initStrictFrom, initTunedFrom, orbitStartForPuzzle, orbitWorldHFor, orbitWorldWFor, ORBIT_REV3_WORLD_W, type OrbitRev3State } from "./orbitRev3";
import { swingArtGame as swingGame } from "./swing.renderer";
import { drawSnipArt as drawSnip } from "./snip.renderer";
import { snipCamera, snipWorldH, snipWorldHFor, SNIP_CONFIG, SNIP_H, type SnipState } from "./snip";
import { tiltArtGame as tiltGame } from "./tiltArt.renderer";
import { btArtDraw } from "./ballTrackArt.renderer";
import { ballTrackWorldHFor, BT_H, BT_W, type BtState } from "./ballTrack";
import { swingRevealHFor } from "./swing";
import { flipWorldHFor } from "./flip";
import { whackFairArtGame } from "./whackFair.renderer";
import { whackLawnArtGame } from "./whackLawn.renderer";
import { WHACK_REV_AGREED, WHACK_REV_LAWN } from "./whack";
import { whackArtGame as whackGame } from "./whack.renderer";
import { CLAY_H, CLAY_W, clayWorldHFor } from "./clayShoot";
import { clayArtGameFor } from './clayShoot.renderer';
import { TD_H, TD_W, TEN_DROP_LANE_REV, type TenDropState } from "./tenDrop";
import { drawTenDrop } from "./tenDrop.renderer";
import { wfWorldHFor, wordfallGameFor, WF_H, WF_W } from "./wordfall";
import { wordfallArtGameFor } from "./wordfall.renderer";
import { loadWordfallDict, wordfallDictReady } from "./wordfallDict";
import { CLASH_WORLD_H, CLASH_WORLD_W, clashWorldHFor } from "./colourClash";
import { colourClashArtGameFor } from "./colourClash.renderer";

import { replayHoverRun } from "@/lib/duel/hover";
import { replayHoverRaceRun } from "@/lib/duel/hoverRace";
import type { HoverState } from "./hover";
import { HOVER_REV_RACE, isHoverRace } from "./hoverRace";
import { drawHoverRace } from "./hoverRace.renderer";
import { replayHoverSkimRun } from "@/lib/duel/hoverSkim";
import { HOVER_REV_SKIM, isHoverSkim } from "./hoverSkim";
import { drawHoverSkim } from "./hoverSkim.renderer";
import { replaySkylineRun } from "@/lib/duel/skyline";
import { replayHomerunRun } from "@/lib/duel/homerun";
import { replayFreekickRun } from "@/lib/duel/freekick";
import { replayRacingRun } from "@/lib/duel/racing";
import { homerunArtGame } from "./homerun.renderer";
import { freekickArtGame } from "./freekick.renderer";
import { racingArtGame } from "./racing.renderer";
import { HOMERUN_WORLD_H, HOMERUN_WORLD_W } from "./homerun";
import { FREEKICK_WORLD_H, FREEKICK_WORLD_W } from "./freekick";
import { RACING_WORLD_H, RACING_WORLD_W } from "./racing";
import { replayBinTossRun } from "@/lib/duel/binToss";
import { replayBullseyeRun } from "@/lib/duel/bullseye";
import { replayMatchupRun } from "@/lib/duel/matchup";
import { replayBreakerRun } from "@/lib/duel/breaker";
import { replayPinballRun } from "@/lib/duel/pinball";
import { replayMinesweeperRun } from "@/lib/duel/minesweeper";
import { replayMahjongRun } from "@/lib/duel/mahjong";
import { drawMinesweeper } from "./minesweeper.renderer";
import { drawMahjong } from "./mahjong.renderer";
import { MINES_WORLD_H, MINES_WORLD_W } from "./minesweeper";
import { mahjongBridged, MAHJONG_WORLD_H, MAHJONG_WORLD_W } from "./mahjong";
import { replayFiveHandsRun, replayFreecellRun, replayGolfSolRun, replayMugginsRun, replayPokerSquaresRun, replayPyramidRun, replayTripeaksRun } from "@/lib/duel/cards";
import { FC_REV_COSTS } from "./cards/freecell";
import { signedHeightFor } from "./cards/signedDeck.renderer";
import { freecellArt, FC_WORLD_H, FC_WORLD_W } from "./cards/freecell.renderer";
import { TP_REV_PARK } from "./cards/tripeaks";
import { FH_REV_DRAFT } from "./cards/fiveHandsDraft";
import { tripeaksArt, TP_WORLD_H, TP_WORLD_W } from "./cards/tripeaks.renderer";
import { drawRummy, RUMMY_WORLD_H, RUMMY_WORLD_W } from "./cards/rummy.renderer";
import { replayRummyRun } from "@/lib/duel/rummy";
import { RUMMY_REV_PAR, type RummyState } from "./cards/rummy";

const rummyRevealArt = { draw: (ctx: CanvasRenderingContext2D, state: RummyState, size: { width: number; height: number }) => drawRummy(ctx, state, size) };
import { nightshiftArtGame, NS_WORLD_H, NS_WORLD_W } from "./nightshift.renderer";
import { replayNightshiftRun } from "@/lib/duel/nightshift";
import { pokerSquaresArt, PS_WORLD_H, PS_WORLD_W } from "./cards/pokerSquares.renderer";
import { fiveHandsArt, FH_WORLD_H, FH_WORLD_W } from "./cards/fiveHands.renderer";
import { isMoonRev, isNinjaRev, replayMoonRun, replayNinjaRun, replayRicoRun } from "@/lib/duel/ricochet";
import { NINJA_WORLD_H, NINJA_WORLD_W } from "./ricochetNinja";
import { moonArtGame, ninjaArtGame, ninjaDrawPoint, NINJA_RED } from "./ricochetNinja.renderer";
import { ricoGame, RICO_WORLD_H, RICO_WORLD_W } from "./ricochet";
import { pyramidArt, PY_WORLD_H, PY_WORLD_W } from "./cards/pyramid.renderer";
import { golfSolArt, GS_WORLD_H, GS_WORLD_W } from "./cards/golfSol.renderer";
import { mugginsArt, MG_WORLD_H, MG_WORLD_W } from "./cards/muggins.renderer";
import { minigolfCourseOf, replayMinigolfRun } from "@/lib/duel/minigolf";
import { replayPoolRun } from "@/lib/duel/pool";
import { replayCurlingRun } from "@/lib/duel/curling";
import { downhillDealOf, replayDownhillRun } from "@/lib/duel/downhill";
import { DOWNHILL_WORLD_H, DOWNHILL_WORLD_W, downhillArtGame } from "./downhill.renderer";
import { replaySlipstreamRun, slipstreamDealOf } from "@/lib/duel/slipstream";
import { SLIPSTREAM_WORLD_H, SLIPSTREAM_WORLD_W, slipstreamArtGame } from "./slipstream.renderer";
import { replayStampedeRun } from "@/lib/duel/stampede";
import { stampedeArtGame } from "./stampede.renderer";
import { replayBlockfallRun } from "@/lib/duel/blockfall";
import { replayAlleyRollRun } from "@/lib/duel/alleyroll";
import { replayPuckRushRun } from "@/lib/duel/puckrush";
import { puckRushRevealArt } from "./puckrush.renderer";
import { replayVertigoRun } from "@/lib/duel/vertigo";
import { vertigoRevealArt } from "./vertigo.renderer";
import { goldrushDealOf, replayGoldrushRun } from "@/lib/duel/goldrush";
import { replayGoldrush2Run, replayGoldrush3Run } from "@/lib/duel/goldrush2";
import type { GoldrushState } from "./goldrush";
import { GOLDRUSH_REV_DEEP, GOLDRUSH_REV_DEPOT, isGoldrush2 } from "./goldrush2";
import { drawGoldrushDepot } from "./goldrush2.renderer";
import { GOLDRUSH_WORLD_H, GOLDRUSH_WORLD_W, goldrushArtGame, goldrushRevealArt } from "./goldrush.renderer";
import { replayTouchdownRun, touchdownDealOf } from "@/lib/duel/touchdown";
import { replayBringdownRun } from "@/lib/duel/bringdown";
import { bringdownRevealArt } from "./bringdown.renderer";
import { replayPastRun } from "@/lib/duel/pastlives";
import { drawPastRunPicture, pastArtGame } from "./pastlives.renderer";
import { PAST_H, PAST_W } from "./pastlives";
import { replaySenderRun } from "@/lib/duel/sender";
import { senderArtGame } from "./sender.renderer";
import { SENDER_H, SENDER_W } from "./sender";
import { TOUCHDOWN_WORLD_H, TOUCHDOWN_WORLD_W, touchdownArtGame, touchdownRevealArt } from "./touchdown.renderer";
import { flailDealOf, replayFlailRun } from "@/lib/duel/flail";
import { replaySwallowRun, swallowDealOf } from "@/lib/duel/swallow";
import { FLAIL_H, FLAIL_W } from "./flail";
import type { FlailAnyState } from "./flailGame";
import { flailArtGame } from "./flail.renderer";
import { SWALLOW_H, SWALLOW_W, type SwallowState } from "./swallow";
import { swallowArtGame } from "./swallow.renderer";
import { replayOutpostRun } from "@/lib/duel/outpost";
import { replayValleysRun } from "@/lib/duel/outpostValleys";
import { outpostArt } from "./outpostArt";
import { blockfallArt, BF_WORLD_H, BF_WORLD_W } from "./blockfall.renderer";
import { alleyRollArt, AR_WORLD_H, AR_WORLD_W } from "./alleyroll.renderer";
import { drawCurling } from "./curling.renderer";
import { CURLING_H, CURLING_W, curlingWorldHFor, type CurlingState } from "./curling";
import { drawPool } from "./pool.renderer";
import { POOL_H, POOL_W, type PoolState } from "./pool";
import { drawMinigolf } from "./minigolf.renderer";
import { MINIGOLF_H, MINIGOLF_W, type MinigolfState } from "./minigolf";
import { replayRallyRun } from "@/lib/duel/rally";
import { replaySliceRun } from "@/lib/duel/slice";
import { replayBubbleRun } from "@/lib/duel/bubble";
import { replayBeatRun } from "@/lib/duel/beat";
import { replaySnakeRun } from "@/lib/duel/snake";
import { replayCrossRun } from "@/lib/duel/cross";
import { crossWorldHFor } from "./cross";
import { replayWavefrontRun } from "@/lib/duel/wavefront";
import { replayFlipRun } from "@/lib/duel/flip";
import { replayFlipRaceRun } from "@/lib/duel/flipRace";
import { FLIP_REV_RACE, isFrState } from "./flipRace";
import { drawFr, frNewView } from "./flipRace.renderer";
import { replayJunctionRun } from "@/lib/duel/junction";
import { replayReactorRun } from "@/lib/duel/reactor";
import { reactorArtGame, reactorRevealArt } from "./reactor.renderer";
import { replayInkBridgeRun } from "@/lib/duel/inkBridge";
import { replayBurstRun } from "@/lib/duel/burst";
import { replayOrbitRun } from "@/lib/duel/orbit";
import { replaySwingRun } from "@/lib/duel/swing";
import { replaySnipRun } from "@/lib/duel/snip";
import { replayTiltRun } from "@/lib/duel/tilt";
import { tiltWorldHFor } from "./tilt";
import { replayBallTrackRun } from "@/lib/duel/ballTrack";
import { replayWhackRun } from "@/lib/duel/whack";
import { replayClayRun } from "@/lib/duel/clayShoot";
import { replayTenDropRun, tenStagesOf } from "@/lib/duel/tenDrop";
import { replayWordfallRun } from "@/lib/duel/wordfall";
import { replayColourClashRun } from "@/lib/duel/colourClash";
import { clashVariantOf } from "@/lib/arcade/colourClash";
import { levelOfPuzzle } from "@/lib/levels/levels";

export interface ArcadeRevealRenderer {
  /** The game's own accent colour for tiles and the track. */
  accent: string;
  worldW: number;
  worldH: number;
  /** Tuning E: the world height of this stored round when it differs by revision (taller worlds); else worldH. */
  heightFor?: (puzzle: PuzzleData) => number;
  /** Draws the final tick into a worldW × revealWorldH(renderer, puzzle) context. */
  drawFinal: (ctx: CanvasRenderingContext2D, puzzle: PuzzleData, answer: string, presentation?: "reveal" | "demo") => { x: number; y: number } | null;
}

/** The world height a stored round's reveal and demo draw at (Tuning E's taller worlds by revision). */
export function revealWorldH(renderer: ArcadeRevealRenderer, puzzle: PuzzleData | null | undefined): number {
  return puzzle && renderer.heightFor ? renderer.heightFor(puzzle) : renderer.worldH;
}

const GOLD = "#F5B82E";
const FP = 256;

interface Drawable<S> {
  draw: (ctx: CanvasRenderingContext2D, state: S, size: { width: number; height: number }) => void;
}

/** A game drawn by its own `draw` at world size from the replayed final state. */
/** Swish's reveal art: today's stamp in its signed office, a binRev 10 or 11 state on the comeback's pier, every older one on its own fairground. */
const swishRevealArt: Drawable<BinTossState> = {
  draw: (ctx, state, size) => {
    const sw = state as SwState;
    if (sw.sw === SW_MARK && swSignedLook(sw)) drawSwishLook(ctx, sw, size, swNewView("normal"), true);
    else if (sw.sw === SW_MARK) drawSwish(ctx, state, size, swNewView(swLevelOf(["easy", "normal", "hard", "expert"][sw.level])));
    else binTossGame.draw(ctx, state, size);
  },
};

function simple<S>(
  accent: string,
  worldW: number,
  worldH: number,
  game: Drawable<S>,
  replay: (puzzle: PuzzleData, answer: string) => { state: S },
  focus?: (state: S) => { x: number; y: number } | null,
  revealGame: Drawable<S> = game,
  heightFor?: (puzzle: PuzzleData) => number,
  drawDemo?: (ctx: CanvasRenderingContext2D, state: S, size: { width: number; height: number }, answer: string) => void,
): ArcadeRevealRenderer {
  return {
    accent,
    worldW,
    worldH,
    ...(heightFor ? { heightFor } : {}),
    drawFinal: (ctx, puzzle, answer, presentation = "reveal") => {
      const { state } = replay(puzzle, answer);
      const size = { width: worldW, height: heightFor ? heightFor(puzzle) : worldH };
      if (presentation === "demo" && drawDemo) drawDemo(ctx, state, size, answer);
      else (presentation === "demo" ? game : revealGame).draw(ctx, state, size);
      return focus ? focus(state) : null;
    },
  };
}

/**
 * Tenfall's play art at world size: drawTenDrop paints in CSS px on a canvas of
 * `ratio` device px each, so the ratio is the context's current uniform scale
 * (the reveal's devicePixelRatio, or the demo's dpr × fit scale).
 */
function drawTenDropArt(ctx: CanvasRenderingContext2D, state: TenDropState, size: { width: number; height: number }): void {
  const ratio = typeof ctx.getTransform === "function" ? ctx.getTransform().a || 1 : 1;
  drawTenDrop(ctx, state, size, ratio, typeof performance !== "undefined" ? performance.now() : 0, (state.scoreRev ?? 0) >= TEN_DROP_LANE_REV);
}

const seedOf = (puzzle: PuzzleData): number => ("seed" in puzzle ? Number(puzzle.seed) : 1);

/**
 * Bastion: bastionRev 2's final field (the tank game's own art, 390 × 720); an original (unstamped) round draws the old
 * turret's final frame (390 × 620) through its own sim, as it would have.
 */
const bastionTankRound = (p: PuzzleData) => p.type === "bastion" && isBastionTank(p.bastionRev);
const BASTION_REVEAL: ArcadeRevealRenderer = {
  accent: "#FF4D4D",
  worldW: BT2_WORLD_W,
  worldH: BT2_WORLD_H,
  heightFor: (p) => (bastionTankRound(p) ? BT2_WORLD_H : BAS_WORLD_H),
  drawFinal: (ctx, puzzle, answer) => {
    if (puzzle.type === "bastion" && isBastionValley(puzzle.bastionRev)) drawValley(ctx, replayBastionValleyRun(seedOf(puzzle), answer, (puzzle as { level?: unknown }).level, puzzle.bastionRev).state, { width: BT2_WORLD_W, height: BT2_WORLD_H });
    else if (bastionTankRound(puzzle)) bastionTankArtGame.draw(ctx, replayBastionTankRun(seedOf(puzzle), answer, puzzle.type === "bastion" ? puzzle.bastionRev : undefined, (puzzle as { level?: unknown }).level).state, { width: BT2_WORLD_W, height: BT2_WORLD_H });
    else bastionGame.draw(ctx, replayBastionRun(seedOf(puzzle), answer).state, { width: BAS_WORLD_W, height: BAS_WORLD_H });
    return null;
  },
};

export const ARCADE_REVEAL_RENDERERS: Record<string, ArcadeRevealRenderer> = {
  bastion: BASTION_REVEAL,
  // The Sports group (30 Oct 2026): each game's final frame at world size.
  homerun: simple(GOLD, HOMERUN_WORLD_W, HOMERUN_WORLD_H, homerunArtGame, (p, a) => replayHomerunRun(seedOf(p), a, p.type === "homerun" ? p.homerunRev : undefined, p.type === "homerun" ? p.level : undefined)),
  freekick: simple(GOLD, FREEKICK_WORLD_W, FREEKICK_WORLD_H, freekickArtGame, (p, a) => replayFreekickRun(seedOf(p), a, p.type === "freekick" ? p.freekickRev : undefined, p.type === "freekick" ? p.level : undefined)),
  racing: simple(GOLD, RACING_WORLD_W, RACING_WORLD_H, racingArtGame, (p, a) => replayRacingRun(seedOf(p), a, p.type === "racing" ? p.racingRev : undefined, p.type === "racing" ? p.racingLevel : undefined)),
  // Cards & Board: the final table, drawn by the game's own art.
  freecell: simple(GOLD, FC_WORLD_W, FC_WORLD_H, freecellArt, (p, a) => replayFreecellRun(seedOf(p), a, p.type === "freecell" ? p.freecellRev : undefined, levelOfPuzzle(p)), undefined, freecellArt, (p) => (p.type === "freecell" && p.freecellRev === FC_REV_COSTS ? signedHeightFor(FC_WORLD_W) : FC_WORLD_H)),
  tripeaks: simple(GOLD, TP_WORLD_W, TP_WORLD_H, tripeaksArt, (p, a) => replayTripeaksRun(seedOf(p), a, p.type === "tripeaks" ? p.tripeaksRev : undefined, levelOfPuzzle(p)), undefined, undefined, (p) => (p.type === "tripeaks" && p.tripeaksRev === TP_REV_PARK ? signedHeightFor(TP_WORLD_W) : TP_WORLD_H)),
  pokersquares: simple(GOLD, PS_WORLD_W, PS_WORLD_H, pokerSquaresArt, (p, a) => replayPokerSquaresRun(seedOf(p), a, p.type === "pokersquares" ? p.pokerSquaresRev : undefined)),
  // Ricochet: Moon Climb's (ricoRev 3) or the ninja wall-climb's (ricoRev 2) final frame; an unstamped round draws the original shaft.
  ricochet: {
    accent: NINJA_RED,
    worldW: NINJA_WORLD_W,
    worldH: NINJA_WORLD_H,
    heightFor: (p) => (p.type === "ricochet" && isNinjaRev(p.ricoRev) ? NINJA_WORLD_H : RICO_WORLD_H),
    drawFinal: (ctx, puzzle, answer) => {
      if (puzzle.type === "ricochet" && isMoonRev(puzzle.ricoRev)) {
        const { state } = replayMoonRun(seedOf(puzzle), answer, puzzle.ricoRev, puzzleLevel(puzzle));
        moonArtGame.draw(ctx, state, { width: NINJA_WORLD_W, height: NINJA_WORLD_H });
        return ninjaDrawPoint(state);
      }
      if (puzzle.type === "ricochet" && isNinjaRev(puzzle.ricoRev)) {
        const { state } = replayNinjaRun(seedOf(puzzle), answer);
        ninjaArtGame.draw(ctx, state, { width: NINJA_WORLD_W, height: NINJA_WORLD_H });
        return ninjaDrawPoint(state);
      }
      const { state } = replayRicoRun(seedOf(puzzle), answer);
      ricoGame.draw(ctx, state, { width: RICO_WORLD_W, height: RICO_WORLD_H });
      return null;
    },
  },
  fivehands: simple(GOLD, FH_WORLD_W, FH_WORLD_H, fiveHandsArt, (p, a) => replayFiveHandsRun(seedOf(p), a, p.type === "fivehands" ? p.fiveHandsRev : undefined, levelOfPuzzle(p)), undefined, undefined, (p) => (p.type === "fivehands" && p.fiveHandsRev === FH_REV_DRAFT ? signedHeightFor(FH_WORLD_W) : FH_WORLD_H)),
  pyramid: simple(GOLD, PY_WORLD_W, PY_WORLD_H, pyramidArt, (p, a) => replayPyramidRun(seedOf(p), a, p.type === "pyramid" ? p.pyramidRev : undefined, levelOfPuzzle(p))),
  nightshift: simple(GOLD, NS_WORLD_W, NS_WORLD_H, nightshiftArtGame(), (p, a) => replayNightshiftRun(seedOf(p), a, levelOfPuzzle(p), undefined, p.type === "nightshift" ? p.shiftRev : undefined)),
  golfsol: simple(GOLD, GS_WORLD_W, GS_WORLD_H, golfSolArt, (p, a) => replayGolfSolRun(seedOf(p), a, p.type === "golfsol" ? p.golfSolRev : undefined)),
  rummy: simple(GOLD, RUMMY_WORLD_W, RUMMY_WORLD_H, rummyRevealArt, (p, a) => replayRummyRun(seedOf(p), a, p.type === "rummy" ? p.rummyRev : undefined, levelOfPuzzle(p)), undefined, undefined, (p) => (p.type === "rummy" && p.rummyRev === RUMMY_REV_PAR ? signedHeightFor(RUMMY_WORLD_W) : RUMMY_WORLD_H)),
  muggins: simple(GOLD, MG_WORLD_W, MG_WORLD_H, mugginsArt, (p, a) => replayMugginsRun(seedOf(p), a, p.type === "muggins" ? p.mugginsRev : undefined)),
  blockfall: simple(GOLD, BF_WORLD_W, BF_WORLD_H, blockfallArt, (p, a) => replayBlockfallRun(seedOf(p), a, p.type === "blockfall" ? p.blockfallRev : undefined, puzzleLevel(p))),
  puckrush: simple(GOLD, 390, 730, puckRushRevealArt, (p, a) => replayPuckRushRun(seedOf(p), a, p.type === "puckrush" ? p.puckRev : undefined, puzzleLevel(p))),
  vertigo: simple(GOLD, 390, 730, vertigoRevealArt, (p, a) => replayVertigoRun(seedOf(p), a, p.type === "vertigo" ? p.vertigoRev : undefined, puzzleLevel(p))),
  alleyroll: simple(GOLD, AR_WORLD_W, AR_WORLD_H, alleyRollArt, (p, a) => replayAlleyRollRun(seedOf(p), a, p.type === "alleyroll" ? p.alleyRollRev : undefined, p.type === "alleyroll" ? p.level : undefined)),
  outpost: simple(GOLD, 359, 426, outpostArt, (p, a) => p.type === "outpost" && p.outpostRev === 3 ? replayValleysRun(seedOf(p), a, puzzleLevel(p)) : replayOutpostRun(seedOf(p), a, p.type === "outpost" ? p.outpostRev : undefined, puzzleLevel(p))),
  // hoverRev 16 (22 Dec 2026): the flight race's own sim and renderer; hoverRev 17 (31 Dec 2026): the skimming race's.
  hover: simple("#2ED3B7", 390, 560,
    { draw: (ctx, state: HoverState, size) => (isHoverSkim(state) ? drawHoverSkim(ctx, state, size) : isHoverRace(state) ? drawHoverRace(ctx, state, size) : hoverGame.draw(ctx, state, size)) },
    (p, a) => (p.type === "hover" && p.hoverRev === HOVER_REV_SKIM ? (replayHoverSkimRun(seedOf(p), a, puzzleLevel(p), p.raceBest) as never) : p.type === "hover" && p.hoverRev === HOVER_REV_RACE ? (replayHoverRaceRun(seedOf(p), a, puzzleLevel(p)) as never) : replayHoverRun(seedOf(p), a, p.type === "hover" ? p.hoverRev : undefined)),
    undefined,
    { draw: (ctx, state: HoverState, size) => (isHoverSkim(state) ? drawHoverSkim(ctx, state, size) : isHoverRace(state) ? drawHoverRace(ctx, state, size) : hoverRevealGame.draw(ctx, state, size)) },
    (p) => hoverWorldHFor(p.type === "hover" ? p.hoverRev : undefined)),
  skyline: simple(GOLD, 390, 560, skylineGame, (p, a) => replaySkylineRun(seedOf(p), a, p.type === "skyline" ? p.skylineRev : undefined, puzzleLevel(p)), undefined, skylineRevealGame, (p) => skylineWorldHFor(p.type === "skyline" ? p.skylineRev : undefined)),
  // binRev 7: the wider fairground (430 × 728) drawn at 390 wide, so 660 tall.
  // binRev 10 (Swish's comeback, 18 Dec 2026): the pier drawn by its own art, 390 × 792 like the play screen.
  bintoss: simple("#2ED3B7", 390, 560, swishRevealArt, (p, a) => replayBinTossRun(seedOf(p), a, p.type === "bintoss" ? p.binRev : undefined, p.type === "bintoss" ? p.level : undefined, p.type === "bintoss" ? p.swCalls : undefined), undefined, undefined,
    (p) => (p.type === "bintoss" && (p.binRev ?? 0) >= BINTOSS_REV_COMEBACK ? 792 : p.type === "bintoss" && binTossIsExpand(p.binRev) ? Math.round((390 * BINTOSS_V7_WORLD_H) / BINTOSS_V7_WORLD_W) : 560)),
  // bullRev 10 (Flightpath's comeback, 18 Dec 2026): the boss close up with all twelve arrows (reveal B's stage), 390 × 560.
  bullseye: simple(GOLD, 390, 560, { draw: (ctx, state, size) => ((state as unknown as FpState).fp === FP_MARK ? drawFlightReveal(ctx, state as unknown as FpState, size) : drawBullseye(ctx, state as never, size)) }, (p, a) =>
    p.type === "bullseye" && (p.bullRev ?? 0) >= 10 ? (replayFlight10Run(seedOf(p), a, p.level, p.bullRev) as never) : replayBullseyeRun(seedOf(p), a, p.type === "bullseye" ? p.winds : [], p.type === "bullseye" ? p.bullRev : undefined),
    // bullRev 8 (expansion E9) and 9 (the scoring standard): the taller range.
    undefined, undefined, (p) => (p.type === "bullseye" && (p.bullRev ?? 0) < 10 && bullseyeTallRev(p.bullRev) ? BULLSEYE_V8_WORLD_H : 560),
  ),
  // swerveRev 2 (Swerve's comeback, 18 Dec 2026): the open space after the field, the ship close up and the run's pills
  // (reveal B, frame 06), 390 × 600; an older round draws its own lanes' final frame (390 × 560), as its sim left it.
  swerve: simple("#2ED3B7", SWERVE_WORLD_W, SWERVE_WORLD_H,
    // swerveRev 6 (31 Dec 2026, the space race): the ship where its run ended, and how it ended.
    { draw: (ctx, state, size) => (isSvrState(state) ? drawSvrReveal(ctx, state, size) : (state as unknown as SvState).sv === SV_MARK ? drawSwerveReveal(ctx, state as unknown as SvState, size) : swerveGame.draw(ctx, state as never, size)) },
    (p, a) => (p.type === "swerve" && (p.swerveRev ?? 0) >= SWERVE_REV_RACE ? (replaySwerveRaceRun(seedOf(p), a, p.level, p.best, p.swerveRev ?? 6) as never) : p.type === "swerve" && (p.swerveRev ?? 0) >= SWERVE_REV_COMEBACK ? (replaySwerve2Run(seedOf(p), a, p.level, p.swerveRev) as never) : (replaySwerveRun(seedOf(p), a) as never)),
    undefined, undefined, (p) => (p.type === "swerve" && (p.swerveRev ?? 0) >= SWERVE_REV_COMEBACK ? 600 : SWERVE_WORLD_H)),
  matchup: simple(GOLD, 390, 560, matchupGame, (p, a) => replayMatchupRun(seedOf(p), a, p.type === "matchup" ? p.matchupRev : undefined, puzzleLevel(p)), undefined, undefined, (p) => matchupWorldHFor(p.type === "matchup" ? p.matchupRev : undefined)),
  breaker: {
    accent: GOLD,
    worldW: 390,
    worldH: 620,
    heightFor: (p) => in390(breakerWorldWFor(p.type === "breaker" ? p.brkRev : undefined), breakerWorldHFor(p.type === "breaker" ? p.brkRev : undefined)),
    drawFinal: (ctx, p, a) => {
      const rev = p.type === "breaker" ? p.brkRev : undefined;
      breakerArtGameFor(rev).draw(ctx, replayBreakerRun(seedOf(p), a, rev, puzzleLevel(p)).state, { width: 390, height: in390(breakerWorldWFor(rev), breakerWorldHFor(rev)) });
      return null;
    },
  },
  // pinRev 4 (E4) draws its own taller table (drawPinballAny reads the state's revision).
  // The Sports group (30 Oct 2026): each final state drawn by its own art, without the aim.
  minigolf: simple("#7FD58A", MINIGOLF_W, MINIGOLF_H, { draw: (ctx, s: MinigolfState) => drawMinigolf(ctx, s, null) }, (p, a) => replayMinigolfRun(seedOf(p), a, p.type === "minigolf" ? p.pars : undefined, p.type === "minigolf" ? p.golfRev : undefined, p.type === "minigolf" ? minigolfCourseOf(p) : {})),
  // Slipstream (Dec 2026): its own run picture (puzzles/slipstreamRunPicture.tsx) shows on the reveal; this draws the
  // final frame for the backdrop and the demo.
  slipstream: simple(GOLD, SLIPSTREAM_WORLD_W, SLIPSTREAM_WORLD_H, slipstreamArtGame(), (p, a) => {
    const d = slipstreamDealOf(p);
    return replaySlipstreamRun(d?.seed ?? seedOf(p), a, d?.level ?? null, d?.slipstreamRev);
  }),
  // Stampede (27 Dec 2026): its own run picture (puzzles/stampede.tsx) shows on the reveal; this draws the final frame for
  // the backdrop and the demo.
  stampede: simple(GOLD, 390, 792, stampedeArtGame(null, undefined, {}), (p, a) => (p.type === "stampede" ? replayStampedeRun(p.seed, a, p.level ?? null, p.stampedeRev) : replayStampedeRun(seedOf(p), a))),
  // curlRev 2 draws a shorter world (390 × 540; display only).
  // Downhill (Dec 2026): its own run picture (puzzles/downhillRunPicture.tsx) shows on the reveal; this draws the final
  // frame for the backdrop and the demo.
  downhill: simple(GOLD, DOWNHILL_WORLD_W, DOWNHILL_WORLD_H, downhillArtGame(), (p, a) => {
    const d = downhillDealOf(p);
    return replayDownhillRun(d?.seed ?? seedOf(p), a, d?.level ?? null, d?.downhillRev, d?.parAt);
  }),
  // Gold Rush (Dec 2026): the last cave as a map, lit, the route walked in gold (the demo draws the last frame of play).
  goldrush: simple(GOLD, GOLDRUSH_WORLD_W, GOLDRUSH_WORLD_H,
    { draw: (ctx, state: GoldrushState, size) => (isGoldrush2(state) ? drawGoldrushDepot(ctx, state, size) : goldrushArtGame().draw(ctx, state, size)) },
    (p, a) => {
      const d = goldrushDealOf(p);
      const seed = d?.seed ?? seedOf(p);
      if (d?.goldrushRev === GOLDRUSH_REV_DEEP) return replayGoldrush3Run(seed, a, d.level ?? null) as never;
      return d?.goldrushRev === GOLDRUSH_REV_DEPOT ? (replayGoldrush2Run(seed, a, d.level ?? null) as never) : replayGoldrushRun(seed, a, d?.level ?? null);
    },
    undefined,
    { draw: (ctx, state: GoldrushState, size) => (isGoldrush2(state) ? drawGoldrushDepot(ctx, state, size, true) : goldrushRevealArt.draw(ctx, state, size)) }),
  // Bring It Down (27 Dec 2026): the last block as the run left it.
  bringdown: simple("#FFD45E", 390, 700, bringdownRevealArt, (p, a) => replayBringdownRun(seedOf(p), a, puzzleLevel(p), undefined, p.type === "bringdown" ? p.bringdownRev : 1)),
  // Touchdown (Dec 2026): the last pad's world, its flight traced (cyan coasting, amber burning), START and the gust marked.
  touchdown: simple("#3DFFE0", TOUCHDOWN_WORLD_W, TOUCHDOWN_WORLD_H, touchdownArtGame(), (p, a) => {
    const d = touchdownDealOf(p);
    return replayTouchdownRun(d?.seed ?? seedOf(p), a, d?.level ?? null, undefined, d?.touchdownRev);
  }, undefined, touchdownRevealArt),
  // Past Lives (27 Dec 2026): every life's path at once, the last one gold.
  pastlives: simple("#4DF3FF", PAST_W, PAST_H, pastArtGame(), (p, a) => replayPastRun(seedOf(p), a, puzzleLevel(p), undefined, p.type === "pastlives" ? p.pastRev : undefined), undefined, { draw: drawPastRunPicture }),
  // Return to Sender (27 Dec 2026): the last moment over the city.
  sender: simple("#F5C64B", SENDER_W, SENDER_H, senderArtGame(), (p, a) => replaySenderRun(seedOf(p), a, puzzleLevel(p), undefined, p.type === "sender" ? p.senderRev : undefined)),
  // Swallow the Sun and Flail (Dec 2026): the last frame of the run; the way it went is the reveal's own picture (RunPicture).
  swallow: simple("#FFC94A", SWALLOW_W, SWALLOW_H, { draw: (ctx, state: SwallowState, size) => swallowArtGame().draw(ctx, state, size) }, (p, a) => {
    const d = swallowDealOf(p);
    return replaySwallowRun(d?.seed ?? seedOf(p), a, d?.level ?? null, undefined, d?.swallowRev);
  }),
  flail: simple("#FFC890", FLAIL_W, FLAIL_H, { draw: (ctx, state: FlailAnyState, size) => flailArtGame().draw(ctx, state, size) }, (p, a) => {
    const d = flailDealOf(p);
    return replayFlailRun(d?.seed ?? seedOf(p), a, d?.level ?? null, undefined, d?.flailRev);
  }),
  curling: simple("#E8C35A", CURLING_W, CURLING_H, { draw: (ctx, s: CurlingState) => drawCurling(ctx, s, null) }, (p, a) => replayCurlingRun(seedOf(p), a, p.type === "curling" ? p.curlRev : undefined, p.type === "curling" ? p.level : undefined), undefined, undefined, (p) => curlingWorldHFor(p.type === "curling" ? p.curlRev : undefined)),
  pool: simple("#3FA672", POOL_W, POOL_H, { draw: (ctx, s: PoolState) => drawPool(ctx, s, null) }, (p, a) => replayPoolRun(seedOf(p), a, p.type === "pool" ? p.poolRev : undefined, (p as { level?: unknown }).level)),
  pinball: simple("#FF4DFF", PIN_WORLD_W, PIN_WORLD_H, { draw: drawPinballAny }, (p, a) => replayPinballRun(seedOf(p), a, p.type === "pinball" ? p.pinRev : undefined, puzzleLevel(p)), undefined, undefined, (p) => pinballWorldHFor(p.type === "pinball" ? p.pinRev : undefined)),
  // Cards & Board (30 Oct 2026): the final board as the run left it.
  minesweeper: simple("#F2C75C", MINES_WORLD_W, MINES_WORLD_H, { draw: drawMinesweeper }, (p, a) => replayMinesweeperRun(seedOf(p), a, p.type === "minesweeper" ? p.minesRev : undefined)),
  mahjong: simple("#F2C75C", MAHJONG_WORLD_W, MAHJONG_WORLD_H, { draw: drawMahjong }, (p, a) => replayMahjongRun(seedOf(p), a, p.type === "mahjong" ? p.mahjongRev : undefined, levelOfPuzzle(p)), undefined, undefined, (p) => (p.type === "mahjong" && mahjongBridged(p.mahjongRev) ? signedHeightFor(MAHJONG_WORLD_W) : MAHJONG_WORLD_H)),
  rally: simple("#4D8CFF", 390, 620, rallyGame, (p, a) => replayRallyRun(seedOf(p), a, p.type === "rally" ? p.rallyRev : undefined, puzzleLevel(p)), undefined, rallyRevealGame, (p) => in390(rallyWorldWFor(p.type === "rally" ? p.rallyRev : undefined), rallyWorldHFor(p.type === "rally" ? p.rallyRev : undefined))),
  slice: simple("#C9CED6", 390, 620, sliceArtGame, (p, a) => replaySliceRun(seedOf(p), a, p.type === "slice" ? p.sliceRev : undefined), undefined, undefined, (p) => (p.type === "slice" && (p.sliceRev === SLICE_REV_EXPAND || p.sliceRev === SLICE_REV_BIG || p.sliceRev === SLICE_REV_STANDARD) ? Math.round((390 * SLICE_V9_H) / SLICE_V9_W) : sliceWorldHFor(p.type === "slice" ? p.sliceRev : undefined))),
  bubble: simple(GOLD, 390, 620, bubbleGame, (p, a) => replayBubbleRun(seedOf(p), a, p.type === "bubble" ? p.bubbleRev : undefined, (p as { level?: unknown }).level), undefined, undefined, (p) => bubbleWorldHFor(p.type === "bubble" ? p.bubbleRev : undefined), coralIntro),
  beat: simple(GOLD, 390, 620, beatGame, (p, a) => replayBeatRun(seedOf(p), a, p.type === "beat" ? p.beatRev : undefined, puzzleLevel(p)), undefined, undefined, (p) => beatWorldHFor(p.type === "beat" ? p.beatRev : undefined)),
  snake: simple("#2ED3B7", SNAKE_WORLD_W, SNAKE_WORLD_H, snakeGame, (p, a) => replaySnakeRun(seedOf(p), a, p.type === "snake" ? p.snakeRev : undefined, puzzleLevel(p)), undefined, undefined, (p) => snakeWorldHForRev(p.type === "snake" ? p.snakeRev : undefined)),
  cross: simple("#2ED3B7", 390, 580, crossGame, (p, a) => replayCrossRun(seedOf(p), a, p.type === "cross" ? p.crossRev : undefined, puzzleLevel(p)), undefined, crossRevealGame, (p) => crossWorldHFor(p.type === "cross" ? p.crossRev : undefined)),
  wavefront: simple(
    "#A78BFA",
    390,
    620,
    wavefrontGame,
    (p, a) => replayWavefrontRun(seedOf(p), a, p.type === "wavefront" ? p.wavRev : undefined, puzzleLevel(p)),
    (s) => ({ x: s.shipX, y: wavShipY(s) }),
    undefined,
    (p) => wavefrontWorldHFor(p.type === "wavefront" ? p.wavRev : undefined),
  ),
  // flipRev 8 (the expansion): the 730 px cave.
  // flipRev 19 (1 Jan 2027, the lava sprint): the cave where the run ended, down the tunnel.
  flip: simple("#FF4D5E", 390, 620, { draw: (ctx, state, size) => (isFrState(state) ? drawFr(ctx, state, size, frNewView(true)) : flipGame.draw(ctx, state as never, size)) }, (p, a) => p.type === "flip" && (p.flipRev ?? 0) >= FLIP_REV_RACE ? (replayFlipRaceRun(seedOf(p), a, puzzleLevel(p), p.best) as never) : (replayFlipRun(seedOf(p), a, p.type === "flip" ? p.flipRev : undefined, puzzleLevel(p)) as never), undefined, undefined, (p) => flipWorldHFor(p.type === "flip" ? p.flipRev : undefined)),
  // The Reactor (19 Dec 2026): the reveal draws the run as traces, one lane per system (#745 B); the demo the control room.
  reactor: simple("#22E4FF", 390, 660, reactorArtGame, (p, a) => replayReactorRun(seedOf(p), a, p.type === "reactor" ? p.reactorRev : undefined, p.type === "reactor" ? levelOfPuzzle(p) : undefined), undefined, reactorRevealArt),
  junction: simple("#22C55E", 390, 620, junctionGame, (p, a) => replayJunctionRun(seedOf(p), a, p.type === "junction" ? p.junctionRev : undefined), undefined, junctionRevealGame),
  inkbridge: simple("#2ED3B7", 390, 620, inkBridgeGame, (p, a) => replayInkBridgeRun(seedOf(p), a, p.type === "inkbridge" ? p.inkRev : undefined, (p as { level?: unknown }).level), undefined, inkBridgeGame, (p) => inkWorldHFor(p.type === "inkbridge" ? p.inkRev : undefined), rainbowIntro),
  burst: {
    accent: "#2ED3B7",
    worldW: 390,
    worldH: BURST_FLOOR_Y,
    heightFor: (p) => burstWorldHFor(p.type === "burst" ? p.burstRev : undefined),
    drawFinal: (ctx, p, a) => {
      const rev = p.type === "burst" ? p.burstRev : undefined;
      burstArtGameFor(rev, puzzleLevel(p)).draw(ctx, replayBurstRun(seedOf(p), a, rev, puzzleLevel(p)).state, { width: 390, height: burstWorldHFor(rev) });
      return null;
    },
  },
  orbit: {
    accent: GOLD,
    worldW: 390,
    worldH: 620,
    // orbitRev 8: the taller view; orbitRev 12: the wider 450 × 782 view, drawn into the 390-wide box at its own aspect.
    heightFor: (puzzle) => {
      const rev = puzzle.type === "orbit" ? puzzle.orbitRev : undefined;
      // orbitRev 12 is drawn taller than its framed view (orbitDrawHFor, display only).
      return in390(orbitWorldWFor(rev), orbitDrawHFor(rev));
    },
    drawFinal: (ctx, puzzle, answer) => {
      const { state } = replayOrbitRun(seedOf(puzzle), answer, puzzle.type === "orbit" ? puzzle.orbitRev : undefined, puzzle.type === "orbit" ? puzzle.planets : undefined, puzzle.type === "orbit" ? puzzle.holes : undefined, puzzle.type === "orbit" ? puzzle.extras : undefined, undefined, puzzle.type === "orbit" ? puzzle.level : undefined);
      const xpStart = puzzle.type === "orbit" && orbitXpRev(puzzle.orbitRev) ? orbitStartForPuzzle(puzzle) : null;
      if (xpStart) {
        // Visual reconstruction through the art sim (camera and effects observe every tick), as below.
        const run = decodeOrbitRun(answer);
        const checked = checkInputEvents(run.events, orbitRev3ArtGame.runTicks, orbitRev3ArtGame.inputRanges ?? []);
        const events = new Map(checked.events.map((event) => [event.t, event]));
        let visual: OrbitRev3State = xpStart();
        for (let tick = 1; tick <= state.tick; tick++) visual = orbitRev3ArtGame.step(visual, events.get(tick) ?? null);
        orbitRev3ArtGame.draw(ctx, visual, { width: 390, height: in390(orbitWorldWFor(ORBIT_REV_XP), orbitDrawHFor(ORBIT_REV_XP)) });
        return null;
      }
      if (puzzle.type === "orbit" && (puzzle.orbitRev === ORBIT_REV3 || puzzle.orbitRev === ORBIT_REV4 || puzzle.orbitRev === ORBIT_REV_BAND || puzzle.orbitRev === ORBIT_REV_TUNED || puzzle.orbitRev === ORBIT_REV_SWEPT || puzzle.orbitRev === ORBIT_REV_TALL || puzzle.orbitRev === ORBIT_REV_TARGET || puzzle.orbitRev === ORBIT_REV_STRICT) && puzzle.planets) {
        // Visual reconstruction only: scoring above still uses the original replay.
        const run = decodeOrbitRun(answer);
        const checked = checkInputEvents(run.events, orbitRev3ArtGame.runTicks, orbitRev3ArtGame.inputRanges ?? []);
        const events = new Map(checked.events.map(event => [event.t, event]));
        let visual: OrbitRev3State =
          puzzle.orbitRev === ORBIT_REV_STRICT
            ? initStrictFrom(decodeRev3Planets(puzzle.planets), ORBIT_REV3_WORLD_W, decodeOrbitHoles(puzzle.holes ?? []))
            : puzzle.orbitRev === ORBIT_REV_TARGET
            ? initTargetFrom(decodeRev3Planets(puzzle.planets), ORBIT_REV3_WORLD_W, decodeOrbitHoles(puzzle.holes ?? []))
            : puzzle.orbitRev === ORBIT_REV_TALL
            ? initTallFrom(decodeRev3Planets(puzzle.planets), ORBIT_REV3_WORLD_W, decodeOrbitHoles(puzzle.holes ?? []))
            : puzzle.orbitRev === ORBIT_REV_SWEPT
            ? initSweptFrom(decodeRev3Planets(puzzle.planets), ORBIT_REV3_WORLD_W, decodeOrbitHoles(puzzle.holes ?? []))
            : puzzle.orbitRev === ORBIT_REV_TUNED
            ? initTunedFrom(decodeRev3Planets(puzzle.planets), ORBIT_REV3_WORLD_W, decodeOrbitHoles(puzzle.holes ?? []))
            : puzzle.orbitRev === ORBIT_REV4 || puzzle.orbitRev === ORBIT_REV_BAND
            ? initRev4From(decodeRev3Planets(puzzle.planets), ORBIT_REV3_WORLD_W, decodeOrbitHoles(puzzle.holes ?? []))
            : initRev3From(decodeRev3Planets(puzzle.planets), ORBIT_REV3_WORLD_W);
        for (let tick = 1; tick <= state.tick; tick++) visual = orbitRev3ArtGame.step(visual, events.get(tick) ?? null);
        orbitRev3ArtGame.draw(ctx, visual, { width: 390, height: orbitWorldHFor(puzzle.orbitRev) });
        return null;
      }
      // Dispatches on the replayed state's own rev field (rev3 draws via the
      // camera-scrolled renderer; rev1/2 stay byte-identical) rather than
      // puzzle data, so this keeps working once rev3 reaches the server.
      orbitArtGameFor(state).draw(ctx, state, { width: 390, height: 620 });
      return (state as { rev?: number }).rev === 3 ? null : { x: state.x / FP, y: (state.y - state.camY) / FP };
    },
  },
  // swingRev 24 (the race through the forest): the forest where its run ended.
  swing: simple(GOLD, 390, 620,
    { draw: (ctx, state, size) => (isGrState(state) ? drawGrapplerRace(ctx, state, size, false) : swingGame.draw(ctx, state as never, size)) },
    (p, a) => p.type === "swing" && (p.swingRev ?? 0) >= SWING_REV_FOREST ? (replayGrapplerRun(seedOf(p), a, puzzleLevel(p), p.best) as never) : (replaySwingRun(seedOf(p), a, p.type === "swing" ? p.swingRev : undefined, undefined, puzzleLevel(p)) as never), undefined, undefined, (p) => (p.type === "swing" && (p.swingRev ?? 0) >= SWING_REV_FOREST ? 792 : swingRevealHFor(p.type === "swing" ? p.swingRev : undefined))),
  snip: {
    accent: "#E84A7F",
    worldW: SNIP_CONFIG.viewW,
    worldH: SNIP_H,
    heightFor: (puzzle) => snipWorldHFor(puzzle.type === "snip" ? puzzle.snipRev : undefined),
    drawFinal: (ctx, puzzle, answer) => {
      const state = replaySnipRun(seedOf(puzzle), answer, puzzle.type === "snip" ? puzzle.snipRev : undefined).state as SnipState;
      const camera = snipCamera(state, state.sx / FP - SNIP_CONFIG.viewW / 2, 1);
      drawSnip(ctx, state, { width: SNIP_CONFIG.viewW, height: snipWorldH(state) }, undefined, camera);
      return null;
    },
  },
  // tiltRev 8: the taller world (the art draws the expansion's camera from the state).
  tilt: simple("#2EC4B6", 440, 470, tiltGame, (p, a) => replayTiltRun(seedOf(p), a, p.type === "tilt" ? p.tiltRev : undefined, p.type === "tilt" ? p.level : undefined), undefined, tiltGame, (p) => tiltWorldHFor(p.type === "tilt" ? p.tiltRev : undefined)),
  balltrack: {
    accent: GOLD,
    worldW: BT_W,
    worldH: BT_H,
    // btRev 4: the taller board.
    heightFor: (puzzle) => ballTrackWorldHFor(puzzle.type === "balltrack" ? puzzle.btRev : undefined),
    drawFinal: (ctx, puzzle, answer) => {
      if (!isBallTrackArcade(puzzle)) return null;
      const state = replayBallTrackRun(puzzle.course, puzzle.seed, answer, puzzle.btRev).state as BtState;
      btArtDraw(ctx, puzzle.course, state);
      return null;
    },
  },
  whack: {
    accent: GOLD,
    worldW: 390,
    worldH: 560,
    drawFinal: (ctx, puzzle, answer) => {
      if (puzzle.type !== "whack") return null;
      const { state } = replayWhackRun(puzzle.seed, answer, puzzle.whackRev, puzzle.bonkLevel);
      const art = puzzle.whackRev === WHACK_REV_AGREED ? whackFairArtGame : (puzzle.whackRev ?? 0) >= WHACK_REV_LAWN ? whackLawnArtGame : whackGame;
      art.draw(ctx, state, { width: 390, height: 560 });
      return null;
    },
  },
  clayshoot: {
    accent: "#E8762C",
    worldW: CLAY_W,
    worldH: CLAY_H,
    // clayRev 6: the taller sky.
    heightFor: (puzzle) => clayWorldHFor(puzzle.type === "clayshoot" ? puzzle.clayRev : undefined),
    drawFinal: (ctx, puzzle, answer) => {
      if (puzzle.type !== "clayshoot") return null;
      const state = replayClayRun(puzzle.seed, answer, puzzle.clayRev, puzzle.pullLevel).state;
      clayArtGameFor(puzzle.clayRev, puzzle.pullLevel).draw(ctx, state, { width: CLAY_W, height: clayWorldHFor(puzzle.clayRev) });
      return null;
    },
  },
  // Tenfall's polished board (tenDrop.renderer.ts), as in play; it draws in device px from the context's scale.
  // tenRev 4 (gold tiles) rides in the start state, so the final board shows its gold tiles.
  tendrop: simple(GOLD, TD_W, TD_H, { draw: drawTenDropArt }, (p, a) => replayTenDropRun(seedOf(p), a, p.type === "tendrop" ? p.tenRev : undefined, p.type === "tendrop" ? tenStagesOf(p) : undefined)),
  wordfall: {
    accent: "#D4A84A",
    worldW: WF_W,
    worldH: WF_H,
    // wordfallRev 2 adds the Enter box under the well (a taller world).
    heightFor: (puzzle) => wfWorldHFor(puzzle.type === "wordfall" ? puzzle.wordfallRev : undefined),
    drawFinal: (ctx, puzzle, answer) => {
      if (puzzle.type !== "wordfall") return null;
      const rev = puzzle.wordfallRev;
      // The final well needs the word list; without it (a cold reload) draw the start well and fetch it.
      const state = wordfallDictReady()
        ? replayWordfallRun(puzzle.seed, answer, rev).state
        : (void loadWordfallDict().catch(() => undefined), wordfallGameFor(rev).init(puzzle.seed));
      wordfallArtGameFor(rev).draw(ctx, state, { width: WF_W, height: wfWorldHFor(rev) });
      return null;
    },
  },
  // Mixed Signals' polished lane board (colourClash.renderer.ts), as in play.
  stroop: {
    accent: GOLD,
    worldW: CLASH_WORLD_W,
    worldH: CLASH_WORLD_H,
    // clashRev 5: the taller board.
    heightFor: (p) => clashWorldHFor(p.type === "stroop" ? clashVariantOf(p) : 0),
    drawFinal: (ctx, p, a) => {
      const variant = p.type === "stroop" ? clashVariantOf(p) : 0;
      colourClashArtGameFor(variant).draw(ctx, replayColourClashRun(seedOf(p), a, variant).state, { width: CLASH_WORLD_W, height: clashWorldHFor(variant) });
      return null;
    },
  },
};
