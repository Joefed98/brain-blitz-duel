import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { CareerHead } from "@/components/career/CareerParts";
import { MatchReport } from "@/components/career/MatchReport";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { OnlineOnly } from "@/components/offline/OnlineOnly";
import { EmptyState, SkeletonPage } from "@/design/components";
import { APP_NAME } from "@/lib/brand";
import { backOrHome } from "@/lib/nav/appBack";
import { isAborted, type RatedResult } from "@/lib/rated/backend";
import { backendNow, useRatedPlayOpen } from "@/lib/rated/ratedApi";

/**
 * /match-report?match=… (25 Dec 2026; docs/rated/career.md): one finished 1v1 ranked match, opened from the career page.
 * The server answers a match's own players only. Straight after a match the report is /rated?match=…&report=true
 * instead, over the result, where a rematch can still be asked for.
 */
type Search = { match?: string };

export const Route = createFileRoute("/match-report")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>): Search => (typeof search["match"] === "string" ? { match: search["match"].slice(0, 64) } : {}),
  head: () => ({
    meta: [{ title: `${APP_NAME} match report` }, { name: "robots", content: "noindex" }],
  }),
  component: MatchReportPage,
});

function MatchReportPage() {
  return (
    <OnlineOnly body="Match reports need a connection. Practice still works.">
      <MatchReportRoute />
    </OnlineOnly>
  );
}

function MatchReportRoute() {
  const router = useRouter();
  const { match } = Route.useSearch() as Search;
  const open = useRatedPlayOpen();
  const [now] = useState(() => Date.now());
  /** Undefined while it loads; null when there is no report to show. */
  const [result, setResult] = useState<RatedResult | null | "failed" | undefined>(undefined);
  const [asked, setAsked] = useState(0);
  useEffect(() => {
    let live = true;
    setResult(undefined);
    void (async () => {
      // A read that failed is not "there is no report": it says so and can be asked again.
      const r = match
        ? await backendNow()
            .then((backend) => (backend ? backend.result(match) : null))
            .catch(() => "failed" as const)
        : null;
      if (live) setResult(r === "failed" ? r : r && !isAborted(r) ? r : null);
    })();
    return () => {
      live = false;
    };
  }, [match, asked]);
  const back = () => backOrHome(router as never, "/career");
  return (
    <PhoneShell skin="profile" bare results slate>
      {result === undefined ? (
        <SkeletonPage label="Loading the match report" rows={5} />
      ) : result === "failed" ? (
        <div className="cr-page" data-match-report="failed">
          <CareerHead title="Match report" onBack={back} />
          <EmptyState layout="card" title="Couldn’t load the report" body="The match is safe. Check your connection and try again." action={{ label: "Try again", onClick: () => setAsked((n) => n + 1) }} />
        </div>
      ) : result === null ? (
        <div className="cr-page" data-match-report="none">
          <CareerHead title="Match report" onBack={back} />
          <EmptyState layout="card" title="No report" body="This match’s report isn’t available." action={{ label: "Back", onClick: back }} />
        </div>
      ) : (
        <MatchReport
          result={result}
          nowMs={now}
          onBack={back}
          onNext={open ? () => void router.navigate({ to: "/rated", search: { pick: result.match.pick, format: result.match.format } }) : undefined}
          onCareer={(player) => void router.navigate({ to: "/career", search: player ? { player } : {} })}
        />
      )}
    </PhoneShell>
  );
}
