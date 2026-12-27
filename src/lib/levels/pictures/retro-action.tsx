/**
 * The Retro and Action games' lever pictures (D5, 23 Nov 2026; the lever-picture slot of the polish plan's section 6.1,
 * src/lib/levels/leverPicture.tsx, which reads every `./pictures/*.tsx` file's `LEVER_PICTURES`). One component a game,
 * each in its own file under `./retro-action/`, drawn from that level's own settings (the tables the sims read), never a
 * hand-made image, so a picture cannot drift from its game. Breaker's is P2's (`./breaker.tsx`), so it is left out here.
 *
 * The entry shape is declared here too (`{ Picture, words }`, the slot's LeverPictureEntry), so this file stands on its
 * own until the slot's file is on main; nothing imports it until then.
 */
import type { ComponentType } from "react";

import type { Level } from "@/lib/levels/levels";

import { BastionPicture, bastionWords } from "./retro-action/bastion";
import { BeatPicture, beatWords } from "./retro-action/beat";
import { BlockfallPicture, blockfallWords } from "./retro-action/blockfall";
import { TouchdownPicture, touchdownWords } from "./retro-action/touchdown";
import { PastLivesPicture, pastLivesWords } from "./retro-action/pastlives";
import { SenderPicture, senderWords } from "./retro-action/sender";
import { FlailPicture, flailWords } from "./retro-action/flail";
import { SwallowPicture, swallowWords } from "./retro-action/swallow";
import { BurstPicture, burstWords } from "./retro-action/burst";
import { CrossPicture, crossWords } from "./retro-action/cross";
import { GoldrushPicture, goldrushWords } from "./retro-action/goldrush";
import { HoverPicture, hoverWords } from "./retro-action/hover";
import { OrbitPicture, orbitWords } from "./retro-action/orbit";
import { RallyPicture, rallyWords } from "./retro-action/rally";
import { RicochetPicture, ricochetWords } from "./retro-action/ricochet";
import { SnakePicture, snakeWords } from "./retro-action/snake";
import { StampedePicture, stampedeWords } from "./retro-action/stampede";
import { SwingPicture, swingWords } from "./retro-action/swing";
import { PinballPicture, pinballWords } from "./retro-action/pinball";
import { WavefrontPicture, wavefrontWords } from "./retro-action/wavefront";
import { StormPicture, stormWords } from "./retro-action/storm";
import { ChargebankPicture, chargebankWords } from "./retro-action/chargebank";
import { CircuitPicture, circuitWords } from "./retro-action/circuit";
import { DividePicture, divideWords } from "./retro-action/divide";
import { OneboltPicture, oneboltWords } from "./retro-action/onebolt";
import { HitmePicture, hitmeWords } from "./retro-action/hitme";

/** What the slot passes a picture: the level and how large it draws (`l` a game page's large level, `s` a row's tile). */
export interface RetroActionPictureProps {
  level: Level;
  size: "l" | "s";
}
export interface RetroActionPictureEntry {
  Picture: ComponentType<RetroActionPictureProps>;
  words?: (level: Level) => string;
}

export const LEVER_PICTURES: Partial<Record<string, RetroActionPictureEntry>> = {
  bastion: { Picture: BastionPicture, words: bastionWords },
  beat: { Picture: BeatPicture, words: beatWords },
  blockfall: { Picture: BlockfallPicture, words: blockfallWords },
  burst: { Picture: BurstPicture, words: burstWords },
  cross: { Picture: CrossPicture, words: crossWords },
  goldrush: { Picture: GoldrushPicture, words: goldrushWords },
  hover: { Picture: HoverPicture, words: hoverWords },
  orbit: { Picture: OrbitPicture, words: orbitWords },
  rally: { Picture: RallyPicture, words: rallyWords },
  ricochet: { Picture: RicochetPicture, words: ricochetWords },
  snake: { Picture: SnakePicture, words: snakeWords },
  stampede: { Picture: StampedePicture, words: stampedeWords },
  touchdown: { Picture: TouchdownPicture, words: touchdownWords },
  pastlives: { Picture: PastLivesPicture, words: pastLivesWords },
  sender: { Picture: SenderPicture, words: senderWords },
  swallow: { Picture: SwallowPicture, words: swallowWords },
  flail: { Picture: FlailPicture, words: flailWords },
  swing: { Picture: SwingPicture, words: swingWords },
  pinball: { Picture: PinballPicture, words: pinballWords },
  wavefront: { Picture: WavefrontPicture, words: wavefrontWords },
  storm: { Picture: StormPicture, words: stormWords },
  chargebank: { Picture: ChargebankPicture, words: chargebankWords },
  circuit: { Picture: CircuitPicture, words: circuitWords },
  divide: { Picture: DividePicture, words: divideWords },
  onebolt: { Picture: OneboltPicture, words: oneboltWords },
  hitme: { Picture: HitmePicture, words: hitmeWords },
};
