import { createFileRoute, useRouter } from "@tanstack/react-router";

import { RankedRoster } from "@/components/career/RankedRoster";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { OnlineOnly } from "@/components/offline/OnlineOnly";
import { APP_NAME } from "@/lib/brand";
import { backOrHome } from "@/lib/nav/appBack";
import { useRankedRoster } from "@/lib/rated/rosterApi";

/**
 * /ranked-roster (2 Jan 2027; docs/rated/README.md "A rating for every game"): your own ranked games, strongest first.
 * Reached from You's record, under Career. It sits under the You tab: the tab bar stays, and the avatar or the You tab
 * goes back to You.
 */
export const Route = createFileRoute("/ranked-roster")({
  ssr: false,
  head: () => ({
    meta: [{ title: `${APP_NAME} ranked roster` }, { name: "description", content: `Your ranked games on ${APP_NAME}.` }, { name: "robots", content: "noindex" }],
  }),
  component: RankedRosterPage,
});

function RankedRosterPage() {
  return (
    <OnlineOnly body="Your ranked roster needs a connection. Practice still works.">
      <RosterRoute />
    </OnlineOnly>
  );
}

function RosterRoute() {
  const router = useRouter();
  const { answer, retry } = useRankedRoster();
  const you = () => backOrHome(router as never, "/profile");
  return (
    <PhoneShell tabs="profile" onTabHome={you}>
      <RankedRoster answer={answer} onYou={you} onRetry={retry} />
    </PhoneShell>
  );
}
