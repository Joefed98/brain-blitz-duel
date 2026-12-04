/**
 * King of the Hill on the phone (Stage 7, PR 6, 4 Dec 2026; docs/leaderboards.md "King of the Hill"; Joe's gallery's
 * hill tile, hill page and guest result):
 *
 * - `HillKingPill`, on a Games tab tile: the week's king, one only, never "and others" (a hill nobody has climbed shows
 *   nothing): the king's avatar with a small crown, no name (Joe, 4 Dec 2026: no name is ever cut with "…", and a
 *   16-character name can't fit a 105 px tile), in the art's top-left corner, clear of the offline badge (top right)
 *   and of the tile's bottom band (stars, name, motif). Your own is ringed in gold; a hidden king is a plain disc.
 *   The tile's description says who it is ("King of the Hill this week: Ann_Hill").
 * - `HillPanel`, on a game's page: "King of the Hill", Expert, this week's hill deal, the rule and when it ends, the
 *   king's card, the top 5 with their times, your best, the tie-break written out once, and the play button.
 * - `HillRunLine`, at the top of the game's hill panel after Back from a hill run (Joe, 4 Dec 2026: never on the
 *   reveal, so nothing there can make the board smaller): counted (your place, or "You're King of the Hill"), the
 *   first try's rule, or for a guest whose run would have taken the hill "Save your progress to claim the hill".
 *
 * Names are drawn whole, shrunk to fit, never "…" (useFitName): the rows and the king's card.
 *
 * Nothing here works out a king or a place: the server answers (hillsApi).
 */
import { useEffect, useState } from "react";

import { SaveProgressOffer } from "@/components/account/SaveProgress";
import { Button, LevelCrown, LevelMark } from "@/design/components";
import { NameplateStrip, PlayerCard, nameplateLook } from "@/design/identity";
import { titleName } from "@/lib/badges/catalogue";
import { rowName } from "@/lib/leaderboards/boards";
import { HILL_TEXT, hillEndsIn, hillTime, type HillBoardPage, type HillRow, type HillRunOutcome } from "@/lib/leaderboards/hills";
import { hillsApi } from "@/lib/leaderboards/hillsApi";

import { AroundList, CardSheet, ColumnHead, RowChip, canOpenCard, rowNameplate, useOpenCard } from "./BoardList";

/** The week's kings for the Games tab: game → row, read once (empty until the server answers, or when it can't). */
export function useHillKings(enabled = true): ReadonlyMap<string, HillRow> {
  const [kings, setKings] = useState<ReadonlyMap<string, HillRow>>(() => new Map());
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    void hillsApi.kings().then((a) => {
      if (live && a.ok) setKings(new Map(a.kings.map((k) => [k.game, k.row])));
    });
    return () => {
      live = false;
    };
  }, [enabled]);
  return kings;
}

/** A tile's king: the king's avatar with a small crown on it, in the art's top-left corner (no name: see above). */
export function HillKingPill({ row }: { row: HillRow }) {
  return (
    <span className="hl-king-slot" aria-hidden="true">
      <span className="hl-king" data-hill-king={row.isMe ? "you" : row.hidden ? "hidden" : "player"}>
        <RowChip row={row} size={30} />
        <span className="hl-king-crown">
          <LevelCrown on size={14} />
        </span>
      </span>
    </span>
  );
}

/** Words for a tile's description: "King of the Hill this week: Ann_Hill" (or "you"). */
export function hillKingWords(row: HillRow): string {
  return `${HILL_TEXT.title} this week: ${row.isMe ? "you" : rowName(row)}`;
}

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
  }, [game]);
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
      <HillRunLine hill={lastRun} />
      <p className="hl-sub" data-hill-sub="">
        {HILL_TEXT.deal}
        {page ? ` · ends in ${hillEndsIn(page.closesAt, now)}` : ""}
      </p>
      {page ? (
        <p className="hl-rule" data-hill-rule-line={page.rule}>
          {HILL_TEXT.rule[page.rule]}
        </p>
      ) : null}
      {failed ? (
        <p className="hl-note" role="status">
          {failed}
        </p>
      ) : !page ? (
        <p className="hl-note" aria-busy="true">
          Loading the hill…
        </p>
      ) : king ? (
        <>
          <HillKingCard row={king} onOpen={openRow} />
          <ColumnHead variant="slim" />
          <AroundList rows={page.top} gap={null} showTime markYou={false} label={`${HILL_TEXT.title}, top ${page.top.length}`} onOpen={openRow} />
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
      <Button variant="secondary" size={48} block onClick={onPlay} data-hill-play={game}>
        {HILL_TEXT.play}
      </Button>
      <CardSheet row={openCard} onClose={closeCard} />
    </section>
  );
}

/** The king's card (a visible king with a card), else their strip; "1st · 196 · 0:48" under it. */
function HillKingCard({ row, onOpen }: { row: HillRow; onOpen: (row: HillRow) => void }) {
  const name = rowName(row);
  const caption = `1st · ${row.value.toLocaleString("en-GB")} · ${hillTime(row.timeMs)}`;
  const card =
    row.card && canOpenCard(row) ? (
      <PlayerCard
        look={nameplateLook(row.card)}
        name={row.name!}
        playerNumber={row.playerNumber}
        title={titleName(row.card.title)}
        badges={row.card.badges}
        label={`${name}’s card`}
        fitName
      />
    ) : (
      <span className="lb-podium-plain" data-hidden-player={row.hidden ? "" : undefined}>
        <NameplateStrip player={rowNameplate(row)} label={name} />
      </span>
    );
  return (
    <div className="hl-king-card" data-hill-king-card="" data-hidden-player={row.hidden ? "" : undefined}>
      {canOpenCard(row) ? (
        <button
          type="button"
          className="lb-podium-card press"
          data-names=""
          data-skin-off=""
          onClick={() => onOpen(row)}
          aria-label={`King of the Hill, ${name}. Open card`}
          data-open-card
        >
          {card}
        </button>
      ) : (
        <div className="lb-podium-card">{card}</div>
      )}
      <p className="hl-king-caption" data-hill-king-caption="">
        {caption}
      </p>
    </div>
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
