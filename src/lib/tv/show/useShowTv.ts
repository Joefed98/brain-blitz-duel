import { useSyncExternalStore } from "react";
import { onRoomTv, readShowTv } from "@/lib/live/show/phoneShow";

/** Whether this room's TV is showing the game show now: what a phone then leaves to it (docs/live/tv-show.md, "What the phones do"). */
export const useShowTv = (): boolean => useSyncExternalStore(onRoomTv, readShowTv, () => false);
