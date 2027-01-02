import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

import {
  Button,
  Chip,
  EmptyState,
  Icon,
  Panel,
  Row,
  SectionHeader,
  Segmented,
  Sheet,
  Skeleton,
  SkeletonPage,
  SwitchKnob,
} from "@/design/components";
import { TournamentArt } from "@/components/tournaments/TournamentArt";
import type { TournamentArtName } from "@/components/tournaments/tournamentArt.data";
import { RATED_CATEGORIES, type RatedCategory } from "@/lib/data/ratings";
import {
  CATEGORY_BOARD_LABEL,
  DAILY_KIND_LABEL,
  DAILY_VIEWS,
  DAILY_VIEW_LABEL,
  MAIN_BOARDS,
  MAIN_BOARD_LABEL,
  PERIOD_LABEL,
  RATING_BOARD_TOP,
  SCOPE_ORDER,
  dailyMeLine,
  gapLine,
  ordinal,
  topShare,
  type AroundBoardPage,
  type BoardPeriod,
  type BoardRow,
  type BoardScope,
  type BoardVisibility,
  type DailyAroundPage,
  type DailyBoardKind,
  type DailyBoardPage,
  type DailyBoardScope,
  type DailyView,
  type MainBoard,
  type RatingBoard,
  type RatingBoardPage,
  boardLabel,
} from "@/lib/leaderboards/boards";
import { leaderboardsApi } from "@/lib/leaderboards/leaderboardsApi";
import { useRatedPlayOpen } from "@/lib/rated/ratedApi";

import { AroundList, BoardList, BoardPodium, BoardRowView, CardSheet, CategoryLead, ColumnHead, TopThree, WinnersSheet, YesterdayStrip, podiumCount, useOpenCard } from "./BoardList";

/** The country chip's short name ("UK" for GB). */
export function countryLabel(code: string | null | undefined): string {
  if (!code) return "Country";
  if (code === "GB") return "UK";
  if (code === "US") return "US";
  try {
    return new Intl.DisplayNames(["en-GB"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

function Head({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <header className="lb-head">
      <Button variant="icon" onClick={onBack} aria-label="Back" data-board-back>
        <Icon name="back" size={22} />
      </Button>
      <h1 className="lb-title">{title}</h1>
    </header>
  );
}

function Notice({ text }: { text: string }) {
  return (
    <p className="lb-note" role="status">
      {text}
    </p>
  );
}

/** A board that couldn't be read: why, and the button that asks again (27 Dec 2026). */
function BoardFailed({ text, onRetry }: { text: string; onRetry: () => void }) {
  return (
    <div className="cp-board-failed">
      <Notice text={text} />
      <Button variant="secondary" size={44} onClick={onRetry} data-board-retry>
        Try again
      </Button>
    </div>
  );
}

/* ------------------------------------------------------------------ the board picker (phase 2 step 3) */

/** Each main board's art-kit icon; the categories take their colour dot. */
const BOARD_ART: Record<MainBoard, TournamentArtName> = { joulz: "rating", puzzles: "puzzles", arcade: "arcade" };

/** What the picker can choose: a rating board, or the Daily top 100 (its own page). */
export type BoardChoice = RatingBoard | "daily";

function ChoiceMark({ choice }: { choice: BoardChoice }) {
  if (choice === "daily") return <TournamentArt name="daily" size={32} />;
  if ((MAIN_BOARDS as readonly string[]).includes(choice)) return <TournamentArt name={BOARD_ART[choice as MainBoard]} size={32} />;
  return (
    <span className="lb-cat-mark" aria-hidden="true">
      <span data-cat={choice} className="lb-cat-dot" />
    </span>
  );
}

/**
 * The boards in groups (the boards that exist today): Ratings (the Joulz Rating, Puzzles, Arcade), the Daily top 100,
 * then the eleven category boards. `attr` names each option for checks (`data-board` on the computer's list,
 * `data-board-option` in the phone's sheet).
 */
function BoardOptions({ board, onPick, attr }: { board: RatingBoard; onPick: (choice: BoardChoice) => void; attr: "data-board" | "data-board-option" }) {
  const option = (choice: BoardChoice, label: string) => (
    <Row
      key={choice}
      as="button"
      icon="44"
      role="radio"
      aria-checked={choice === board}
      data-on={choice === board ? "" : undefined}
      className="lb-option"
      onClick={() => onPick(choice)}
      leading={<ChoiceMark choice={choice} />}
      title={label}
      {...{ [attr]: choice }}
    >
      {choice === board ? <Icon name="check" size={20} tone="gold" /> : choice === "daily" ? <Icon name="chevron-right" size={20} tone="text-3" /> : null}
    </Row>
  );
  return (
    <div className="lb-options">
      <p className="lb-options-head">Ratings</p>
      <Panel role="radiogroup" aria-label="Ratings">
        {MAIN_BOARDS.map((b) => option(b, MAIN_BOARD_LABEL[b]))}
      </Panel>
      <p className="lb-options-head">Daily</p>
      <Panel>{option("daily", "Daily top 100")}</Panel>
      <p className="lb-options-head">Categories</p>
      <Panel role="radiogroup" aria-label="Categories">
        {RATED_CATEGORIES.map((c) => option(c, CATEGORY_BOARD_LABEL[c]))}
      </Panel>
    </div>
  );
}

/** The phone's picker: one button naming the board, opening the boards in a sheet. */
function BoardPickerButton({ board, onPick }: { board: RatingBoard; onPick: (choice: BoardChoice) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="lb-picker press" data-board-picker={board} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <span className="lb-picker-text">
          <span className="lb-picker-label">Board</span>
          <span className="lb-picker-name">{boardLabel(board)}</span>
        </span>
        <Icon name="chevron-down" size={20} tone="text-2" />
      </button>
      {open ? (
        <Sheet title="Boards" closeLabel="Close boards" onClose={() => setOpen(false)} data={{ "data-board-sheet": "" }}>
          <BoardOptions
            board={board}
            attr="data-board-option"
            onPick={(choice) => {
              setOpen(false);
              onPick(choice);
            }}
          />
        </Sheet>
      ) : null}
    </>
  );
}

/* ------------------------------------------------------------------ the rating boards (mockup 01) */

/**
 * Leaderboards (mockup 01; Stage 7, PR 1): Joulz Rating, Puzzles and Arcade; Friends, your country and Global (in that
 * order: an account opens on Friends, a guest on Global, and the scope never changes on its own); this season or each
 * player's all-time peak.
 *
 * The board opens on you: your row with 5 above and 5 below and the gap to the next place, slim rows, under a small top
 * 3. "Top of the board" shows the full-card podium and pages of 50 up to the top 500, your own row pinned below when it
 * isn't in view, as before. With no row of your own on this board (a guest, still in placement, not rated) the board
 * opens at the top; so it does if the opened-on-you read can't be had (a server without the Stage 7 migration).
 */
export function RatingBoardsScreen({
  onBack,
  isAccount,
  initial,
  onDaily,
  onAddFriends,
}: {
  onBack: () => void;
  isAccount: boolean;
  initial?: { board?: RatingBoard; scope?: BoardScope; period?: BoardPeriod };
  /** The picker's Daily top 100 (its own page, /daily-board). */
  onDaily?: () => void;
  /** The Friends board's "Add friends" (the Friends screen). */
  onAddFriends?: () => void;
}) {
  const ratedOpen = useRatedPlayOpen();
  const [board, setBoard] = useState<RatingBoard>(initial?.board ?? "joulz");
  const [scope, setScope] = useState<BoardScope>(initial?.scope ?? (isAccount ? "friends" : "global"));
  const [period, setPeriod] = useState<BoardPeriod>(initial?.period ?? "season");
  /** "you": the board opened on you; "top": the top of the board. */
  const [view, setView] = useState<"you" | "top">("you");
  const [around, setAround] = useState<AroundBoardPage | null>(null);
  const [page, setPage] = useState<RatingBoardPage | null>(null);
  const [rows, setRows] = useState<BoardRow[]>([]);
  const [failed, setFailed] = useState<string | null>(null);
  const [again, setAgain] = useState(0);
  const [more, setMore] = useState(false);
  const [openCard, openRow, closeCard] = useOpenCard();
  const ask = useRef(0);
  /** A category board (Stage 7, PR 4): its own colour and its #1's card at the head. */
  const category = (RATED_CATEGORIES as readonly string[]).includes(board) ? (board as RatedCategory) : null;
  const pick = (choice: BoardChoice) => {
    if (choice === "daily") return onDaily?.();
    setBoard(choice);
    setView("you");
  };

  useEffect(() => {
    const n = ++ask.current;
    setAround(null);
    setPage(null);
    setRows([]);
    setFailed(null);
    if (scope === "friends" && !isAccount) return;
    if (view === "you") {
      void leaderboardsApi.around({ board, scope, period }).then((a) => {
        if (n !== ask.current) return;
        // Opens at the top when there's no row of your own, or the read can't be had.
        if (!a.ok || !a.page.ready || (!a.page.me && a.page.reason !== "no_country")) return setView("top");
        setAround(a.page);
      });
      return;
    }
    void leaderboardsApi.rating({ board, scope, period }).then((a) => {
      if (n !== ask.current) return;
      if (!a.ok) return setFailed(a.message);
      setPage(a.page);
      setRows(a.page.rows);
    });
  }, [board, scope, period, isAccount, view, again]);

  const loadMore = async () => {
    setMore(true);
    const a = await leaderboardsApi.rating({ board, scope, period, offset: rows.length });
    setMore(false);
    if (a.ok) setRows((r) => [...r, ...a.page.rows]);
    else setFailed(a.message);
  };

  /** The board opened on you, read and ready to draw. */
  const opened = view === "you" && !!around && around.reason !== "no_country" && !(scope === "friends" && !isAccount) && !failed;
  // Your own row starts in view: midway between the head and the button, where the rows run past the screen.
  const pageRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = pageRef.current;
    if (!opened) return void (view === "top" && window.scrollY > 0 && window.scrollTo(0, 0));
    const mine = el?.querySelector("[data-board-around] li[data-me]")?.getBoundingClientRect();
    const top = el?.querySelector(".lbx-top");
    const dock = el?.querySelector(".lbx-dock")?.getBoundingClientRect();
    if (!mine || !top || !dock || getComputedStyle(top).position !== "sticky") return;
    const from = top.getBoundingClientRect().bottom;
    if (mine.bottom <= dock.top - 4) return;
    // The nearest whole row to the head's edge, so none starts cut.
    const want = (mine.top + mine.bottom) / 2 - (from + dock.top) / 2;
    const starts = [...el!.querySelectorAll("[data-board-around] li")].map((li) => li.getBoundingClientRect().top - from - 4);
    window.scrollBy(0, starts.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a)));
  }, [opened, around, view]);

  const canMore =
    !!page &&
    rows.length < Math.min(page.total, scope === "friends" ? rows.length : RATING_BOARD_TOP);

  return (
    <div ref={pageRef} className="lb-page lbx" data-leaderboards-screen="ratings" data-view={view} style={category ? ({ "--lb-cat": `var(--category-${category})` } as CSSProperties) : undefined} data-cat-board={category ?? undefined}>
      {/* The head stays while the rows scroll under it (24 Dec 2026, the signed mockup). */}
      <div className="lbx-top">
      <Head title="Leaderboards" onBack={onBack} />
      {/* The boards: a list beside the board on a computer (CSS shows it from 1024 px), a sheet behind one button elsewhere. */}
      <nav aria-label="Boards" className="lb-side" data-board-side>
        <BoardOptions board={board} attr="data-board" onPick={pick} />
      </nav>
      <BoardPickerButton board={board} onPick={pick} />
      <div className="lb-filters">
        <div className="lb-chips" role="group" aria-label="Who">
          {SCOPE_ORDER.map((s) => (
            <Chip
              key={s}
              selected={scope === s}
              onClick={() => {
                setScope(s);
                setView("you");
              }}
              data-scope={s}
            >
              {s === "global"
                ? "Global"
                : s === "country"
                  ? countryLabel(page?.country ?? around?.country)
                  : "Friends"}
            </Chip>
          ))}
        </div>
        <button
          type="button"
          className="lb-period press"
          data-period={period}
          aria-label={`${PERIOD_LABEL[period]}. Switch to ${PERIOD_LABEL[period === "season" ? "peak" : "season"]}`}
          onClick={() => {
            setPeriod(period === "season" ? "peak" : "season");
            setView("you");
          }}
        >
          {period === "season" ? "This season" : "All-time"}
        </button>
      </div>
        {opened && around ? (
          <>
            {category ? (
              <CategoryLead category={category} label={CATEGORY_BOARD_LABEL[category]} lead={around.top[0] ?? null} onOpen={openRow} />
            ) : (
              <TopThree rows={around.top} onOpen={openRow} />
            )}
            <div className="lbx-meta">
              <p data-board-meta>{countLine(scope, around.total)}</p>
              {gapLine(around.gap) ? (
                <p className="lbx-gap" data-board-gap>
                  {gapLine(around.gap)}
                </p>
              ) : null}
            </div>
          </>
        ) : category && !opened && !(view === "you" && !around) ? (
          <CategoryLead category={category} label={CATEGORY_BOARD_LABEL[category]} lead={null} onOpen={openRow} />
        ) : null}
        {page && rows.length > 0 && !opened ? (
          <>
            {category ? null : (
              <div className="lbx-heading">
                <h2>Top of the board</h2>
                <span>{`1–${rows.length.toLocaleString("en-GB")}`}</span>
              </div>
            )}
            <div className="lbx-meta">
              <p data-board-count>{countLine(scope, page.total)}</p>
              <p>{category ? `1–${rows.length.toLocaleString("en-GB")}` : "Rating"}</p>
            </div>
          </>
        ) : null}
      </div>

      {scope === "friends" && !isAccount ? (
        <EmptyState
          layout="card"
          heading={2}
          title="Friends boards need an account"
          body="Save your progress to add friends and see where you stand among them."
        />
      ) : failed ? (
        <BoardFailed text={failed} onRetry={() => setAgain((n) => n + 1)} />
      ) : opened && around ? (
        <>
          <AroundList
            rows={around.rows}
            gap={null}
            ownName
            label={`${boardLabel(board)}, ${period === "season" ? "this season" : "all-time peak"}, around your place`}
            onOpen={openRow}
          />
          {scope === "friends" && around.total <= FEW_FRIENDS ? <AddFriendsPanel onAddFriends={onAddFriends} /> : null}
          <Foot />
          <div className="lbx-dock">
            <Button variant="secondary" size={44} block onClick={() => setView("top")} data-board-view="top">
              Top of the board
            </Button>
          </div>
        </>
      ) : view === "you" && !around ? (
        <SkeletonPage label="Loading the board" rows={6} />
      ) : !page && !(around?.reason === "no_country") ? (
        <SkeletonPage label="Loading the board" rows={6} />
      ) : (page ?? around)?.reason === "no_country" ? (
        <EmptyState
          layout="card"
          heading={2}
          title="No country set"
          body="Set your country in Settings → Account to see your country’s board."
        />
      ) : !page ? null : rows.length === 0 ? (
        <>
          <EmptyState
            layout="card"
            heading={2}
            title="No ratings yet"
            body={
              !ratedOpen
                ? "Ranked play isn’t open yet. Ratings will show here once it is."
                : scope === "friends"
                  ? "Your friends’ ratings show here once you’ve played ranked matches."
                  : "The board fills as ranked matches are played."
            }
          />
          {scope === "friends" ? <AddFriendsPanel onAddFriends={onAddFriends} /> : null}
        </>
      ) : (
        <>
          <BoardPodium rows={rows} onOpen={openRow} />
          <BoardList
            onOpen={openRow}
            label={`${boardLabel(board)}, ${period === "season" ? "this season" : "all-time peak"}`}
            rows={rows}
            me={null}
            ownName
            footer={
              canMore ? (
                <Button
                  variant="quiet"
                  block
                  size={48}
                  loading={more}
                  onClick={() => void loadMore()}
                  data-board-more
                >
                  {more ? "Loading" : "Show more"}
                </Button>
              ) : null
            }
          />
          {scope === "friends" && page.total <= FEW_FRIENDS ? <AddFriendsPanel onAddFriends={onAddFriends} /> : null}
          <Foot />
          {page.me ? (
            <div className="lbx-dock">
              {rows.some((r) => r.isMe) ? null : (
                <>
                  <ol className="lb-rows lb-pinned" aria-label="Your place" data-board-pinned>
                    <BoardRowView row={page.me} shared={false} pinned ownName onOpen={openRow} />
                  </ol>
                  {meSubLine(page.me, page.total) ? <p className="lbx-dock-line">{meSubLine(page.me, page.total)}</p> : null}
                </>
              )}
              <Button variant="secondary" size={44} block onClick={() => setView("you")} data-board-view="you">
                Back to you
              </Button>
            </div>
          ) : null}
        </>
      )}
      <CardSheet row={openCard} onClose={closeCard} />
      {(opened && around) || (page && rows.length > 0) ? null : <Foot />}
    </div>
  );
}

/** The Friends board's invitation shows while there are this few of you (you included). */
const FEW_FRIENDS = 3;

/** "41,208 players" / "14 of you" over the rows (the period is in the filters above it). */
function countLine(scope: BoardScope, total: number): string {
  const n = total.toLocaleString("en-GB");
  return scope === "friends" ? (total === 1 ? "Just you" : `${n} of you`) : `${n} ${total === 1 ? "player" : "players"}`;
}

function Foot() {
  return <p className="lb-foot">Updated every few minutes. Under-18s are hidden unless they choose to show.</p>;
}

/** Friends first, starting small (Stage 7): with few or no friends, you and an invitation; the scope stays put. */
function AddFriendsPanel({ onAddFriends }: { onAddFriends?: (() => void) | undefined }) {
  return (
    <Panel pad className="lb-add-friends" data-board-add-friends>
      <p className="lb-add-friends-title">Bring your friends</p>
      <p className="lb-add-friends-body">Boards are best with people you know. Add friends to see how you compare.</p>
      {onAddFriends ? (
        <Button variant="secondary" size={44} onClick={onAddFriends} data-board-add-friends-go>
          Add friends
        </Button>
      ) : null}
    </Panel>
  );
}

function meSubLine(me: BoardRow, total: number): string {
  return total > 0
    ? `${ordinal(me.rank).replace(String(me.rank), me.rank.toLocaleString("en-GB"))} of ${total.toLocaleString("en-GB")} · ${topShare(me.rank, total).replace("top", "Top")}`
    : "";
}

/* ------------------------------------------------------------------ category boards (the profile's stats area) */

/** "Top Logic players": the top 5 of a category's rating board this season, and your own place. */
export function CategoryBoards({
  isAccount,
  initial = "logic",
}: {
  isAccount: boolean;
  initial?: RatedCategory;
}) {
  const ratedOpen = useRatedPlayOpen();
  const [category, setCategory] = useState<RatedCategory>(initial);
  const [page, setPage] = useState<RatingBoardPage | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [again, setAgain] = useState(0);
  const [openCard, openRow, closeCard] = useOpenCard();
  const ask = useRef(0);
  useEffect(() => {
    const n = ++ask.current;
    setPage(null);
    setFailed(null);
    void leaderboardsApi
      .rating({ board: category as RatingBoard, scope: "global", period: "season" })
      .then((a) => {
        if (n !== ask.current) return;
        if (a.ok) setPage({ ...a.page, rows: a.page.rows.slice(0, 5) });
        else setFailed(a.message);
      });
  }, [category, again]);
  return (
    <div className="lb-categories" data-category-boards={category}>
      <div className="lb-chips lb-chips-scroll" role="group" aria-label="Category" data-scroll-x>
        {RATED_CATEGORIES.map((c) => (
          <Chip
            key={c}
            cat={c}
            selected={category === c}
            onClick={() => setCategory(c)}
            data-category={c}
          >
            {CATEGORY_BOARD_LABEL[c]}
          </Chip>
        ))}
      </div>
      <p className="lb-category-title" style={{ "--lb-cat": `var(--category-${category})` } as CSSProperties} data-category-colour={category}>
        <span className="lb-catlead-dot" aria-hidden="true" />
        {`Top ${CATEGORY_BOARD_LABEL[category]} players`}
      </p>
      {failed ? (
        <BoardFailed text={failed} onRetry={() => setAgain((n) => n + 1)} />
      ) : !page ? (
        <SkeletonPage label="Loading the board" rows={3} />
      ) : page.rows.length === 0 ? (
        <p className="lb-empty-line">
          {ratedOpen ? "No ratings yet. The board fills as ranked matches are played." : "No ratings yet. Ranked play isn’t open yet."}
        </p>
      ) : (
        <BoardList
          label={`Top ${CATEGORY_BOARD_LABEL[category]} players`}
          rows={page.rows}
          me={isAccount ? page.me : null}
          meSub={page.me ? meSubLine(page.me, page.total) : undefined}
          onOpen={openRow}
        />
      )}
      <CardSheet row={openCard} onClose={closeCard} />
    </div>
  );
}

/* ------------------------------------------------------------------ the Daily top 100 (mockup 02) */

/** "Today, Sat 7 Nov" / "Sat 7 Nov". */
export function dayHeading(day: string, today: string): string {
  const d = new Date(`${day}T12:00:00Z`);
  const text = d.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  return day === today ? `Today, ${text}` : text;
}

export function DailyBoardScreen({
  onBack,
  isAccount,
  kind: initialKind,
  day: initialDay,
  today,
  onKindDay,
}: {
  onBack: () => void;
  isAccount: boolean;
  kind: DailyBoardKind;
  day: string | null;
  today: string;
  /** The URL follows the kind and day shown. */
  onKindDay?: (kind: DailyBoardKind, day: string) => void;
}) {
  const [kind, setKindState] = useState<DailyBoardKind>(initialKind);
  const [day, setDayState] = useState<string>(initialDay ?? today);
  // Stage 7, PR 2 (Joe, 30 Nov 2026): the board opens on you once you're placed ("Around you"); with no counted row of
  // your own, or no such read, it opens on the top 100 instead. Only a tap on a chip chooses a view for good; a new
  // kind or day opens on you again.
  const [view, setViewState] = useState<DailyView>("around");
  const auto = useRef(true);
  const [page, setPage] = useState<DailyBoardPage | null>(null);
  const [around, setAround] = useState<DailyAroundPage | null>(null);
  const [openCard, openRow, closeCard] = useOpenCard();
  const [winnersOpen, setWinnersOpen] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [again, setAgain] = useState(0);
  const ask = useRef(0);

  const choose = (v: DailyView) => {
    auto.current = false;
    setViewState(v);
  };
  const setKind = (k: DailyBoardKind) => {
    auto.current = true;
    setViewState("around");
    setKindState(k);
  };
  const setDay = (d: string) => {
    auto.current = true;
    setViewState("around");
    setDayState(d);
  };

  useEffect(() => {
    const n = ++ask.current;
    setPage(null);
    setAround(null);
    setFailed(null);
    onKindDay?.(kind, day);
    if (view === "friends" && !isAccount) return;
    if (view === "around") {
      void leaderboardsApi.dailyAround({ kind, day }).then((a) => {
        if (n !== ask.current) return;
        if (a.ok && (a.page.me || !auto.current)) setAround(a.page);
        else if (auto.current) setViewState("top100");
        else setFailed(a.ok ? null : a.message);
      });
      return;
    }
    void leaderboardsApi.daily({ kind, day, scope: view }).then((a) => {
      if (n !== ask.current) return;
      if (a.ok) setPage(a.page);
      else setFailed(a.message);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, day, view, isAccount, again]);

  const shown = view === "around" ? around : page;
  const me = shown?.me ?? null;
  const players = shown?.players ?? 0;
  const meLine = dailyMeLine(shown?.meReason);
  const yesterday = shown?.yesterday ?? null;
  const status = shown?.final ? "Final" : day === today ? "Closes at midnight" : "Updating";
  return (
    <div
      className="lb-page"
      data-leaderboards-screen="daily"
      data-daily-kind={kind}
      data-daily-day={day}
      data-daily-view={view}
    >
      <Head title="Daily top 100" onBack={onBack} />
      <Segmented
        label="Daily"
        radio
        value={kind}
        onChange={setKind}
        options={(["puzzle", "arcade"] as const).map((k) => ({
          value: k,
          label: DAILY_KIND_LABEL[k],
          data: { "data-kind": k },
        }))}
      />
      <div className="lb-day">
        <Button
          variant="icon"
          aria-label="Previous day"
          disabled={!shown?.prevDay}
          onClick={() => shown?.prevDay && setDay(shown.prevDay)}
          data-day-prev
        >
          <Icon name="back" size={22} />
        </Button>
        <p className="lb-day-title">{dayHeading(day, today)}</p>
        <Button
          variant="icon"
          aria-label="Next day"
          disabled={!shown?.nextDay}
          onClick={() => shown?.nextDay && setDay(shown.nextDay)}
          data-day-next
        >
          <Icon name="chevron-right" size={22} />
        </Button>
      </div>

      {yesterday ? <YesterdayStrip yesterday={yesterday} onOpen={openRow} onOpenAll={() => setWinnersOpen(true)} /> : null}

      {page?.exists && view === "top100" ? (
        <div className="lb-summary" data-daily-summary>
          <div className="lb-summary-main">
            {me ? (
              <>
                <p className="lb-summary-title">{`You came ${ordinal(me.rank)} of ${players.toLocaleString("en-GB")}`}</p>
                <p className="lb-summary-sub">{`${me.value.toLocaleString("en-GB")}, ${topShare(me.rank, players)}`}</p>
              </>
            ) : (
              <p className="lb-summary-title">{`${players.toLocaleString("en-GB")} ${players === 1 ? "player" : "players"} on the board`}</p>
            )}
          </div>
          <p className="lb-summary-side">
            {page.final ? "Final" : day === today ? "Resets at midnight" : "Updating"}
          </p>
        </div>
      ) : null}
      {meLine && view !== "friends" ? <Notice text={meLine} /> : null}

      <div className="lb-chips" role="group" aria-label="Who">
        {DAILY_VIEWS.map((v) => (
          <Chip key={v} selected={view === v} onClick={() => choose(v)} data-scope={v}>
            {DAILY_VIEW_LABEL[v]}
          </Chip>
        ))}
      </div>

      {view === "friends" && !isAccount ? (
        <EmptyState
          layout="card"
          heading={2}
          title="Friends boards need an account"
          body="Save your progress to add friends and see where you stand among them."
        />
      ) : failed ? (
        <BoardFailed text={failed} onRetry={() => setAgain((n) => n + 1)} />
      ) : !shown ? (
        <SkeletonPage label="Loading the board" rows={6} />
      ) : !shown.exists ? (
        <EmptyState
          layout="card"
          heading={2}
          title="No board for this day"
          body="Every player gets the same Daily. Play today’s to be on its board."
        />
      ) : !shown.open ? (
        <EmptyState
          layout="card"
          heading={2}
          title="Finish today’s Daily first"
          body="The board opens once you’ve played, or at midnight."
        />
      ) : view === "around" && around ? (
        around.me && (around.rows ?? []).length > 0 ? (
          <>
            <TopThree rows={around.top ?? []} onOpen={openRow} />
            <div className="lb-meta lb-meta-row" data-board-meta>
              <span>{`${ordinal(around.me.rank).replace(String(around.me.rank), around.me.rank.toLocaleString("en-GB"))} of ${players.toLocaleString("en-GB")} · ${topShare(around.me.rank, players)}`}</span>
              <span>{status}</span>
            </div>
            <ColumnHead variant="slim" />
            <AroundList
              rows={around.rows ?? []}
              gap={around.gap}
              showTime
              label={`${DAILY_KIND_LABEL[kind]}, ${dayHeading(day, today)}, around your place`}
              onOpen={openRow}
            />
          </>
        ) : (
          <EmptyState
            layout="card"
            heading={2}
            title="You’re not on this board"
            body="Finish this Daily with an account to get your place. The top 100 shows everyone."
          />
        )
      ) : (page?.rows ?? []).length === 0 ? (
        <EmptyState
          layout="card"
          heading={2}
          title="Nobody on the board yet"
          body="Accounts that finish this Daily show here."
        />
      ) : page ? (
        <>
          <BoardPodium rows={page.rows ?? []} showTime onOpen={openRow} />
          {/* The podium's three are drawn once (Joe, 4 Dec 2026): the rows start after them. */}
          {(page.rows ?? []).length > podiumCount(page.rows ?? []) ? <ColumnHead variant="full" /> : null}
          <BoardList
            label={`${DAILY_KIND_LABEL[kind]}, ${dayHeading(day, today)}`}
            rows={page.rows ?? []}
            skip={podiumCount(page.rows ?? [])}
            me={view === "top100" ? me : null}
            showTime
            timeLast
            footer={
              me && !(page.rows ?? []).some((r) => r.isMe) ? (
                <p className="lb-gap" aria-hidden="true">
                  …
                </p>
              ) : null
            }
            onOpen={openRow}
          />
        </>
      ) : null}
      <CardSheet row={openCard} onClose={closeCard} />
      <WinnersSheet yesterday={winnersOpen ? yesterday : null} onClose={() => setWinnersOpen(false)} />
      <p className="lb-foot">Every player gets the same Daily. Ties go to the faster time.</p>
    </div>
  );
}

/* ------------------------------------------------------------------ the setting */

/** The setting's height on a phone: its name over two lines of words. */
const VISIBILITY_PX = 94;

/** "Show me on leaderboards" (Settings → Account): adults shown by default, under-18s hidden by default. */
export function BoardVisibilitySetting() {
  const [state, setState] = useState<BoardVisibility | null>(null);
  const [waiting, setWaiting] = useState(true);
  const [failed, setFailed] = useState<string | null>(null);
  useEffect(() => {
    // Its place is kept until the server answers, so nothing under it moves (2 Jan 2027); nothing is drawn if it can't (the
    // setting is kept as it was).
    void leaderboardsApi.visibility().then((a) => {
      if (a.ok) setState(a.visibility);
      setWaiting(false);
    });
  }, []);
  if (!state) return waiting ? <Skeleton kind="card" height={VISIBILITY_PX} /> : null;
  const toggle = async () => {
    const next = !state.show;
    setState({ ...state, show: next, setting: next });
    const a = await leaderboardsApi.setVisibility(next);
    if (a.ok) {
      setState(a.visibility);
      setFailed(null);
    } else {
      setState(state);
      setFailed(a.message);
    }
  };
  return (
    <Panel>
      <Row
        as="button"
        role="switch"
        aria-checked={state.show}
        aria-label="Show me on leaderboards"
        data-board-visibility={state.show ? "on" : "off"}
        onClick={() => void toggle()}
        className="lb-setting-row"
      >
        <span className="jz-row-text items-start text-left">
          <span className="jz-row-title">Show me on leaderboards</span>
          <span className="jz-row-sub" data-wrap-ok>
            {state.adult
              ? "Off: you show as “Hidden player” on global and country boards. Friends always see you."
              : "Under-18s are hidden by default. Friends always see you."}
          </span>
        </span>
        <SwitchKnob on={state.show} />
      </Row>
      {failed ? <Notice text={failed} /> : null}
    </Panel>
  );
}
