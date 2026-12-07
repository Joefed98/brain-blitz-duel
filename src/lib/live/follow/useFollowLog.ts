import { useEffect, useRef } from "react";

import { registerFollowLog, type FollowLog } from "./log";

/** A playing stage's input log, for Follow (stage 3 PR 8; log.ts): registered while the stage is mounted. Read only. */
export function useFollowLog(read: () => FollowLog | null): void {
  const ref = useRef(read);
  ref.current = read;
  useEffect(() => registerFollowLog(() => ref.current()), []);
}
