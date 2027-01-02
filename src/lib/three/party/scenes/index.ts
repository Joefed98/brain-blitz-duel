/** Each party game's picture on the TV. A new game adds its line here. */
import type { PartyType } from "@/lib/party/catalogue";
import type { PartyScene } from "../stage";

export const PARTY_SCENES: Readonly<Record<PartyType, () => Promise<{ scene: PartyScene }>>> = {
  offbalance: () => import("./offBalance") as unknown as Promise<{ scene: PartyScene }>,
  ringout: () => import("./ringOut") as unknown as Promise<{ scene: PartyScene }>,
  joinstorm: () => import("./storm") as unknown as Promise<{ scene: PartyScene }>,
  jumpstart: () => import("./jumpStart") as unknown as Promise<{ scene: PartyScene }>,
  lastfloor: () => import("./lastFloor") as unknown as Promise<{ scene: PartyScene }>,
  hotpotato: () => import("./hotPotato") as unknown as Promise<{ scene: PartyScene }>,
  brink: () => import("./brink") as unknown as Promise<{ scene: PartyScene }>,
  goldgrab: () => import("./goldGrab") as unknown as Promise<{ scene: PartyScene }>,
  deadstill: () => import("./deadStill") as unknown as Promise<{ scene: PartyScene }>,
  deflect: () => import("./deflect") as unknown as Promise<{ scene: PartyScene }>,
  blastmaze: () => import("./blastMaze") as unknown as Promise<{ scene: PartyScene }>,
  spitfire: () => import("./spitfire") as unknown as Promise<{ scene: PartyScene }>,
  goingup: () => import("./goingUp") as unknown as Promise<{ scene: PartyScene }>,
  bluff: () => import("./bluff") as unknown as Promise<{ scene: PartyScene }>,
  decoys: () => import("./decoys") as unknown as Promise<{ scene: PartyScene }>,
};
