/**
 * King of the Hill on the phone (Stage 7, PR 6, 4 Dec 2026; docs/leaderboards.md "King of the Hill"; Joe's gallery's
 * hill tile, hill page and guest result):
 *
 * - `HillPanel`, at the bottom of a game's page (the only place the king shows; Joe, 4 Dec 2026: no king on the Games
 *   tiles): "King of the Hill", Expert, this week's hill deal, the rule and when it ends, then its board: the king's
 *   row leads it (their card band and a crown), then 2nd to 5th with their times, your best, the tie-break written out
 *   once, and the play button.
 * - `HillRunLine`, at the top of the game's hill panel after Back from a hill run (Joe, 4 Dec 2026: never on the
 *   reveal, so nothing there can make the board smaller): counted (your place, or "You're King of the Hill"), the
 *   first try's rule, or for a guest whose run would have taken the hill "Save your progress to claim the hill".
 *
 * Names are drawn whole, shrunk to fit, never "…" (useFitName).
 *
 * Nothing here works out a king or a place: the server answers (hillsApi).
 */
import { useEffect, useState } from "react";

import { SaveProgressOffer } from "@/components/account/SaveProgress";
import { Button, LevelCrown, LevelMark, LoadingLine } from "@/design/components";
import { useAccount } from "@/lib/account/accountApi";
import { HILL_TEXT, hillEndsIn, type HillBoardPage, type HillRunOutcome } from "@/lib/leaderboards/hills";
import { hillsApi } from "@/lib/leaderboards/hillsApi";

import { AroundList, BoardRowView, CardSheet, ColumnHead, SlimRow, sharedAt, useOpenCard } from "./BoardList";

/** A game's hill this week, on its page. */
export function HillPanel({
  game,
  onPlay,
  lastRun = null,
}: {
  game: string;
  onPlay: () => void;
  /** What the player's last hill run on this game did (shown at the top, after Back from its reveal). */
  lastRun?: HillRunOutcome | null;
}) {
  const [page, setPage] = useState<HillBoardPage | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [openCard, openRow, closeCard] = useOpenCard();
  const [now] = useState(() => Date.now());
  // Read again when a guest saves their progress: the server puts the run they played on the hill then.
  const signedUp = useAccount().kind === "account";
  useEffect(() => {
    let live = true;
    setPage(null);
    setFailed(null);
    void hillsApi.board(game).then((a) => {
      if (!live) return;
      if (a.ok) setPage(a.page);
      else setFailed(a.message);
    });
    return () => {
      live = false;
    };
  }, [game, signedUp]);
  const king = page?.top[0] ?? null;
  const meOutside = page?.me && !page.top.some((r) => r.isMe) ? page.me : null;
  const headingId = `hill-${game}`;
  return (
    <section className="hl-panel" aria-labelledby={headingId} data-hill-panel={game} data-hill-rule={page?.rule}>
      <div className="hl-head">
        <h2 id={headingId} className="hl-title">
          <LevelCrown on size={18} />
          {HILL_TEXT.title}
        </h2>
        <LevelMark level="expert" label />
      </div>
      <HillRunLine hill={signedUp && lastRun?.reason === "guest" ? null : lastRun} />
      <p className="hl-sub" data-hill-sub="">
        {HILL_TEXT.deal}
        {page ? ` · ends in ${hillEndsIn(page.closesAt, now)}` : ""}
      </p>
      {page ? (
        <p className="hl-rule" data-hill-rule-line={page.rule} data-hill-tried={page.tried || undefined}>
          {page.tried ? HILL_TEXT.used : HILL_TEXT.rule[page.rule]}
        </p>
      ) : null}
      {failed ? (
        <p className="hl-note" role="status">
          {failed}
        </p>
      ) : !page ? (
        <div className="hl-note" aria-busy="true">
          <LoadingLine label="Loading the hill" />
        </div>
      ) : king ? (
        <>
          <ColumnHead variant="slim" />
          <div className="lb-board" data-board-around data-time-last="">
            <ol className="lb-rows" aria-label={`${HILL_TEXT.title}, top ${page.top.length}`}>
              <BoardRowView row={king} shared={sharedAt(page.top, 0)} showTime timeLast sub={<HillCrownLine />} onOpen={openRow} />
              {page.top.slice(1).map((row, i) => (
                <SlimRow key={`${row.rank}-${i}`} row={row} shared={sharedAt(page.top, i + 1)} gap={null} showTime onOpen={openRow} />
              ))}
            </ol>
          </div>
          {meOutside ? (
            <div className="hl-yours" data-hill-yours="">
              <AroundList rows={[meOutside]} gap={null} showTime markYou={false} label="Your best this week" onOpen={openRow} />
            </div>
          ) : null}
          <p className="hl-note">{HILL_TEXT.ties}</p>
        </>
      ) : (
        <p className="hl-note" data-hill-empty="">
          {HILL_TEXT.none}
        </p>
      )}
      <Button variant="secondary" size={52} block onClick={onPlay} data-hill-play={game}>
        {HILL_TEXT.play}
      </Button>
      <CardSheet row={openCard} onClose={closeCard} />
    </section>
  );
}

/** Under the king's name in the board's first row: the crown and "King of the Hill". */
function HillCrownLine() {
  return (
    <span className="hl-crown-line" data-hill-crown="">
      <LevelCrown on size={14} />
      {HILL_TEXT.title}
    </span>
  );
}

/** What a hill run did, on its reveal (nothing for a run on any other deal, or one the server couldn't record). */
export function HillRunLine({ hill }: { hill: HillRunOutcome | null | undefined }) {
  const [offer, setOffer] = useState(false);
  if (!hill) return null;
  if (hill.reason === "guest") {
    if (!hill.wouldTake) return null;
    return (
      <div className="hl-run" data-hill-run="guest">
        <LevelCrown on size={18} />
        <span className="hl-run-text">
          <b>{HILL_TEXT.guestBeats}</b> {HILL_TEXT.guestBody}
        </span>
        <Button variant="secondary" size={44} onClick={() => setOffer(true)} data-hill-save="">
          Save
        </Button>
        {offer ? <SaveProgressOffer onClose={() => setOffer(false)} /> : null}
      </div>
    );
  }
  const text = hill.counted
    ? hill.king
      ? HILL_TEXT.crowned
      : `${HILL_TEXT.counted}${typeof hill.rank === "number" ? ` · ${ordinalOf(hill.rank)}` : ""}`
    : hill.reason === "not_first"
      ? HILL_TEXT.notFirst
      : hill.reason === "week_over"
        ? HILL_TEXT.weekOver
        : null;
  if (!text) return null;
  return (
    <p className="hl-run" data-hill-run={hill.counted ? (hill.king ? "king" : "counted") : hill.reason}>
      <LevelCrown on={hill.counted} size={18} />
      <span className="hl-run-text">{text}</span>
    </p>
  );
}

function ordinalOf(n: number): string {
  const t = n % 100;
  const u = n % 10;
  return `${n}${t >= 11 && t <= 13 ? "th" : u === 1 ? "st" : u === 2 ? "nd" : u === 3 ? "rd" : "th"}`;
}
