/**
 * Arcade diagnostics, shared by the phone and the server.
 *
 * The phone appends its own final counters to the run it submits, after a "~".
 * Every run decoder ignores everything after the "~", so the counters can never
 * change a replay; the server only stores them next to its own counters.
 */

import { beatCheckpoint } from "./beat";
import { landingCheckpoint } from "./landing";
import { oneMatchCheckpoint } from "./onematch";
import { tightFitCheckpoint } from "./tightfit";
import { binTossCheckpoint } from "./binToss";
import { brkCheckpoint } from "./breaker";
import { pinCheckpointAny } from "./pinball4";
import { minesCheckpoint } from "./minesweeper";
import { mahjongCheckpoint } from "./mahjong";
import { stormCheckpoint } from "./storm";
import { cbCheckpoint } from "./chargebank";
import { ctCheckpoint } from "./circuit";
import { divideCheckpoint } from "./divide";
import { hitmeCheckpoint } from "./hitme";
import { rounderCheckpoint } from "./allrounder";
import { oneboltCheckpoint } from "./onebolt";
import { fcCheckpoint } from "./cards/freecell";
import { nsCheckpoint } from "./nightshift";
import { tpCheckpoint } from "./cards/tripeaks";
import { rummyCheckpoint } from "./cards/rummy";
import { psCheckpoint } from "./cards/pokerSquares";
import { fhCheckpoint } from "./cards/fiveHands";
import { pyCheckpoint } from "./cards/pyramid";
import { gsCheckpoint } from "./cards/golfSol";
import { mgCheckpoint } from "./cards/muggins";
import { bubCheckpoint } from "./bubble";
import { bullseyeCheckpoint } from "./bullseye";
import { FP_MARK, fpCheckpoint, type FpState } from "./flight10";
import { crossCheckpoint } from "./cross";
import { dualCheckpoint } from "./dual";
import { hoverCheckpoint } from "./hover";
import { hoverRaceCheckpoint, isHoverRace } from "./hoverRace";
import { hoverSkimCheckpoint, isHoverSkim } from "./hoverSkim";
import { matchupCheckpoint } from "./matchup";
import { rallyCheckpoint } from "./rally";
import { ricoCheckpoint } from "./ricochet";
import { isMoonState, moonCheckpoint, ninjaCheckpoint, NINJA_REV } from "./ricochetNinja";
import { skylineCheckpoint } from "./skyline";
import { sliceCheckpoint } from "./slice";
import { rcCheckpoint } from "./reactor";
import { snakeCheckpoint } from "./snake";
import { stdCheckpoint } from "./steady";
import { swerveCheckpoint } from "./swerve";
import { SV_MARK, svCheckpoint, type SvState } from "./swerve2";
import { isSvrState, svrCheckpoint } from "./swerveRace";
import { whackCheckpoint } from "./whack";
import { tenDropCheckpoint } from "./tenDrop";
import { wordfallCheckpoint } from "./wordfall";
import { clayCheckpoint } from "./clayShoot";
import { wavCheckpoint } from "./wavefront";
import { basCheckpoint } from "./bastion";
import { bastionTankCheckpoint, BASTION_REV_TANK } from "./bastionTank";
import { isValley, valleyCheckpoint } from "./bastionValley";
import { roofCheckpoint } from "./rooftop";
import { flipCheckpoint } from "./flip";
import { frCheckpoint, isFrState } from "./flipRace";
import { juncCheckpoint } from "./junction";
import { inkCheckpoint } from "./inkBridge";
import { burstCheckpoint } from "./burst";
import { orbitCheckpoint } from "./orbit";
import { swingCheckpoint } from "./swing";
import { grCheckpoint, isGrState } from "./grapplerRace";
import { tiltCheckpoint } from "./tilt";
import { hotfloorCheckpoint } from "./hotFloor";
import { snipCheckpoint } from "./snip";
import { btCheckpoint } from "./ballTrack";
import { homerunCheckpoint } from "./homerun";
import { freekickCheckpoint } from "./freekick";
import { racingCheckpoint } from "./racing";
import { minigolfCheckpoint } from "./minigolf";
import { poolCheckpoint } from "./pool";
import { curlingCheckpoint } from "./curling";
import { bfCheckpoint } from "./blockfall";
import { arCheckpoint } from "./alleyroll";
import { downhillCheckpoint } from "./downhill";
import { slipstreamCheckpoint } from "./slipstream";
import { stCheckpoint } from "./stampede";
import { prCheckpoint } from "./puckrush";
import { VERTIGO_REV_ROLL, vgCheckpoint, type VgState } from "./vertigo";
import { vrCheckpoint, type VrState } from "./vertigoRoll";
import { goldrushCheckpoint } from "./goldrush";
import { goldrush2Checkpoint, isGoldrush2 } from "./goldrush2";
import { touchdownCheckpoint } from "./touchdown";
import { bringdownCheckpoint } from "./bringdown";
import { fragileCheckpoint } from "./fragile";
import { pastCheckpoint } from "./pastlives";
import { senderCheckpoint } from "./sender";
import { flailAnyCheckpoint } from "./flailGame";
import { swallowCheckpoint } from "./swallow";
import { opCheckpoint } from "./outpost";
import { OUTPOST_REV_VALLEYS, vyCheckpoint } from "./outpostValleys";
import type { InputDiag } from "./engine";
import { devDisplayAllowed } from "../devDisplay";

import type { ArcadeCounters } from "./diagnosticsWire";
export type { ArcadeCounters } from "./diagnosticsWire";
export { appendClientCounters, splitClientCounters } from "./diagnosticsWire";
import { splitClientCounters } from "./diagnosticsWire";

/** Vertigo's checkpoint: the rolling race (vertigoRev 4) has its own state. */
const vgCheckpointAny = (s: VgState) => (s.rev >= VERTIGO_REV_ROLL ? vrCheckpoint(s as unknown as VrState) : vgCheckpoint(s));

/* eslint-disable @typescript-eslint/no-explicit-any */
const SNAPSHOTS: Record<string, (state: any) => object> = {
  beat: beatCheckpoint,
  bintoss: binTossCheckpoint,
  minigolf: minigolfCheckpoint,
  pool: poolCheckpoint,
  curling: curlingCheckpoint,
  breaker: brkCheckpoint,
  pinball: pinCheckpointAny,
  minesweeper: minesCheckpoint,
  mahjong: mahjongCheckpoint,
  homerun: homerunCheckpoint,
  freekick: freekickCheckpoint,
  racing: racingCheckpoint,
  freecell: fcCheckpoint,
  tripeaks: tpCheckpoint,
  pokersquares: psCheckpoint,
  fivehands: fhCheckpoint,
  pyramid: pyCheckpoint,
  golfsol: gsCheckpoint,
  rummy: rummyCheckpoint,
  nightshift: nsCheckpoint,
  muggins: mgCheckpoint,
  blockfall: bfCheckpoint,
  alleyroll: arCheckpoint,
  puckrush: prCheckpoint,
  vertigo: vgCheckpointAny,
  // outpostRev 3 (the forked valleys) has its own state.
  outpost: (s: any) => (s && s.rev === OUTPOST_REV_VALLEYS ? vyCheckpoint(s) : opCheckpoint(s)),
  bubble: bubCheckpoint,
  // bullRev 10 (Flightpath's comeback) is its own sim (flight10.ts), marked by `fp`.
  bullseye: (s: any) => (s && (s as FpState).fp === FP_MARK ? fpCheckpoint(s) : bullseyeCheckpoint(s)),
  cross: crossCheckpoint,
  dual: dualCheckpoint,
  hover: (s: any) => (isHoverSkim(s) ? hoverSkimCheckpoint(s) : isHoverRace(s) ? hoverRaceCheckpoint(s) : hoverCheckpoint(s)),
  matchup: matchupCheckpoint,
  rally: rallyCheckpoint,
  // Ricochet: Moon Climb (ricoRev 3), the ninja wall-climb (ricoRev 2) or the original shaft.
  ricochet: (s: any) => (isMoonState(s) ? moonCheckpoint(s) : s && s.rev === NINJA_REV ? ninjaCheckpoint(s) : ricoCheckpoint(s)),
  skyline: skylineCheckpoint,
  slice: sliceCheckpoint,
  reactor: rcCheckpoint as never,
  snake: snakeCheckpoint,
  steady: stdCheckpoint,
  swerve: (s: any) => (isSvrState(s) ? svrCheckpoint(s) : s && (s as SvState).sv === SV_MARK ? svCheckpoint(s) : swerveCheckpoint(s)),
  whack: whackCheckpoint,
  tendrop: tenDropCheckpoint,
  wordfall: wordfallCheckpoint,
  clayshoot: clayCheckpoint,
  wavefront: wavCheckpoint,
  // bastionRev 2's state carries `rev`; the original Bastion's has none.
  bastion: (state: { rev?: number }) => (isValley(state) ? valleyCheckpoint(state) : (state.rev ?? 0) >= BASTION_REV_TANK ? bastionTankCheckpoint(state as never) : basCheckpoint(state as never)),
  rooftop: roofCheckpoint,
  flip: (s: any) => (isFrState(s) ? frCheckpoint(s) : flipCheckpoint(s)),
  junction: juncCheckpoint,
  inkbridge: inkCheckpoint,
  burst: burstCheckpoint,
  orbit: orbitCheckpoint,
  swing: (s: any) => (isGrState(s) ? grCheckpoint(s) : swingCheckpoint(s)),
  tilt: tiltCheckpoint,
  hotfloor: hotfloorCheckpoint,
  snip: snipCheckpoint,
  balltrack: btCheckpoint,
  downhill: downhillCheckpoint,
  slipstream: slipstreamCheckpoint,
  stampede: stCheckpoint,
  storm: stormCheckpoint, // Joulz, 18 Dec 2026
  chargebank: cbCheckpoint, // Joulz, 18 Dec 2026
  circuit: ctCheckpoint, // Joulz, 18 Dec 2026
  landing: landingCheckpoint,
  onematch: oneMatchCheckpoint,
  tightfit: tightFitCheckpoint,
  goldrush: (s: any) => (isGoldrush2(s) ? goldrush2Checkpoint(s) : goldrushCheckpoint(s)),
  touchdown: touchdownCheckpoint,
  fragile: fragileCheckpoint,
  bringdown: bringdownCheckpoint,
  pastlives: pastCheckpoint,
  sender: senderCheckpoint,
  swallow: swallowCheckpoint,
  flail: flailAnyCheckpoint,
  divide: divideCheckpoint, // Joulz, 19 Dec 2026
  onebolt: oneboltCheckpoint, // Action, 27 Dec 2026
  hitme: hitmeCheckpoint, // Cards & Board, 27 Dec 2026
  allrounder: rounderCheckpoint, // Sports, 2 Jan 2027
};

export const ARCADE_DIAG_KEYS: ReadonlySet<string> = new Set(Object.keys(SNAPSHOTS));

/** A game's counters straight from its sim state (the same fields as a checkpoint). */
export function arcadeCounters(key: string, state: unknown, score: number): ArcadeCounters {
  const snap = SNAPSHOTS[key];
  const out: ArcadeCounters = { score };
  if (!snap || !state) return out;
  for (const [name, value] of Object.entries(snap(state))) {
    if (name === "checksum") continue;
    if (typeof value === "number" && Number.isFinite(value)) out[name] = value;
  }
  return out;
}

export interface ArcadeDiag {
  received: number;
  clamped: number;
  dropped: number;
  first: InputDiag["first"];
  replayEndTick: number;
  desyncTick: number | null;
  replayMs: number;
  client: ArcadeCounters | null;
  server: ArcadeCounters;
}

interface DiagSource {
  inputDiag: InputDiag;
  replayTick: number;
  desyncTick: number | null;
  score: number;
  state: unknown;
}

export function buildArcadeDiag(
  key: string,
  run: DiagSource,
  rawAnswer: string,
  replayMs: number,
): ArcadeDiag {
  return {
    received: run.inputDiag.received,
    clamped: run.inputDiag.clamped,
    dropped: run.inputDiag.dropped,
    first: run.inputDiag.first,
    replayEndTick: run.replayTick,
    desyncTick: run.desyncTick,
    replayMs: Math.round(replayMs * 10) / 10,
    client: splitClientCounters(rawAnswer).counters,
    server: arcadeCounters(key, run.state, run.score),
  };
}

/** Visible diagnostics require the server-accepted practice dev key. */
export function devDiagnosticsOn(): boolean {
  return devDisplayAllowed();
}
