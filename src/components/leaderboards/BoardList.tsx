import { type ReactNode } from "react";

import { PodiumBlock } from "@/design/art";
import { emblemRender, top500EmblemUrl } from "@/design/art/rewardArt";
import { Medal } from "@/design/components";
import {
  Avatar,
  NameplateSheet,
  NameplateStrip,
  PlayerCard,
  nameplateLook,
  nameplateOpens,
  useNameplateSheet,
  type NameplatePlayer,
} from "@/design/identity";
import { titleName } from "@/lib/badges/catalogue";
import { boardTime, gapLine, ordinal, rowName, top500Label, type BoardGap, type BoardRow } from "@/lib/leaderboards/boards";

/**
 * A board row's player as the shared nameplate (docs/nameplate.md): hidden (an under-18 by default, an adult who opted
 * out, an account waiting for deletion) or deleted, a visible account with its card, or a player with no card (colour
 * and initial). Everyone sees their own row by name.
 */
export function rowNameplate(row: BoardRow): NameplatePlayer {
  if (row.deleted) return { kind: "hidden", deleted: true };
  if (!row.isMe && (row.hidden || !row.name)) return { kind: "hidden" };
  if (row.card && row.name) return { kind: "card", name: row.name, card: row.card, playerNumber: row.playerNumber, tier: row.tier ?? null };
  return { kind: "plain", name: row.name ?? rowName(row), colour: row.colour };
}

/** The Top 500 emblem (mockup 03's small size): its render (S5 PR B), else `public/art/emblems/top-500.svg`. */
export const TOP500_EMBLEM_URL = top500EmblemUrl();

/** "Top 500 #37" with its emblem. */
export function Top500Line({ rank }: { rank: number }) {
  return (
    <span className="lb-top500" data-top500={rank}>
      <img src={TOP500_EMBLEM_URL} alt="" aria-hidden="true" width={16} height={20} />
      <span>{top500Label(rank)}</span>
    </span>
  );
}

/** A row's place: the medal art for 1st to 3rd, the number from 4th; shared places marked. */
function Place({ rank, shared }: { rank: number; shared: boolean }) {
  return (
    <span className="lb-place">
      <Medal place={rank} shared={shared} />
    </span>
  );
}

/** A row that opens a full card: a visible player with a card (never a hidden or deleted row). */
export function canOpenCard(row: BoardRow): boolean {
  return nameplateOpens(rowNameplate(row));
}

/**
 * One board row (mockups 01 and 02): place, then the player's nameplate strip (Joe's rule of 11 Nov 2026: the card's art,
 * avatar, frame, name colour, tier emblem and badges, in the name area only) or, with no card, the plain disc and name;
 * then the Daily's time and the value, on the plain row. A visible player's row opens their full card. A hidden player
 * is "Hidden player" in their place, rank and value unchanged, no card and nothing to open.
 */
export function BoardRowView({
  row,
  shared,
  pinned = false,
  showTime = false,
  sub,
  onOpen,
}: {
  row: BoardRow;
  shared: boolean;
  pinned?: boolean;
  showTime?: boolean;
  sub?: ReactNode;
  onOpen?: ((row: BoardRow) => void) | undefined;
}) {
  const name = rowName(row);
  const open = onOpen && canOpenCard(row) ? () => onOpen(row) : undefined;
  const parts = (
    <>
      {pinned ? (
        <span className="lb-place lb-place-me">{row.rank.toLocaleString("en-GB")}</span>
      ) : (
        <Place rank={row.rank} shared={shared} />
      )}
      <span className="lb-who">
        <NameplateStrip player={rowNameplate(row)} label={name} />
        {row.top500 ? (
          <Top500Line rank={row.top500} />
        ) : sub ? (
          <span className="lb-sub" data-ellipsis>
            {sub}
          </span>
        ) : null}
      </span>
      {showTime && typeof row.timeMs === "number" ? (
        <span className="lb-time">{boardTime(row.timeMs)}</span>
      ) : null}
      <span className="lb-value">{row.value.toLocaleString("en-GB")}</span>
    </>
  );
  const label = `${row.rank}${shared ? " (shared)" : ""}, ${name}, ${row.value.toLocaleString("en-GB")}`;
  return (
    <li
      className="lb-row"
      data-board-row={row.rank}
      data-me={row.isMe ? "" : undefined}
      data-pinned={pinned ? "" : undefined}
      data-hidden-player={row.hidden ? "" : undefined}
      data-has-card={row.card ? "" : undefined}
    >
      {open ? (
        <button
          type="button"
          className="lb-row-in press"
          onClick={open}
          aria-label={`${label}. Open card`}
          data-open-card
        >
          {parts}
        </button>
      ) : (
        <span className="lb-row-in" aria-label={label}>
          {parts}
        </span>
      )}
    </li>
  );
}

/** Whether a row shares its place with the row before or after it. */
function sharedAt(rows: readonly BoardRow[], i: number): boolean {
  const r = rows[i]!;
  return (
    (i > 0 && rows[i - 1]!.rank === r.rank) || (i + 1 < rows.length && rows[i + 1]!.rank === r.rank)
  );
}

/**
 * A board: its rows, then your own row pinned below when it isn't among them (mockups 01 and 02). `footer` sits
 * between the list and the pinned row ("Scroll for the top 500", "…").
 */
export function BoardList({
  rows,
  me,
  showTime = false,
  footer,
  meSub,
  label,
  onOpen,
}: {
  rows: readonly BoardRow[];
  me: BoardRow | null | undefined;
  showTime?: boolean;
  footer?: ReactNode;
  meSub?: ReactNode;
  label: string;
  onOpen?: (row: BoardRow) => void;
}) {
  const meShown = rows.some((r) => r.isMe);
  return (
    <div className="lb-board" data-board-list>
      <ol className="lb-rows" aria-label={label}>
        {rows.map((row, i) => (
          <BoardRowView
            key={`${row.rank}-${i}`}
            row={row}
            shared={sharedAt(rows, i)}
            showTime={showTime}
            onOpen={onOpen}
          />
        ))}
      </ol>
      {footer}
      {me && !meShown ? (
        <ol className="lb-rows lb-pinned" aria-label="Your place" data-board-pinned>
          <BoardRowView
            row={me}
            shared={false}
            pinned
            showTime={showTime}
            sub={meSub}
            onOpen={onOpen}
          />
        </ol>
      ) : null}
    </div>
  );
}

/**
 * The top 3 as full cards above the rows (Joe's rule, 11 Nov 2026), podium-style: 1st in the middle on wide screens,
 * stacked 1st, 2nd, 3rd on phones. Places and scores sit under each card, never on it. A hidden player keeps "Hidden
 * player" with no card; a tap on a card opens it.
 */
export function BoardPodium({
  rows,
  showTime = false,
  onOpen,
}: {
  rows: readonly BoardRow[];
  showTime?: boolean;
  onOpen?: (row: BoardRow) => void;
}) {
  const top = rows.slice(0, 3).filter((r) => r.rank <= 3);
  if (top.length === 0) return null;
  return (
    <ol className="lb-podium" aria-label="Top 3" data-board-podium={top.length}>
      {top.map((row, i) => {
        const name = rowName(row);
        const shared = sharedAt(rows, i);
        const card =
          row.card && canOpenCard(row) ? (
            <PlayerCard
              look={nameplateLook(row.card)}
              name={row.name!}
              playerNumber={row.playerNumber}
              title={titleName(row.card.title)}
              badges={row.card.badges}
              label={`${name}’s card`}
            />
          ) : (
            <span className="lb-podium-plain" data-hidden-player={row.hidden ? "" : undefined}>
              <NameplateStrip player={rowNameplate(row)} label={name} />
            </span>
          );
        return (
          <li
            key={`${row.rank}-${i}`}
            className="lb-podium-step"
            data-podium-place={i + 1}
            data-me={row.isMe ? "" : undefined}
          >
            {onOpen && canOpenCard(row) ? (
              <button
                type="button"
                className="lb-podium-card press"
                data-names=""
                data-skin-off=""
                onClick={() => onOpen(row)}
                aria-label={`${ordinal(row.rank)}, ${name}. Open card`}
                data-open-card
              >
                {card}
              </button>
            ) : (
              <span className="lb-podium-card" data-names="" data-skin-off="">
                {card}
              </span>
            )}
            {/* S5 PR C (Joe, 29 Nov 2026): the foot is the place's podium block, the value (and time) in its panel. */}
            <span className="lb-podium-foot">
              <PodiumBlock
                place={Math.min(3, Math.max(1, row.rank)) as 1 | 2 | 3}
                panel={
                  <>
                    {showTime && typeof row.timeMs === "number" ? (
                      <span className="lb-time">{boardTime(row.timeMs)}</span>
                    ) : null}
                    <span className="lb-value">{row.value.toLocaleString("en-GB")}</span>
                  </>
                }
              >
                <Medal place={row.rank} shared={shared} size="m" />
              </PodiumBlock>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** A player's full card, opened from a row or the podium (the shared NameplateSheet; only a visible player with a card). */
export function CardSheet({ row, onClose }: { row: BoardRow | null; onClose: () => void }) {
  if (!row) return null;
  return (
    <NameplateSheet player={rowNameplate(row)} onClose={onClose}>
      {row.top500 ? top500Label(row.top500) : ordinal(row.rank)}
      {" · "}
      {row.value.toLocaleString("en-GB")}
    </NameplateSheet>
  );
}

/** The card a screen has open (one at a time). */
export function useOpenCard(): [BoardRow | null, (row: BoardRow) => void, () => void] {
  return useNameplateSheet<BoardRow>();
}

/* ------------------------------------------------------------------ Stage 7: the board opened on you */

/**
 * A row's small player mark (Stage 7, PR 1). Stage 6's chip (the avatar ringed in its frame's metal, #550) replaces
 * this one function once it is on main; until then it is today's avatar: the card's avatar, a guest's colour badge, or
 * a hidden player's plain neutral disc.
 */
function RowChip({ row }: { row: BoardRow }) {
  const player = rowNameplate(row);
  if (player.kind === "card") {
    const look = nameplateLook(player.card);
    return (
      <span className="lb-chip-mark" data-row-chip="card">
        {look.avatar ? <Avatar look={look.avatar} size={30} /> : null}
      </span>
    );
  }
  if (player.kind === "plain") {
    // A row with no card (its card read failed): the player's colour (the --jz-player-N token) and initial.
    const coloured = typeof player.colour === "number";
    return (
      <span
        className={`lb-chip-mark lb-chip-disc${coloured ? " lb-chip-colour" : ""}`}
        data-row-chip={coloured ? "plain" : "initial"}
        style={coloured ? playerDiscStyle(player.colour as number) : undefined}
        aria-hidden="true"
      >
        {player.name.slice(0, 1).toUpperCase()}
      </span>
    );
  }
  return <span className="lb-chip-mark lb-chip-disc" data-row-chip="hidden" data-hidden-disc="" aria-hidden="true" />;
}

/** One style object per colour (CLAUDE.md working rule 6's spirit: no fresh object on every render). */
const DISC_STYLES = new Map<number, { background: string }>();
function playerDiscStyle(colour: number): { background: string } {
  let style = DISC_STYLES.get(colour);
  if (!style) DISC_STYLES.set(colour, (style = { background: `var(--jz-player-${colour})` }));
  return style;
}

/**
 * A slim row's place: the medal art for 1st to 3rd, then the number with thousands commas ("12,313"; a board opened on
 * you reaches places far past the top 500), a shared place marked "=".
 */
function SlimPlace({ rank, shared }: { rank: number; shared: boolean }) {
  if (rank <= 3) return <Place rank={rank} shared={shared} />;
  const n = rank.toLocaleString("en-GB");
  return (
    <span className="lb-place lb-slim-place" data-shared={shared ? "" : undefined} aria-label={shared ? `Joint ${n}` : undefined}>
      {shared ? `=${n}` : n}
    </span>
  );
}

/** A row's tier emblem, small, beside the name (visible, placed players only). */
function RowTier({ tier }: { tier: string | null | undefined }) {
  const src = tier ? emblemRender(tier) : null;
  return src ? <img className="lb-slim-tier" src={src} alt="" aria-hidden="true" width={20} height={20} data-row-tier={tier ?? ""} /> : null;
}

/**
 * A slim 46 px row (Stage 7; Joe, 30 Nov 2026): place, the player's chip, name and tier emblem, value, on the board's
 * solid panel; your own row a little taller, with the gap to the next place. A visible player's row opens their full
 * card; a hidden player opens nothing.
 */
export function SlimRow({
  row,
  shared,
  gap,
  onOpen,
}: {
  row: BoardRow;
  shared: boolean;
  gap?: BoardGap | null | undefined;
  onOpen?: ((row: BoardRow) => void) | undefined;
}) {
  const name = rowName(row);
  const open = onOpen && canOpenCard(row) ? () => onOpen(row) : undefined;
  const gapText = row.isMe ? gapLine(gap) : null;
  const parts = (
    <>
      <SlimPlace rank={row.rank} shared={shared} />
      <RowChip row={row} />
      <span className="lb-slim-who">
        <span className="lb-slim-name">
          <span className="lb-slim-text" data-ellipsis>
            {name}
          </span>
          <RowTier tier={row.hidden ? null : row.tier} />
        </span>
        {gapText ? (
          <span className="lb-slim-gap" data-board-gap>
            {gapText}
          </span>
        ) : null}
      </span>
      <span className="lb-value">{row.value.toLocaleString("en-GB")}</span>
    </>
  );
  const label = `${row.rank}${shared ? " (shared)" : ""}, ${name}, ${row.value.toLocaleString("en-GB")}${gapText ? `, ${gapText}` : ""}`;
  return (
    <li
      className="lb-slim"
      data-board-row={row.rank}
      data-me={row.isMe ? "" : undefined}
      data-hidden-player={row.hidden ? "" : undefined}
      data-has-card={row.card ? "" : undefined}
    >
      {open ? (
        <button type="button" className="lb-slim-in press" onClick={open} aria-label={`${label}. Open card`} data-open-card>
          {parts}
        </button>
      ) : (
        <span className="lb-slim-in" aria-label={label}>
          {parts}
        </span>
      )}
    </li>
  );
}

/** The board opened on you: your row with the rows above and below, slim, on one solid panel. */
export function AroundList({
  rows,
  gap,
  label,
  onOpen,
}: {
  rows: readonly BoardRow[];
  gap: BoardGap | null | undefined;
  label: string;
  onOpen?: (row: BoardRow) => void;
}) {
  return (
    <div className="lb-board" data-board-around>
      <ol className="lb-rows" aria-label={label}>
        {rows.map((row, i) => (
          <SlimRow key={`${row.rank}-${i}`} row={row} shared={sharedAt(rows, i)} gap={gap} onOpen={onOpen} />
        ))}
      </ol>
    </div>
  );
}

/**
 * The small top 3 above the board opened on you (Stage 7; Joe, 30 Nov 2026): medal, chip, name and value for each,
 * side by side. The full-card podium stays behind "Top of the board".
 */
export function TopThree({ rows, onOpen }: { rows: readonly BoardRow[]; onOpen?: (row: BoardRow) => void }) {
  const top = rows.slice(0, 3);
  if (top.length === 0) return null;
  return (
    <ol className="lb-top3" aria-label="Top 3" data-board-top3={top.length}>
      {top.map((row, i) => {
        const name = rowName(row);
        const shared = sharedAt(top, i);
        const inner = (
          <>
            <RowChip row={row} />
            <span className="lb-top3-name" data-ellipsis>
              {name}
            </span>
            <span className="lb-top3-value">
              <Medal place={row.rank} shared={shared} />
              <span className="lb-value">{row.value.toLocaleString("en-GB")}</span>
            </span>
          </>
        );
        const label = `${ordinal(row.rank)}${shared ? " (shared)" : ""}, ${name}, ${row.value.toLocaleString("en-GB")}`;
        return (
          <li key={`${row.rank}-${i}`} className="lb-top3-item" data-me={row.isMe ? "" : undefined} data-hidden-player={row.hidden ? "" : undefined}>
            {onOpen && canOpenCard(row) ? (
              <button type="button" className="lb-top3-in press" onClick={() => onOpen(row)} aria-label={`${label}. Open card`} data-open-card>
                {inner}
              </button>
            ) : (
              <span className="lb-top3-in" aria-label={label}>
                {inner}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
