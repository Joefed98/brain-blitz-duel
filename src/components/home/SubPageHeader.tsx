import { useRouter } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { PageHead } from "@/design/components";

/**
 * Play's and Rooms' header (phase 2 step 3, 14 Nov 2026; mockups phone/play.png): Back and the page's one h1 (the shared PageHead). Back returns one screen when this page was pushed (from Home, Games or Play), else goes Home.
 */
export function SubPageHeader({ title, right, onBack }: { title: string; right?: ReactNode; /** A step inside a page: Back goes to the step before it. */ onBack?: () => void }) {
  const router = useRouter();
  const back = () => {
    if (onBack) return onBack();
    const state = (router.history?.location?.state ?? {}) as { fromPlayTab?: boolean };
    if (state.fromPlayTab) router.history.back();
    else void router.navigate({ to: "/", replace: true });
  };
  return <PageHead title={title} onBack={back} right={right} data={{ "data-subpage-header": "" }} />;
}

/** Opens one of Play's destinations, pushed so Back returns here. */
export function pushFrom(router: ReturnType<typeof useRouter>, to: string, search?: Record<string, string>): void {
  void router.navigate({ to: to as never, ...(search ? { search: search as never } : {}), state: { fromPlayTab: true } as never });
}
