import { useMemo } from "react";

import { ShareResultButton } from "@/components/share/ShareResultButton";
import { APP_URL } from "@/config/appUrl";
import { APP_NAME } from "@/lib/brand";
import type { DailyKind } from "@/lib/duel/daily";
import { dailyShareCard, dailyShareGrid, dailyShareLine, dailyShareLink, type DailyShareRound } from "@/lib/share/dailyShare";
import { sendShareEvent, type ShareRecorder } from "@/lib/share/shareRef";

/**
 * A daily's Share (the results and today's board). With the day's rounds (stage 8 PR 6) it opens the share sheet with
 * the Daily card, and the text is the grid ("Joulz Daily Puzzle 30 Nov · 730", the bragging line, a row of squares a
 * game, "Can you beat 730?", the link on its own line); without them it sends "I scored 612 on today's Daily Puzzle –
 * can you beat it? <link>" as before. Each tap is counted with its source (share_events, source daily).
 */
export function DailyShareButton({
  kind,
  total,
  rounds,
  streak = 0,
  day,
  className,
  record = sendShareEvent,
  variant,
  plain,
}: {
  kind: DailyKind;
  total: number;
  /** The day's rounds with their stored scores (the grid), when the screen has them. */
  rounds?: readonly DailyShareRound[] | null;
  /** The Daily streak (the bragging line's rule 6). */
  streak?: number;
  /** The Daily's UK day (YYYY-MM-DD). */
  day?: string | null;
  className?: string;
  record?: ShareRecorder;
  variant?: "gold" | "secondary";
  /** The word alone, full width (the Daily Puzzle's card). */
  plain?: boolean;
}) {
  const link = dailyShareLink(APP_URL, kind);
  const card = useMemo(
    () => (rounds?.length ? dailyShareCard({ kind, total, rounds, streak, day, link }) : null),
    [kind, total, rounds, streak, day, link],
  );
  const lines = rounds?.length ? [dailyShareGrid({ kind, total, rounds, streak, day })] : [dailyShareLine(kind, total)];
  return (
    <ShareResultButton
      className={className}
      variant={variant}
      plain={plain}
      linkPrefix={card ? "\n" : ""}
      input={{
        title: `${APP_NAME} daily`,
        lines,
        link,
      }}
      card={card}
      cardName={day ?? kind}
      onTap={(method) => record({ event: "share_tap", source: "daily", dailyKind: kind, method })}
    />
  );
}
