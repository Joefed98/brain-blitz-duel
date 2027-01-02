import { partyStart } from "../party/start";
import type { PartySpec } from "../party/spec";
import { commonRoomGame, type CommonRoomDeal } from "./room";
import { commonSpots, CommonRoomTable } from "./room.table";

export const commonRoomSpec: PartySpec<CommonRoomDeal> = {
  type: "commonground", game: commonRoomGame, table: (sounds) => new CommonRoomTable(sounds), spots: commonSpots, hint: "Tap the picture both cards share", noun: ["card", "cards"], widest: 0.8,
  still: { state: () => partyStart(commonRoomGame), caption: "The whole room at one table. One card each, every deal." },
};
