import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";

import { AsyncRun, useRunWarm } from "@/components/async/runScreens";
import { OnlineOnly } from "@/components/offline/OnlineOnly";
import { TournamentEventScreen } from "@/components/tournaments/TournamentEvent";
import { Icon } from "@/design/components";
import { APP_NAME } from "@/lib/brand";
import { useHomeBed } from "@/lib/useScreenMusic";
import { parseEventId } from "@/lib/tournaments/rules";

/** One tournament (wave 4, W4b): /tournament?id=arena:2026-11-20:1300. Accounts see entry; play opens from here. */
export const Route = createFileRoute("/tournament")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>): { id?: string } => {
    const id = typeof search["id"] === "string" && parseEventId(search["id"]) ? (search["id"] as string) : undefined;
    return id ? { id } : {};
  },
  head: () => ({ meta: [{ title: `${APP_NAME} tournament` }, { name: "robots", content: "noindex" }] }),
  component: TournamentPage,
});

function TournamentPage() {
  useHomeBed();
  useRunWarm();
  const router = useRouter();
  const { id } = Route.useSearch();
  const [run, setRun] = useState<{ roomId: string; title: string } | null>(null);
  const back = () => void router.navigate({ to: "/tournaments" });
  if (run)
    return (
      <AsyncRun
        scoreAttack
        roomId={run.roomId}
        title={run.title}
        onDone={() => setRun(null)}
        leave={
          // As the Daily's: the full sentence on a button squeezed the round's title onto three lines (2 Jan 2027).
          <button type="button" onClick={() => setRun(null)} className="press tap-target -ml-2 flex items-center gap-1 px-2 jz-text-label font-semibold jz-em-name">
            <Icon name="back" size={18} className="-m-px" /> Event
          </button>
        }
      />
    );
  return (
    <OnlineOnly tabs="tournaments" live body="Tournaments need a connection.">
      <TournamentEventScreen
        eventId={id ?? ""}
        onBack={back}
        onRules={(kind) => void router.navigate({ to: "/tournament-rules", search: { kind: kind === "score_attack" || kind === "category_cup" || kind === "championship" ? kind : "arena" } })}
        onPlayScoreAttack={(roomId, title) => setRun({ roomId, title })}
      />
    </OnlineOnly>
  );
}
