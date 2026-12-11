import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

import { EmptyState } from "@/design/components";

/**
 * A page that could not load what it needs (journeys fixes, Dec 2026: B2, B4, B5, B13): the server or the
 * signal failed, so the page says so in plain words and offers Try again, instead of a skeleton that never
 * ends, "not found" for something that may well exist, or the fault's own text. Captain Joulz (EmptyState),
 * a title, one line, Try again (gold) and, unless `home` is false, Back home under it.
 *
 * Never shows an error's own message; records `error_shown` with a short `code` (never any text).
 */
export function LoadFailed({
  title,
  body,
  onRetry,
  busy = false,
  home = true,
  code = "load_failed",
  layout = "page",
}: {
  title: string;
  body: string;
  onRetry: () => void;
  /** A retry is under way: the button is told so and ignores taps. */
  busy?: boolean;
  /** A Back home under Try again (a page that is a state of a larger screen leaves it out). */
  home?: boolean;
  /** The analytics code. */
  code?: string;
  layout?: "page" | "card";
}) {
  const navigate = useNavigate();
  useEffect(() => {
    void import("@/lib/analytics/clientEvents").then(({ trackClientEvent }) =>
      trackClientEvent("error_shown", { props: { code } }),
    );
  }, [code]);
  return (
    <EmptyState
      data-load-failed
      heading={layout === "card" ? 2 : 1}
      layout={layout}
      pose="ready"
      tone="alert"
      title={title}
      body={body}
      action={{
        label: busy ? "Trying again" : "Try again",
        onClick: () => {
          if (!busy) onRetry();
        },
        data: { "data-load-retry": "", ...(busy ? { "aria-busy": "true" } : {}) },
      }}
      secondary={home ? { label: "Back home", onClick: () => void navigate({ to: "/" }), data: { "data-error-home": "" } } : undefined}
    />
  );
}
