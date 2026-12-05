/**
 * Home's rival line (stage 10 PR 10.7; rules in src/lib/home/rival.ts): one row under the hero naming the player just
 * above you and the gap to pass them ("15 to pass Sam" over "Today’s Daily Puzzle"), or before today's Daily a friend
 * to beat ("Sam scored 642" over "Beat them in today’s Daily Puzzle"). Their avatar ringed in their frame's metal (stage 6's PlayerDisc), two lines each fitted to the width (FitText,
 * never cut), a chevron. A tap opens the board the line is about (the Daily top 100, or the Joulz Rating opened on you), or the
 * Daily itself for a nudge. While the answer is on its way the row keeps its height as a quiet skeleton, never an old name.
 */
import { useRouter } from "@tanstack/react-router";

import { FitText } from "@/components/app/FitText";
import { Icon, Skeleton } from "@/design/components";
import { PlayerDisc } from "@/design/identity/card";
import { nameplateLook } from "@/design/identity/nameplate";
import { rivalSentence, rivalWords, type RivalLine as Line } from "@/lib/home/rival";

import { openFromHome } from "./HomeSections";

export function RivalLine({ line, pending }: { line: Line | null; pending: boolean }) {
  const router = useRouter();
  if (pending) return <Skeleton kind="row" height={52} className="hp-rival-skel" />;
  if (!line) return null;
  const words = rivalWords(line);
  const open = () => {
    if (line.kind === "nudge") return openFromHome(router, "/daily", { kind: line.daily ?? "puzzle" });
    if (line.source === "daily") return openFromHome(router, "/daily-board", { kind: line.daily ?? "puzzle" });
    return openFromHome(router, "/leaderboards", { board: "joulz", scope: line.kind === "friend" ? "friends" : "global" });
  };
  const player = line.card
    ? { kind: "card" as const, name: line.name, look: nameplateLook(line.card) }
    : { kind: "guest" as const, name: line.name, guestColour: line.colour ?? 0 };
  return (
    <button type="button" className="hp-rival jz-panel press" data-rival={line.kind} data-rival-source={line.source} onClick={open} aria-label={rivalSentence(line)}>
      <PlayerDisc player={player} size={32} />
      <span className="hp-rival-text">
        <FitText className="hp-rival-title" min={12}>
          {words.lead}
          <b>{words.strong}</b>
          {words.rest}
        </FitText>
        <FitText className="hp-rival-sub" min={11}>
          {words.sub}
        </FitText>
      </span>
      <Icon name="chevron-right" size={18} className="hp-rival-chev" />
    </button>
  );
}
