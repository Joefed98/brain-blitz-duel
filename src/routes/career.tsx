import { createFileRoute, useRouter } from "@tanstack/react-router";
import { lazy, Suspense, useState } from "react";

import { CareerScreen } from "@/components/career/CareerScreen";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { OnlineOnly } from "@/components/offline/OnlineOnly";
import { APP_NAME } from "@/lib/brand";
import { backOrHome } from "@/lib/nav/appBack";
import { goToTab } from "@/components/app/AppTabBar";
import { useCareer } from "@/lib/rated/careerApi";
import { useRatedPlayOpen } from "@/lib/rated/ratedApi";
import { isStoryPage, type StorySearch } from "@/lib/rated/story";
import { useOpenStory } from "@/lib/rated/storyApi";
import { SkeletonPage } from "@/design/components";
import { isRegisteredType } from "@/lib/duel/arcadeGroups";

// The story's pages bring the replay engine: loaded when one is opened.
const StoryPages = lazy(() => import("@/components/story/StoryPages").then((m) => ({ default: m.StoryPages })));

/**
 * /career (25 Dec 2026; docs/rated/career.md): your ranked history; with `?player=<public id or player number>`, another player's public
 * page. Reached from You's record, a leaderboard card, a friend's profile, a rival and the match report.
 */
type Search = StorySearch & { player?: string; tab?: "games" | "rivals" };

export const Route = createFileRoute("/career")({
  ssr: false,
  // The router reads `?player=142` as a number.
  validateSearch: (search: Record<string, unknown>): Search => {
    const player = typeof search["player"] === "number" ? String(search["player"]) : search["player"];
    if (typeof player === "string" && player) return { player: player.slice(0, 64) };
    // Ranked story's pages (docs/rated/story.md), your own only.
    const word = (key: string) => (typeof search[key] === "string" && search[key] ? (search[key] as string).slice(0, 80) : null);
    const [season, game, moment, tab] = [word("season"), word("game"), word("moment"), word("tab")];
    if (moment) return { moment };
    if (search["moments"]) return { moments: true };
    if (game && isRegisteredType(game)) return { game };
    if (season) return { season, ...(search["told"] ? { told: true as const } : {}) };
    return tab === "games" || tab === "rivals" ? { tab } : {};
  },
  head: () => ({
    meta: [{ title: `${APP_NAME} career` }, { name: "description", content: `A ranked career on ${APP_NAME}.` }, { name: "robots", content: "noindex" }],
  }),
  component: CareerPage,
});

function CareerPage() {
  return (
    <OnlineOnly body="Career needs a connection. Practice still works.">
      <CareerRoute />
    </OnlineOnly>
  );
}

function CareerRoute() {
  const router = useRouter();
  const search = Route.useSearch() as Search;
  const { player, tab } = search;
  const { answer, retry } = useCareer(player);
  const story = useOpenStory();
  const open = useRatedPlayOpen();
  const [now] = useState(() => Date.now());
  if (isStoryPage(search))
    return (
      <PhoneShell skin="profile" bare results slate>
        <Suspense fallback={<SkeletonPage label="Loading your season" rows={6} />}>
          <StoryPages search={search} open={open} />
        </Suspense>
      </PhoneShell>
    );
  return (
    <PhoneShell skin="profile" bare results slate>
      <CareerScreen
        key={player ?? `me/${tab ?? ""}`}
        {...(tab ? { startOn: tab } : {})}
        story={player ? null : story}
        onStory={(page) => {
          window.scrollTo(0, 0);
          void router.navigate({ to: "/career", search: page });
        }}
        answer={answer}
        nowMs={now}
        onBack={() => backOrHome(router as never, "/profile")}
        onRetry={retry}
        onPlay={open ? () => goToTab(router, "profile", "play") : undefined}
        onReport={(match) => void router.navigate({ to: "/match-report", search: { match } })}
        onCareer={(id) => void router.navigate({ to: "/career", search: { player: id } })}
        onBadges={() => void router.navigate({ to: "/badges" })}
      />
    </PhoneShell>
  );
}
