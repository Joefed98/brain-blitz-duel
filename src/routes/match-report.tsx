import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { CareerHead } from "@/components/career/CareerParts";
import { MatchReport } from "@/components/career/MatchReport";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { OnlineOnly } from "@/components/offline/OnlineOnly";
import { RivalRecordPage } from "@/components/story/Rivals";
import { EmptyState, SkeletonPage } from "@/design/components";
import { APP_NAME } from "@/lib/brand";
import { backOrHome } from "@/lib/nav/appBack";
import { isAborted, type RatedResult } from "@/lib/rated/backend";
import { backendNow, useRatedPlayOpen } from "@/lib/rated/ratedApi";
import { useMatchStory, useOpenStory } from "@/lib/rated/storyApi";

/**
 * /match-report?match=… (25 Dec 2026; docs/rated/career.md): one finished 1v1 ranked match, opened from the career page.
 * The server answers a match's own players only. Straight after a match the report is /rated?match=…&report=true
 * instead, over the result, where a rematch can still be asked for.
 */
type Search = { match?: string; record?: true };

export const Route = createFileRoute("/match-report")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>): Search => (typeof search["match"] === "string" ? { match: search["match"].slice(0, 64), ...(search["record"] ? { record: true as const } : {}) } : {}),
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
  const { match, record } = Route.useSearch() as Search;
  const open = useRatedPlayOpen();
  const [now] = useState(() => Date.now());
  // Ranked story (docs/rated/story.md): the rival, the moment and the stars, where Ranked is open to this player.
  const story = useMatchStory(open && match ? match : null);
  const mine = useOpenStory();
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
  const next = (r: RatedResult) => (open ? () => void router.navigate({ to: "/rated", search: { pick: r.match.pick, format: r.match.format } }) : undefined);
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
      ) : record && story?.rival ? (
        <RivalRecordPage record={story.rival} result={result} tier={result.match.me.rank?.tier ?? null} nowMs={now} onBack={back} onReport={() => backOrHome(router as never, `/match-report?match=${result.match.id}`)} onNext={next(result)} />
      ) : (
        <MatchReport
          result={result}
          nowMs={now}
          onBack={back}
          onNext={next(result)}
          story={story}
          mine={mine}
          onRival={() => void router.navigate({ to: "/match-report", search: { match: result.match.id, record: true } })}
          onMoment={(moment) => void router.navigate({ to: "/career", search: { moment } })}
          onCareer={(player) => void router.navigate({ to: "/career", search: player ? { player } : {} })}
        />
      )}
    </PhoneShell>
  );
}
