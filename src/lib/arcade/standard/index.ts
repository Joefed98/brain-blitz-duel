/**
 * The arcade games on the scoring standard (arcadeStandard.ts, docs/arcade-standard/README.md): each game's spec (its parts
 * and their maximums, summing to 200) and its parts for a final state (null for a state on an older revision).
 * Read by the arcade reveal (breakdown lines), the "?" help and arcade-standard-check.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { StdPart, StdSpec } from "../arcadeStandard";
import * as skyline from "./skyline";
import * as bintoss from "./bintoss";
import * as bullseye from "./bullseye";
import * as pinball from "./pinball";
import * as rally from "./rally";
import * as bubble from "./bubble";
import * as beat from "./beat";
import * as minesweeper from "./minesweeper";
import * as mahjong from "./mahjong";
import * as homerun from "./homerun";
import * as freekick from "./freekick";
import * as racing from "./racing";
import * as freecell from "./freecell";
import * as tripeaks from "./tripeaks";
import * as pokersquares from "./pokersquares";
import * as fivehands from "./fivehands";
import * as ricochet from "./ricochet";
import * as pyramid from "./pyramid";
import * as golfsol from "./golfsol";
import * as rummy from "./rummy";
import * as nightshift from "./nightshift";
import * as muggins from "./muggins";
import * as minigolf from "./minigolf";
import * as pool from "./pool";
import * as curling from "./curling";
import * as storm from "./storm";
import * as chargebank from "./chargebank";
import * as circuit from "./circuit";
import * as blockfall from "./blockfall";
import * as alleyroll from "./alleyroll";
import * as downhill from "./downhill";
import * as slipstream from "./slipstream";
import * as stampede from "./stampede";
import * as puckrush from "./puckrush";
import * as vertigo from "./vertigo";
import * as goldrush from "./goldrush";
import * as touchdown from "./touchdown";
import * as bringdown from "./bringdown";
import * as fragile from "./fragile";
import * as pastlives from "./pastlives";
import * as sender from "./sender";
import * as flail from "./flail";
import * as swallow from "./swallow";
import * as outpost from "./outpost";
import * as bastion from "./bastion";
import * as landing from "./landing";
import * as onematch from "./onematch";
import * as tightfit from "./tightfit";
import * as swerve from "./swerve";
import * as divide from "./divide";
import * as hitme from "./hitme";
import * as allrounder from "./allrounder";
import * as onebolt from "./onebolt";
import * as reactor from "./reactor";
import * as breaker from "./breaker";
import * as hover from "./hover";
import * as snake from "./snake";
import * as inkbridge from "./inkbridge";

export interface ArcadeStdEntry {
  spec: StdSpec | null;
  /** The first stamp on the standard when the spec names a later one (its parts' labels are the same). */
  from?: number;
  /** The spec a given stamp was dealt on, where a later stamp changed the parts (else `spec` from `from` on). */
  specFor?: (rev: number) => StdSpec | null;
  parts: (state: any) => StdPart[] | null;
}

export const ARCADE_STANDARD: Readonly<Record<string, ArcadeStdEntry>> = {
  skyline,
  bintoss,
  bullseye,
  pinball,
  rally,
  bubble,
  beat,
  minesweeper,
  mahjong,
  homerun,
  freekick,
  racing,
  freecell,
  tripeaks,
  pokersquares,
  fivehands,
  ricochet,
  pyramid,
  golfsol,
  rummy,
  nightshift,
  muggins,
  minigolf,
  pool,
  curling,
  blockfall,
  alleyroll,
  outpost,
  bastion,
  downhill,
  slipstream,
  stampede,
  storm,
  chargebank,
  circuit,
  landing,
  onematch,
  tightfit,
  puckrush,
  vertigo,
  swerve,
  goldrush,
  touchdown,
  fragile,
  bringdown,
  pastlives,
  sender,
  swallow,
  flail,
  divide,
  onebolt,
  hitme,
  allrounder,
  reactor,
  breaker,
  hover,
  snake,
  inkbridge,
};

/** The standard parts of a final state, or null when the game or the state's revision is not on the standard. */
export function arcadeStdParts(type: string, state: unknown): StdPart[] | null {
  if (!state || typeof state !== "object") return null;
  return ARCADE_STANDARD[type]?.parts(state) ?? null;
}
