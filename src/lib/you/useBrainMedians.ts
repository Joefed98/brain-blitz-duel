/**
 * The brain profile's UK medians on the phone (stage 10 PR 10.6): asked once an app open (the snapshot changes hourly),
 * held in memory only. The call's module loads with the first ask, not with the page. Until the server answers, or when it can't, there are no medians and the profile shows the
 * player's own shape alone.
 */
import { useEffect, useState } from "react";

import type { BrainMedians } from "./brainProfile";

let current: BrainMedians | null = null;
let asking: Promise<BrainMedians | null> | null = null;

function ask(): Promise<BrainMedians | null> {
  asking ??= import("./brainProfile.functions")
    .then(({ brainMediansFn }) => brainMediansFn())
    .then((answer) => {
      if (!answer || "busy" in answer) return null;
      current = { medians: answer.medians ?? {}, refreshedAt: answer.refreshedAt ?? null };
      return current;
    })
    .catch(() => null)
    .finally(() => {
      if (!current) asking = null;
    });
  return asking;
}

/** The medians that may show (family id → median), empty until the server answers. */
export function useBrainMedians(): Record<string, number> {
  const [medians, setMedians] = useState<Record<string, number>>(current?.medians ?? {});
  useEffect(() => {
    if (current) return;
    let live = true;
    void ask().then((answer) => {
      if (live && answer) setMedians(answer.medians);
    });
    return () => {
      live = false;
    };
  }, []);
  return medians;
}
