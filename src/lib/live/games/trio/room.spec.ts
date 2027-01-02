import { partyStart } from "../party/start";
import type { PartySpec } from "../party/spec";
import { trioRoomGame, type TrioRoomDeal } from "./room";
import { TrioRoomTable, trioSpots } from "./room.table";

export const trioRoomSpec: PartySpec<TrioRoomDeal> = {
  type: "trio", game: trioRoomGame, table: (sounds) => new TrioRoomTable(sounds), spots: trioSpots, hint: "Tap three tiles that go together", noun: ["trio", "trios"], widest: 0.86,
  still: { state: () => partyStart(trioRoomGame), caption: "The whole room at one table. One trio each, every table." },
};
