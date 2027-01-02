import { Suspense, lazy, useEffect, type ComponentProps } from "react";

import { PhoneShell } from "@/components/duel/PhoneShell";
import { SkeletonPage } from "@/design/components";

/**
 * An async run's round and results screens for the pages that only sometimes show them (2 Jan 2027, the fault hunt): a
 * challenge link, one game's challenge, the archive, a tournament. Those pages carried the round's screens in their own
 * code, and the results screen carries every game's answer board, so a friend opening a challenge on a slow phone looked
 * at nothing for six seconds while 700 files arrived. The Daily was cured the same way (speed fix F12); this is that cure
 * for the rest: the page comes alone, the round's screens once it has been drawn (`useRunWarm`) or at the tap that plays.
 */
const loadRun = () => import("@/components/async/AsyncRun");
const loadResults = () => import("@/components/async/AsyncResults");
const Run = lazy(() => loadRun().then((m) => ({ default: m.AsyncRun })));
const Results = lazy(() => loadResults().then((m) => ({ default: m.AsyncResults })));

export const warmAsyncRun = () => void loadRun().catch(() => undefined);

/** The round's screens, once this page has been drawn and the phone is idle. */
export function useRunWarm(): void {
  useEffect(() => {
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(warmAsyncRun, { timeout: 2000 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = window.setTimeout(warmAsyncRun, 800);
    return () => window.clearTimeout(timer);
  }, []);
}

const Opening = ({ label }: { label: string }) => (
  <PhoneShell skin="play">
    <SkeletonPage label={label} rows={3} card />
  </PhoneShell>
);

export const AsyncRun = (props: ComponentProps<typeof Run>) => (
  <Suspense fallback={<Opening label="Loading the round" />}>
    <Run {...props} />
  </Suspense>
);

export const AsyncResults = (props: ComponentProps<typeof Results>) => (
  <Suspense fallback={<Opening label="Loading your results" />}>
    <Results {...props} />
  </Suspense>
);
