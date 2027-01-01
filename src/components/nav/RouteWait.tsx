import { useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { LoadingLine } from "@/design/components/LoadingMark";

const destinations: Record<string, string> = {
  "/": "Home",
  "/practice": "Games",
  "/daily": "the Daily",
  "/profile": "your profile",
  "/shop": "the shop",
  "/settings": "settings",
  "/rooms": "rooms",
  "/tournaments": "Compete",
  "/leaderboards": "leaderboards",
  "/rated": "Ranked",
  "/account": "your account",
};

/** A cold route chunk can take longer than a normal slide. Keep the page and its
 * Back action live. The destination takes over as soon as it has a screen. */
export function RouteWait() {
  const pending = useRouterState({
    select: ({ isLoading, location, resolvedLocation }) =>
      isLoading && resolvedLocation && location.pathname !== resolvedLocation.pathname
        ? location.pathname
        : null,
  });
  const [shown, setShown] = useState<string | null>(null);
  useEffect(() => {
    if (!pending) return;
    const timer = window.setTimeout(() => setShown(pending), 350);
    return () => {
      window.clearTimeout(timer);
      setShown(null);
    };
  }, [pending]);
  if (!pending || pending !== shown) return null;
  const name = pending.startsWith("/duel/") ? "the room" : destinations[pending];
  return (
    <div className="jz-route-wait jz-panel" role="status">
      <LoadingLine label={name ? `Opening ${name}` : "Loading"} size={24} />
    </div>
  );
}
