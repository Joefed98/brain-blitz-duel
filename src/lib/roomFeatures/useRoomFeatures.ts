import { useEffect, useState } from "react";

import { anyFeatureBuilt, NO_FEATURES, type RoomFeatures } from "./features";

/** Asks the server what a room has (by its host), or with null what a room made on this phone would have. Never fails: no answer is none. */
export async function askRoomFeatures(roomId: string | null): Promise<RoomFeatures> {
  if (!anyFeatureBuilt()) return NO_FEATURES;
  try {
    const [{ roomFeaturesFn }, { ensureSession }] = await Promise.all([import("./features.functions"), import("@/lib/duel/session")]);
    await ensureSession();
    return (await roomFeaturesFn({ data: roomId === null ? {} : { roomId } })) ?? NO_FEATURES;
  } catch {
    return NO_FEATURES;
  }
}

/**
 * What this room has (by its host), or, with null, what a room made on this phone would have. All off and nothing asked in a build
 * without them. `undefined`: not yet (no room to ask about).
 */
export function useRoomFeatures(roomId: string | null | undefined): RoomFeatures {
  const [has, setHas] = useState<RoomFeatures>(NO_FEATURES);
  useEffect(() => {
    setHas(NO_FEATURES);
    if (roomId === undefined || !anyFeatureBuilt()) return;
    let live = true;
    void askRoomFeatures(roomId).then((answer) => live && setHas(answer));
    return () => {
      live = false;
    };
  }, [roomId]);
  return has;
}
