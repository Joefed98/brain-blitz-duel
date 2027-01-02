import { useEffect, useState } from "react";

import { anyFeatureBuilt, NO_FEATURES, type RoomFeatures } from "./features";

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
    void Promise.all([import("./features.functions"), import("@/lib/duel/session")])
      .then(async ([{ roomFeaturesFn }, { ensureSession }]) => {
        await ensureSession();
        return roomFeaturesFn({ data: roomId === null ? {} : { roomId } });
      })
      .then((answer) => live && answer && setHas(answer))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [roomId]);
  return has;
}
