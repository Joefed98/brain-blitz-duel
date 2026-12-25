import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";

import { CareerScreen } from "@/components/career/CareerScreen";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { OnlineOnly } from "@/components/offline/OnlineOnly";
import { APP_NAME } from "@/lib/brand";
import { backOrHome } from "@/lib/nav/appBack";
import { goToTab } from "@/components/app/AppTabBar";
import { useCareer } from "@/lib/rated/careerApi";
import { useRatedPlayOpen } from "@/lib/rated/ratedApi";

/**
 * /career (25 Dec 2026; docs/rated/career.md): your ranked history; with `?player=<public id or player number>`, another player's public
 * page. Reached from You's record, a leaderboard card, a friend's profile, a rival and the match report.
 */
type Search = { player?: string };

export const Route = createFileRoute("/career")({
  ssr: false,
  // The router reads `?player=142` as a number.
  validateSearch: (search: Record<string, unknown>): Search => {
    const player = typeof search["player"] === "number" ? String(search["player"]) : search["player"];
    return typeof player === "string" && player ? { player: player.slice(0, 64) } : {};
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
  const { player } = Route.useSearch() as Search;
  const { answer, retry } = useCareer(player);
  const open = useRatedPlayOpen();
  const [now] = useState(() => Date.now());
  return (
    <PhoneShell skin="profile" bare results slate>
      <CareerScreen
        key={player ?? "me"}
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
