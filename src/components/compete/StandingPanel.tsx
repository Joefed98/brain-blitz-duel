/**
 * Compete's standing panel (stage 10 PR 10.4; the gallery's Compete band): for a player rated play is open to, the
 * rated ladder exactly as before (RatedHome: the tier's emblem, tier word, the Joulz Rating, the bar to the next
 * division, the week's change, the season's end and gold Find a match; placement's pips during placement). For everyone
 * else, a panel that always has something to play alone (27 Dec 2026): today's Dailies first, with today's best place
 * for an account (the Daily top 100's own read, the better of Puzzle and Arcade; nothing for a guest) and gold "Play
 * today's Daily", Practice beside it; both Dailies done, or none to play, and Practice takes the gold. That ranked play
 * opens soon is the last, quiet line.
 */
import { useNavigate, useRouter } from "@tanstack/react-router";

import { Button, Skeleton } from "@/design/components";
import { goToTab } from "@/components/app/AppTabBar";
import { shownDailyStatus, useDailyStatus } from "@/components/daily/DailyCard";
import { RatedHome } from "@/components/rated/RatedHome";
import { useAccount } from "@/lib/account/accountApi";
import { ordinal } from "@/lib/duel/ordinal";
import type { DailyStatus } from "@/lib/duel/daily";
import { useKeptRoom } from "@/lib/keptRoom";
import { useDailyTopPlace } from "@/lib/leaderboards/dailyPlace";
import type { RatedStatus } from "@/lib/rated/backend";
import { useRatedAsking } from "@/lib/rated/ratedApi";

/** The calm panel's words. */
export const CALM_STANDING_KICKER = "Play today";
export const CALM_STANDING_SOON = "Ranked play opens soon.";

/** The panel's title and what its gold button starts: a Daily still to play, else Practice (always open). */
export function calmStandingPlay(daily: Pick<DailyStatus, "available" | "puzzle" | "arcade">): { title: string; gold: "daily" | "practice" } {
  if (!daily.available) return { title: "Practice is open", gold: "practice" };
  if (daily.puzzle.state === "done" && daily.arcade.state === "done") return { title: "Both Dailies done", gold: "practice" };
  return { title: "Today’s Daily", gold: "daily" };
}

/** "214th": the better of the two boards' places today, or null with neither. */
export function bestDailyPlaceLine(puzzle: number | null | undefined, arcade: number | null | undefined): string | null {
  const places = [puzzle, arcade].filter((p): p is number => typeof p === "number" && p > 0);
  if (places.length === 0) return null;
  return `${ordinal(Math.min(...places))}`;
}

/** The line under the title with no place: the board's own reason (an account's), else what the Dailies are. */
export function calmStandingLine(note: string | null): string {
  return note ?? "Two Dailies a day: Puzzle and Arcade.";
}

export function StandingPanel({ rated }: { rated: RatedStatus | null }) {
  const room = useKeptRoom("ladder", "[data-rated-home]", useRatedAsking());
  if (rated) return <RatedHome />;
  if (room !== null) return <Skeleton kind="card" height={room} />;
  return <CalmStanding />;
}

function CalmStanding() {
  const navigate = useNavigate();
  const router = useRouter();
  const dailyNow = useDailyStatus();
  const daily = dailyNow.settled && dailyNow.status ? dailyNow.status : shownDailyStatus(dailyNow);
  const play = calmStandingPlay(daily);
  const isAccount = useAccount().kind === "account";
  const puzzle = useDailyTopPlace("puzzle", isAccount, "compete");
  const arcade = useDailyTopPlace("arcade", isAccount, "compete");
  const best = bestDailyPlaceLine(puzzle?.rank, arcade?.rank);
  return (
    <section aria-label={CALM_STANDING_KICKER} className="cp-standing cp-standing-calm jz-cut-lg" data-compete-standing="calm">
      <h2 className="cp-kicker">{CALM_STANDING_KICKER}</h2>
      <p className="cp-standing-title">{play.title}</p>
      {best ? (
        <p className="cp-standing-sub" data-compete-daily-place>
          Your best Daily place today: <b>{best}</b>
        </p>
      ) : (
        <p className="cp-standing-sub">{play.gold === "practice" ? "Every game is open to practise, any time." : calmStandingLine(isAccount ? (puzzle?.note ?? arcade?.note ?? null) : null)}</p>
      )}
      {play.gold === "daily" ? (
        <Button variant="gold" size={48} block onClick={() => void navigate({ to: "/daily" })} data-compete-daily>
          Play today’s Daily
        </Button>
      ) : null}
      <Button variant={play.gold === "practice" ? "gold" : "secondary"} size={48} block onClick={() => goToTab(router, "tournaments", "practice")} data-compete-practice>
        Practise a game
      </Button>
      <p className="cp-standing-soon">{CALM_STANDING_SOON}</p>
    </section>
  );
}
