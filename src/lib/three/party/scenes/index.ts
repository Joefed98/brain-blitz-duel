/** Each party game's picture on the TV. A new game adds its line here. */
import type { PartyType } from "@/lib/party/catalogue";
import type { PartyScene } from "../stage";

export const PARTY_SCENES: Readonly<Record<PartyType, () => Promise<{ scene: PartyScene }>>> = {
  offbalance: () => import("./offBalance") as unknown as Promise<{ scene: PartyScene }>,
  ringout: () => import("./ringOut") as unknown as Promise<{ scene: PartyScene }>,
  storm: () => import("./storm") as unknown as Promise<{ scene: PartyScene }>,
  jumpstart: () => import("./jumpStart") as unknown as Promise<{ scene: PartyScene }>,
};
