import { ShareResultButton } from "@/components/share/ShareResultButton";
import { APP_URL } from "@/config/appUrl";
import { APP_NAME } from "@/lib/brand";
import type { DailyKind } from "@/lib/duel/daily";
import { dailyShareLine, dailyShareLink } from "@/lib/share/dailyShare";
import { sendShareEvent, type ShareRecorder } from "@/lib/share/shareRef";

/**
 * A daily's Share (the results and today's board): "I scored 612 on today's Daily Puzzle – can you
 * beat it? <link>". Each tap is counted with its source (share_events, source daily).
 */
export function DailyShareButton({
  kind,
  total,
  className,
  record = sendShareEvent,
  variant,
}: {
  kind: DailyKind;
  total: number;
  className?: string;
  record?: ShareRecorder;
  variant?: "gold" | "secondary";
}) {
  return (
    <ShareResultButton
      className={className}
      variant={variant}
      linkPrefix=""
      input={{
        title: `${APP_NAME} daily`,
        lines: [dailyShareLine(kind, total)],
        link: dailyShareLink(APP_URL, kind),
      }}
      onTap={(method) => record({ event: "share_tap", source: "daily", dailyKind: kind, method })}
    />
  );
}
