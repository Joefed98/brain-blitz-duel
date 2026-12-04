/**
 * Compete's standing panel (stage 10 PR 10.4; the gallery's Compete band): for a player rated play is open to, the
 * rated ladder exactly as before (RatedHome: the tier's emblem, tier word, the Joulz Rating, the bar to the next
 * division, the week's change, the season's end and gold Find a match; placement's pips during placement). For everyone
 * else, a calm panel: when ranked play opens, today's best Daily place for an account (the Daily top 100's own read,
 * the better of Puzzle and Arcade; nothing for a guest) and one gold "Play today's Daily".
 */
import { useNavigate } from "@tanstack/react-router";

import { Button } from "@/design/components";
import { RatedHome } from "@/components/rated/RatedHome";
import { useAccount } from "@/lib/account/accountApi";
import { ordinal } from "@/lib/duel/ordinal";
import { useDailyTopPlace } from "@/lib/leaderboards/dailyPlace";
import type { RatedStatus } from "@/lib/rated/backend";

/** The calm panel's words. */
export const CALM_STANDING_KICKER = "Ranked play";
export const CALM_STANDING_TITLE = "Opens after the beta’s first week";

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
  if (rated) return <RatedHome />;
  return <CalmStanding />;
}

function CalmStanding() {
  const navigate = useNavigate();
  const isAccount = useAccount().kind === "account";
  const puzzle = useDailyTopPlace("puzzle", isAccount, "compete");
  const arcade = useDailyTopPlace("arcade", isAccount, "compete");
  const best = bestDailyPlaceLine(puzzle?.rank, arcade?.rank);
  return (
    <section aria-label={CALM_STANDING_KICKER} className="cp-standing cp-standing-calm jz-cut-lg" data-compete-standing="calm">
      <span className="cp-kicker">{CALM_STANDING_KICKER}</span>
      <h2 className="cp-standing-title">{CALM_STANDING_TITLE}</h2>
      {best ? (
        <p className="cp-standing-sub" data-compete-daily-place>
          Your best Daily place today: <b>{best}</b>
        </p>
      ) : (
        <p className="cp-standing-sub">{calmStandingLine(isAccount ? (puzzle?.note ?? arcade?.note ?? null) : null)}</p>
      )}
      <Button variant="gold" size={48} block onClick={() => void navigate({ to: "/daily" })} data-compete-daily>
        Play today’s Daily
      </Button>
    </section>
  );
}
