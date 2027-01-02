/**
 * Replay playback drawing (display only): each replayable game drawn from a
 * replayed sim state with its own live renderer — the same art (and shared
 * success effects) the player saw — at the stored round's world size. Mirrors
 * the "demo" presentation of revealRenderers.ts, but takes the state from the
 * replay timeline instead of re-running the round for every frame. Never
 * imported by a sim or the server.
 */
import type { PuzzleData } from "@/lib/duel/types";
import { levelOfPuzzle } from "@/lib/levels/levels";
import { ARCADE_REVEAL_RENDERERS, revealWorldH } from "@/lib/arcade/revealRenderers";

import { hoverArtGame } from "@/lib/arcade/hover.renderer";
import { HOVER_REV_RACE } from "@/lib/arcade/hoverRace";
import { drawHoverRace } from "@/lib/arcade/hoverRace.renderer";
import { HOVER_REV_SKIM } from "@/lib/arcade/hoverSkim";
import { drawHoverSkim } from "@/lib/arcade/hoverSkim.renderer";
import { skylineArtGame } from "@/lib/arcade/skyline.renderer";
import { binTossArtGame } from "@/lib/arcade/binTossArt.renderer";
import { drawBullseye } from "@/lib/arcade/bullseye.renderer";
import { FP_MARK, fpLevelOf, type FpState } from "@/lib/arcade/flight10";
import { drawFlight, fpNewView } from "@/lib/arcade/flight10.renderer";
import { matchupArtGame } from "@/lib/arcade/matchup.renderer";
import { breakerArtGameFor } from "@/lib/arcade/breaker.renderer";
import { pinballArtGameForAny } from "@/lib/arcade/pinball4.renderer";
import { drawMinesweeper } from "@/lib/arcade/minesweeper.renderer";
import { drawMahjong } from "@/lib/arcade/mahjong.renderer";
import { homerunArtGame } from "@/lib/arcade/homerun.renderer";
import { bastionGame } from "@/lib/arcade/bastion";
import { bastionTankArtGameFor } from "@/lib/arcade/bastionTank.renderer";
import { BASTION_REV_VALLEY, drawValley } from "@/lib/arcade/bastionValley.renderer";
import { freekickArtGame, withFreekickLook } from "@/lib/arcade/freekick.renderer";
import { withCardsLook } from "@/lib/arcade/cards/cards.renderer";
import { NO_LOOK, type GameLook } from "@/lib/arcade/skins/look";
import { drawRacingArt } from "@/lib/arcade/racing.renderer";
import { freecellArt } from "@/lib/arcade/cards/freecell.renderer";
import { tripeaksArt } from "@/lib/arcade/cards/tripeaks.renderer";
import { drawRummy } from "@/lib/arcade/cards/rummy.renderer";
import { pokerSquaresArt } from "@/lib/arcade/cards/pokerSquares.renderer";
import { fiveHandsArt } from "@/lib/arcade/cards/fiveHands.renderer";
import { ninjaArtGameFor } from "@/lib/arcade/ricochetNinja.renderer";
import { ricoGame } from "@/lib/arcade/ricochet";
import { isNinjaRev } from "@/lib/duel/ricochet";
import { pyramidArt } from "@/lib/arcade/cards/pyramid.renderer";
import { golfSolArt } from "@/lib/arcade/cards/golfSol.renderer";
import { nightshiftArtGame } from "@/lib/arcade/nightshift.renderer";
import { mugginsArt } from "@/lib/arcade/cards/muggins.renderer";
import { drawMinigolf } from "@/lib/arcade/minigolf.renderer";
import { drawPool } from "@/lib/arcade/pool.renderer";
import { drawCurling } from "@/lib/arcade/curling.renderer";
import { blockfallArt } from "@/lib/arcade/blockfall.renderer";
import { alleyRollArt } from "@/lib/arcade/alleyroll.renderer";
import { puckRushRevealArt } from "@/lib/arcade/puckrush.renderer";
import { vertigoRevealArt } from "@/lib/arcade/vertigo.renderer";
import { outpostArt } from "@/lib/arcade/outpostArt";
import { rallyArtGame } from "@/lib/arcade/rally.renderer";
import { sliceArtGame } from "@/lib/arcade/slice.renderer";
import { reactorArtGame } from "@/lib/arcade/reactor.renderer";
import { bubbleArtGame } from "@/lib/arcade/bubble.renderer";
import { beatArtGame } from "@/lib/arcade/beat.renderer";
import { snakeArtGame } from "@/lib/arcade/snake.renderer";
import { crossArtGame } from "@/lib/arcade/cross.renderer";
import { wavefrontArtGame } from "@/lib/arcade/wavefront.renderer";
import { flipArtGame } from "@/lib/arcade/flipArt.renderer";
import { FLIP_REV_RACE, type FrState } from "@/lib/arcade/flipRace";
import { drawFr, frNewView, type FrView } from "@/lib/arcade/flipRace.renderer";
import { junctionArtGame } from "@/lib/arcade/junction.renderer";
import { inkBridgeArtGame } from "@/lib/arcade/inkBridge.renderer";
import { burstArtGameFor } from "@/lib/arcade/burst.renderer";
import { orbitArtGame, orbitRev3ArtGame } from "@/lib/arcade/orbit.renderer";
import { orbitCameraObserve } from "@/lib/arcade/orbitCamera";
import { orbitRewardObserve } from "@/lib/arcade/orbitRewards.renderer";
import { swingArtGame } from "@/lib/arcade/swing.renderer";
import { isGrState } from "@/lib/arcade/grapplerRace";
import { drawGrapplerRace } from "@/lib/arcade/grapplerRaceEnd.renderer";
import { drawSnipArt } from "@/lib/arcade/snip.renderer";
import { snipCamera, snipWorldH, SNIP_CONFIG, type SnipState } from "@/lib/arcade/snip";
import { drawStormWatched, STORM_WORLD_H, STORM_WORLD_W } from "@/lib/arcade/storm.renderer";
import { TOUCHDOWN_WORLD_H, TOUCHDOWN_WORLD_W, touchdownArtGame } from "@/lib/arcade/touchdown.renderer";
import { pastRevOf } from "@/lib/arcade/pastlives";
import { pastArtGame } from "@/lib/arcade/pastlives.renderer";
import { senderRevOf } from "@/lib/arcade/sender";
import { senderArtGame } from "@/lib/arcade/sender.renderer";
import { touchdownRevOf } from "@/lib/arcade/touchdown";
import { flailArtGame } from "@/lib/arcade/flail.renderer";
import { swallowRevOf } from "@/lib/arcade/swallow";
import { swallowArtGame } from "@/lib/arcade/swallow.renderer";
import { downhillArtGame } from "@/lib/arcade/downhill.renderer";
import { slipstreamArtGame } from "@/lib/arcade/slipstream.renderer";
import { stampedeArtGame } from "@/lib/arcade/stampede.renderer";
import { goldrushArtGame } from "@/lib/arcade/goldrush.renderer";
import { isGoldrush2 } from "@/lib/arcade/goldrush2";
import { drawGoldrush2 } from "@/lib/arcade/goldrush2.renderer";
import { CB_WORLD_H, CB_WORLD_W, chargebankArtGame } from "@/lib/arcade/chargebank.renderer";
import { circuitArtGame, CT_WORLD_H, CT_WORLD_W } from "@/lib/arcade/circuit.renderer";
import { divideArtGame, divideWorldAt } from "@/lib/arcade/divide.renderer";
import { HM_H, HM_W } from "@/lib/arcade/hitme";
import { hitmeArtGame } from "@/lib/arcade/hitme.renderer";
import { AR_H, AR_W } from "@/lib/arcade/allrounder";
import { rounderArtGame } from "@/lib/arcade/allrounder.renderer";
import { OB_H, OB_W } from "@/lib/arcade/onebolt";
import { oneboltArtGame } from "@/lib/arcade/onebolt.renderer";
import { drawLanding } from "@/lib/arcade/landing.renderer";
import { bringdownRevealArt } from "@/lib/arcade/bringdown.renderer";
import { FR_H, FR_W } from "@/lib/arcade/fragile";
import { drawFragile } from "@/lib/arcade/fragile.renderer";
import { LL_H, LL_W } from "@/lib/arcade/landing";
import { OM_H, OM_W } from "@/lib/arcade/onematchView";
import { drawOneMatch } from "@/lib/arcade/onematch.renderer";
import { drawTightFit, TF_H, TF_W } from "@/lib/arcade/tightfit.renderer";
import { tiltArtGame } from "@/lib/arcade/tiltArt.renderer";
import { btArtDraw } from "@/lib/arcade/ballTrackArt.renderer";
import { whackArtGame } from "@/lib/arcade/whack.renderer";
import { WHACK_REV_AGREED } from "@/lib/arcade/whack";
import { whackFairArtGame } from "@/lib/arcade/whackFair.renderer";
import { clayArtGameFor } from "@/lib/arcade/clayShoot.renderer";
import { drawTenDrop } from "@/lib/arcade/tenDrop.renderer";
import { wordfallArtGame } from "@/lib/arcade/wordfall.renderer";
import { clashVariantOf } from "@/lib/arcade/colourClash";
import { colourClashArtGameFor } from "@/lib/arcade/colourClash.renderer";
import { characterIn, characterOf, withCharacter } from "@/lib/arcade/cast/cast";
import { loadSuits } from "@/lib/arcade/cast/castSuit.renderer";
import { canvasRatio } from "@/lib/battery";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Size = { width: number; height: number };
type Draw = (ctx: CanvasRenderingContext2D, state: any, size: Size) => void;

const rev = (p: PuzzleData, key: string): number | undefined => {
  const value = (p as unknown as Record<string, unknown>)[key];
  return typeof value === "number" ? value : undefined;
};

/** A drawer for one stored round; holds presentation-only memory (a camera). */
export interface PlaybackDrawer {
  worldW: number;
  worldH: number;
  accent: string;
  /** Draws `state` into a worldW × worldH context. `jumped` resets eased cameras. */
  draw: (ctx: CanvasRenderingContext2D, state: any, jumped: boolean) => void;
  /** The same in a view of another shape, for a game whose own screen takes the phone's (src/lib/live/look/fit.ts). Only where its renderer can. */
  drawIn?: (ctx: CanvasRenderingContext2D, state: any, size: Size) => void;
}

const SIMPLE: Record<string, (p: PuzzleData, look: GameLook) => Draw> = {
  hover: (p) => (rev(p, "hoverRev") === HOVER_REV_SKIM ? drawHoverSkim : rev(p, "hoverRev") === HOVER_REV_RACE ? drawHoverRace : hoverArtGame.draw) as Draw,
  skyline: () => skylineArtGame.draw as Draw,
  bintoss: () => binTossArtGame.draw as Draw,
  // bullRev 10 on is another game (flight10.ts): its own live picture, on a view of its own (24 Dec 2026: it drew nothing here).
  bullseye: (p) => {
    const view = fpNewView(fpLevelOf(levelOfPuzzle(p)));
    return (ctx, state, size) => ((state as FpState).fp === FP_MARK ? drawFlight(ctx, state, size, view) : drawBullseye(ctx, state, size));
  },
  matchup: () => matchupArtGame.draw as Draw,
  breaker: (p) => breakerArtGameFor(rev(p, "brkRev")).draw as Draw,
  pinball: (p) => pinballArtGameForAny(rev(p, "pinRev")).draw as Draw,
  minesweeper: () => drawMinesweeper as Draw,
  mahjong: () => drawMahjong as Draw,
  homerun: () => homerunArtGame.draw as Draw,
  bastion: (p) => (((p as { bastionRev?: number }).bastionRev ?? 1) >= BASTION_REV_VALLEY ? drawValley : ((p as { bastionRev?: number }).bastionRev ?? 1) >= 2 ? bastionTankArtGameFor((p as { bastionRev?: number }).bastionRev, (p as { level?: unknown }).level).draw : bastionGame.draw) as Draw,
  freekick: (_p, look) => ((ctx, s, size) => withFreekickLook(look, () => freekickArtGame.draw(ctx, s, size))) as Draw,
  racing: (_p, look) => ((ctx, s, size) => drawRacingArt(ctx, s, size, look)) as Draw,
  freecell: () => freecellArt.draw as Draw,
  tripeaks: (_p, look) => ((ctx, s, size) => withCardsLook(look, () => tripeaksArt.draw(ctx, s, size))) as Draw,
  pokersquares: (_p, look) => ((ctx, s, size) => withCardsLook(look, () => pokerSquaresArt.draw(ctx, s, size))) as Draw,
  fivehands: (_p, look) => ((ctx, s, size) => withCardsLook(look, () => fiveHandsArt.draw(ctx, s, size))) as Draw,
  ricochet: (p) => (isNinjaRev(rev(p, "ricoRev")) ? ninjaArtGameFor(rev(p, "ricoRev"), (p as { level?: unknown }).level).draw : ricoGame.draw) as Draw,
  pyramid: (_p, look) => ((ctx, s, size) => withCardsLook(look, () => pyramidArt.draw(ctx, s, size))) as Draw,
  golfsol: () => golfSolArt.draw as Draw,
  rummy: (_p, look) => ((ctx, s, size) => withCardsLook(look, () => drawRummy(ctx, s as never, size))) as Draw,
  nightshift: (p) => nightshiftArtGame(levelOfPuzzle(p), undefined, p.type === "nightshift" ? p.shiftRev : undefined).draw as Draw,
  muggins: () => mugginsArt.draw as Draw,
  curling: (_p, look) => ((ctx, s) => drawCurling(ctx, s, null, look)) as Draw,
  blockfall: () => blockfallArt.draw as Draw,
  alleyroll: () => alleyRollArt.draw as Draw,
  puckrush: () => puckRushRevealArt.draw as Draw,
  vertigo: () => vertigoRevealArt.draw as Draw,
  bringdown: () => bringdownRevealArt.draw as Draw,
  outpost: () => outpostArt.draw as Draw,
  pool: (_p, look) => ((ctx, s) => drawPool(ctx, s, null, false, look)) as Draw,
  minigolf: (_p, look) => ((ctx, s) => drawMinigolf(ctx, s, null, look)) as Draw,
  rally: () => rallyArtGame.draw as Draw,
  slice: () => sliceArtGame.draw as Draw,
  reactor: () => reactorArtGame.draw as Draw,
  touchdown: (p) => touchdownArtGame(levelOfPuzzle(p), touchdownRevOf(rev(p, "touchdownRev"))).draw as Draw,
  pastlives: (p) => pastArtGame(levelOfPuzzle(p), pastRevOf(rev(p, "pastRev")) ?? undefined).draw as Draw,
  sender: (p) => senderArtGame(levelOfPuzzle(p), senderRevOf(rev(p, "senderRev")) ?? undefined).draw as Draw,
  swallow: (p) => swallowArtGame(levelOfPuzzle(p), swallowRevOf(rev(p, "swallowRev"))).draw as Draw,
  flail: (p) => flailArtGame(levelOfPuzzle(p), p.type === "flail" ? p.flailRev : undefined).draw as Draw,
  downhill: (p) => downhillArtGame(levelOfPuzzle(p), rev(p, "downhillRev"), (p as { parAt?: number[] }).parAt).draw as Draw,
  slipstream: (p) => slipstreamArtGame(levelOfPuzzle(p), rev(p, "slipstreamRev")).draw as Draw,
  stampede: (p) => stampedeArtGame(levelOfPuzzle(p), rev(p, "stampedeRev"), {}).draw as Draw,
  goldrush: (p) => {
    const first = goldrushArtGame(levelOfPuzzle(p)).draw as Draw;
    return (ctx, state, size) => (isGoldrush2(state) ? drawGoldrush2(ctx, state, size) : first(ctx, state, size));
  },
  bubble: () => bubbleArtGame.draw as Draw,
  beat: () => beatArtGame.draw as Draw,
  snake: () => snakeArtGame.draw as Draw,
  cross: () => crossArtGame.draw as Draw,
  wavefront: () => wavefrontArtGame.draw as Draw,
  flip: () => flipArtGame.draw as Draw,
  junction: () => junctionArtGame.draw as Draw,
  inkbridge: () => inkBridgeArtGame.draw as Draw,
  burst: (p) => burstArtGameFor(rev(p, "burstRev")).draw as Draw,
  swing: () => ((ctx, state, size) => (isGrState(state) ? drawGrapplerRace(ctx, state, size, false) : swingArtGame.draw(ctx, state as never, size))) as Draw,
  tilt: () => tiltArtGame.draw as Draw,
  whack: (p) => (rev(p, "whackRev") === WHACK_REV_AGREED ? whackFairArtGame : whackArtGame).draw as Draw,
  clayshoot: (p) => clayArtGameFor(rev(p, "clayRev"), p.type === "clayshoot" ? p.pullLevel : undefined).draw as Draw,
  // Number polish (#47): the live Tenfall board draws through drawTenDrop on the presentation clock.
  tendrop: () =>
    ((ctx, state, size) =>
      drawTenDrop(
        ctx,
        state,
        size,
        canvasRatio(),
        performance.now(),
      )) as Draw,
  wordfall: () => wordfallArtGame.draw as Draw,
  // Speed & Attention polish (#48): Mixed Signals draws on the sim's lane grid through its art game.
  stroop: (p) => colourClashArtGameFor(clashVariantOf(p as never)).draw as Draw,
};

/** The games whose reveal is their own run picture (24 Dec 2026): no arcade reveal entry, so each names its world here. */
function ownWorldDrawer(puzzle: PuzzleData): PlaybackDrawer | null {
  const at = (worldW: number, worldH: number, accent: string, draw: Draw): PlaybackDrawer => {
    const size = { width: worldW, height: worldH };
    return { worldW, worldH, accent, draw: (ctx, state) => draw(ctx, state, size) };
  };
  const gold = "#F2C75C";
  if (puzzle.type === "chargebank") return at(CB_WORLD_W, CB_WORLD_H, gold, chargebankArtGame(levelOfPuzzle(puzzle), puzzle.bankRev).draw as Draw);
  if (puzzle.type === "circuit") return at(CT_WORLD_W, CT_WORLD_H, gold, circuitArtGame(undefined, levelOfPuzzle(puzzle), puzzle.circuitRev).draw as Draw);
  if (puzzle.type === "onebolt") return at(OB_W, OB_H, gold, oneboltArtGame(levelOfPuzzle(puzzle), puzzle.boltRev).draw as Draw);
  if (puzzle.type === "hitme") return at(HM_W, HM_H, gold, hitmeArtGame(levelOfPuzzle(puzzle), puzzle.hitRev).draw as Draw);
  if (puzzle.type === "allrounder") return at(AR_W, AR_H, gold, rounderArtGame(levelOfPuzzle(puzzle)).draw as Draw);
  if (puzzle.type === "divide") {
    const world = divideWorldAt(puzzle.divideRev);
    return at(world.w, world.h, gold, divideArtGame(levelOfPuzzle(puzzle), puzzle.divideRev).draw as Draw);
  }
  if (puzzle.type === "fragile") return at(FR_W, FR_H, gold, (ctx, state, size) => drawFragile(ctx, state, size));
  if (puzzle.type === "landing") return at(LL_W, LL_H, gold, (ctx, state) => drawLanding(ctx, state));
  if (puzzle.type === "onematch") return at(OM_W, OM_H, gold, (ctx, state) => drawOneMatch(ctx, state));
  if (puzzle.type === "tightfit") return at(TF_W, TF_H, gold, (ctx, state) => drawTightFit(ctx, state));
  return null;
}

/**
 * `look` (wave 2 skins, display only): the replayed player's own skin, card back and character with the viewer's world
 * theme (useRoundAnalysis builds it from the stored result's look); the default for everything else.
 */
export function makePlaybackDrawer(puzzle: PuzzleData, look: GameLook = NO_LOOK): PlaybackDrawer | null {
  const drawer = playbackDrawer(puzzle, look);
  const who = characterIn(puzzle.type, characterOf(look.character));
  if (!drawer || !who) return drawer;
  loadSuits(puzzle.type, who);
  const { drawIn } = drawer;
  return { ...drawer, draw: (...frame) => withCharacter(who, () => drawer.draw(...frame)), ...(drawIn ? { drawIn: (...frame) => withCharacter(who, () => drawIn(...frame)) } : {}) };
}

function playbackDrawer(puzzle: PuzzleData, look: GameLook): PlaybackDrawer | null {
  // The Storm (stormRev 2) keeps its own run picture for the reveal, so it has no arcade reveal entry: Follow and the
  // highlights draw it through its own renderer.
  if (puzzle.type === "storm") {
    const size = { width: STORM_WORLD_W, height: STORM_WORLD_H };
    return { worldW: STORM_WORLD_W, worldH: STORM_WORLD_H, accent: "#F2C75C", draw: (ctx, state) => drawStormWatched(ctx, state, size) };
  }
  const own = ownWorldDrawer(puzzle);
  if (own) return own;
  const reveal = ARCADE_REVEAL_RENDERERS[puzzle.type];
  if (!reveal) return null;
  const worldW = reveal.worldW;
  const worldH = revealWorldH(reveal, puzzle);
  const size = { width: worldW, height: worldH };
  const base = { worldW, worldH, accent: reveal.accent };
  if (puzzle.type === "snip") {
    let camera: number | null = null;
    return {
      ...base,
      draw: (ctx, state: SnipState, jumped) => {
        const centred = state.sx / 256 - SNIP_CONFIG.viewW / 2;
        camera = snipCamera(
          state,
          jumped || camera === null ? centred : camera,
          jumped || camera === null ? 1 : 1 / 30,
        );
        drawSnipArt(
          ctx,
          state,
          { width: SNIP_CONFIG.viewW, height: snipWorldH(state) },
          undefined,
          camera,
        );
      },
    };
  }
  // flipRev 19 (1 Jan 2027, the lava sprint): as he ran it while it plays, and a picture that stands still when paused or scrubbed.
  if (puzzle.type === "flip" && (puzzle.flipRev ?? 0) >= FLIP_REV_RACE) {
    let view: FrView | null = null;
    return {
      ...base,
      draw: (ctx, state: FrState, jumped) => {
        view = jumped ? null : (view ?? frNewView());
        drawFr(ctx, state, size, view ?? frNewView(true));
      },
    };
  }
  if (puzzle.type === "orbit") {
    const drawIn = (ctx: CanvasRenderingContext2D, state: any, view: Size) => {
      if ((state as { rev?: number }).rev === 3) {
        orbitCameraObserve(state);
        orbitRewardObserve(state);
        orbitRev3ArtGame.draw(ctx, state, view);
      } else orbitArtGame.draw(ctx, state, view);
    };
    return { ...base, draw: (ctx, state) => drawIn(ctx, state, size), drawIn };
  }
  if (puzzle.type === "balltrack") {
    const course = (puzzle as unknown as { course: Parameters<typeof btArtDraw>[1] }).course;
    return { ...base, draw: (ctx, state) => btArtDraw(ctx, course, state) };
  }
  const draw = SIMPLE[puzzle.type]?.(puzzle, look);
  if (!draw) return null;
  return { ...base, draw: (ctx, state) => draw(ctx, state, size), drawIn: draw };
}
