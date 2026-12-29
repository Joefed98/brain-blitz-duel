import { useRouter } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";

import { PodiumBlock } from "@/design/art";
import { compactEmblemUrl, top500EmblemUrl } from "@/design/art/rewardArt";
import { Button, Medal, Sheet } from "@/design/components";
import {
  FitName,
  NameplateFullCard,
  NameplateSheet,
  NameplateStrip,
  PlayerCard,
  nameplateLook,
  nameplateOpens,
  useFitName,
  useNameplateSheet,
  type NameplatePlayer,
} from "@/design/identity";
import { PlayerBand, PlayerDisc, cardPlayerFromNameplate } from "@/design/identity/card";
import { titleName } from "@/lib/badges/catalogue";
import {
  boardTime,
  gapLine,
  ordinal,
  rowName,
  top500Label,
  yesterdayHeading,
  yesterdayNames,
  yesterdayNamesShort,
  type BoardGap,
  type BoardRow,
  type DailyYesterday,
} from "@/lib/leaderboards/boards";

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

/** A row's edge and ring: the player's own colour (visible players only). */
export function rowColour(row: BoardRow): CSSProperties | undefined {
  const shown = !row.deleted && (row.isMe || !row.hidden);
  return shown && typeof row.colour === "number" ? ({ "--you": `var(--jz-player-${Math.max(0, Math.min(31, row.colour))})` } as CSSProperties) : undefined;
}

/** A row's place: the medal art for 1st to 3rd, the number from 4th; shared places marked. */
function Place({ rank, shared }: { rank: number; shared: boolean }) {
  return (
    <span className="lb-place">
      <Medal family="flight" place={rank} shared={shared} />
    </span>
  );
}

/** A row that opens a full card: a visible player with a card (never a hidden or deleted row). */
export function canOpenCard(row: BoardRow): boolean {
  return nameplateOpens(rowNameplate(row));
}

/**
 * A row's player as their card band (Joe, 4 Dec 2026: every board row shows the art people choose): stage 6's
 * PlayerBand (#600), the card art cut to the band, the frame's metal as its edge, the avatar ringed in it, the name in
 * its name colour on a soft shade under the name only (4.5:1), never cut (it shrinks to 10 px, then takes two lines),
 * the tier emblem at the far end. 60 px (stage 6's BAND_H; Joe, 4 Dec 2026: lower and the art reads as a dark shadow),
 * the art clear above the strip that holds the avatar and name. Places, scores and times stay outside it. Only a visible account with a card: a row with no card (its
 * card read failed) or a hidden or deleted player keeps the plain disc and name (`null` here). Your own row carries the
 * band's "You" tag where the board marks you.
 */
export function RowBand({ row, you = false, ownName = false }: { row: BoardRow; you?: boolean; /** Your own band says "Sol (you)" (the leaderboards; elsewhere its "You" tag). */ ownName?: boolean }) {
  const player = rowNameplate(row);
  if (player.kind !== "card") return null;
  return <PlayerBand player={cardPlayerFromNameplate(player)} label={ownName ? `${player.name} (you)` : player.name} you={you} breaks="natural" />;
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
  timeLast = false,
  ownName = false,
  sub,
  onOpen,
}: {
  row: BoardRow;
  shared: boolean;
  pinned?: boolean;
  showTime?: boolean;
  /** The Daily's headed columns (Stage 7, PR 2): score, then time, in fixed columns under the column heading. */
  timeLast?: boolean;
  /** RowBand's `ownName`. */
  ownName?: boolean;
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
        {rowNameplate(row).kind === "card" ? (
          <span className="lb-band" data-row-band="">
            <RowBand row={row} you={row.isMe} ownName={ownName && row.isMe} />
          </span>
        ) : (
          <NameplateStrip player={rowNameplate(row)} label={name} fitName />
        )}
        {row.top500 ? (
          <Top500Line rank={row.top500} />
        ) : sub ? (
          <span className="lb-sub" data-ellipsis>
            {sub}
          </span>
        ) : null}
      </span>
      {showTime && !timeLast && typeof row.timeMs === "number" ? (
        <span className="lb-time">{boardTime(row.timeMs)}</span>
      ) : null}
      <span className="lb-value">{row.value.toLocaleString("en-GB")}</span>
      {showTime && timeLast ? <span className="lb-time">{typeof row.timeMs === "number" ? boardTime(row.timeMs) : ""}</span> : null}
    </>
  );
  const label = `${row.rank}${shared ? " (shared)" : ""}, ${name}, ${row.value.toLocaleString("en-GB")}${showTime && timeLast && typeof row.timeMs === "number" ? `, ${boardTime(row.timeMs)}` : ""}`;
  return (
    <li
      className="lb-row"
      style={rowColour(row)}
      data-board-row={row.rank}
      data-me={row.isMe ? "" : undefined}
      data-pinned={pinned ? "" : undefined}
      data-hidden-player={row.hidden ? "" : undefined}
      data-has-card={row.card ? "" : undefined}
      data-banded={rowNameplate(row).kind === "card" ? "" : undefined}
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
export function sharedAt(rows: readonly BoardRow[], i: number): boolean {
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
  skip = 0,
  me,
  showTime = false,
  timeLast = false,
  footer,
  meSub,
  ownName = false,
  label,
  onOpen,
}: {
  rows: readonly BoardRow[];
  /** Rows already drawn above the list (the podium's, `podiumCount`): left out here, still counted for shared places and your row. */
  skip?: number;
  me: BoardRow | null | undefined;
  showTime?: boolean;
  timeLast?: boolean;
  footer?: ReactNode;
  meSub?: ReactNode;
  /** RowBand's `ownName`. */
  ownName?: boolean;
  label: string;
  onOpen?: (row: BoardRow) => void;
}) {
  const meShown = rows.some((r) => r.isMe);
  return (
    <div className="lb-board" data-board-list data-time-last={showTime && timeLast ? "" : undefined}>
      <ol className="lb-rows" aria-label={label}>
        {rows.map((row, i) =>
          i < skip ? null : (
            <BoardRowView
              key={`${row.rank}-${i}`}
              row={row}
              shared={sharedAt(rows, i)}
              showTime={showTime}
              timeLast={timeLast}
              ownName={ownName}
              onOpen={onOpen}
            />
          ),
        )}
      </ol>
      {footer}
      {me && !meShown ? (
        <ol className="lb-rows lb-pinned" aria-label="Your place" data-board-pinned>
          <BoardRowView
            row={me}
            shared={false}
            pinned
            showTime={showTime}
            timeLast={timeLast}
            sub={meSub}
            onOpen={onOpen}
          />
        </ol>
      ) : null}
    </div>
  );
}

/** How many of a board's first rows its podium draws (the first three placed 1st to 3rd), so a list can start after them. */
export function podiumCount(rows: readonly BoardRow[]): number {
  return rows.slice(0, 3).filter((r) => r.rank <= 3).length;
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
  const top = rows.slice(0, podiumCount(rows));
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
              fitName
            />
          ) : (
            <span className="lb-podium-plain" data-hidden-player={row.hidden ? "" : undefined}>
              <NameplateStrip player={rowNameplate(row)} label={name} fitName />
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
                family="flight"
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
                <Medal family="flight" place={row.rank} shared={shared} size="m" />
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
  const router = useRouter({ warn: false });
  if (!row) return null;
  // By player number: a board row carries no id (leaderboards-check). A hidden or deleted row has none.
  const number = row.hidden || row.deleted ? null : row.playerNumber;
  const action = number ? (
    <Button
      variant="secondary"
      size={52}
      block
      onClick={() => {
        onClose();
        void router?.navigate({ to: "/career" as never, search: (row.isMe ? {} : { player: String(number) }) as never });
      }}
      data-card-career
    >
      Career
    </Button>
  ) : null;
  return (
    <NameplateSheet player={rowNameplate(row)} onClose={onClose} fitName action={action}>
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
 * A row's small player mark (Stage 7, PR 1): stage 6's chip disc (`PlayerDisc`, the avatar ringed in its frame's metal;
 * Joe, 30 Nov 2026), 30 px. A row with no card (its card read failed) takes the disc's colour-and-initial form; a
 * hidden or deleted player its plain neutral disc. The slim row draws the name and tier emblem itself, beside it.
 */
export function RowChip({ row, size = 30 }: { row: BoardRow; size?: 20 | 30 | 40 }) {
  const player = rowNameplate(row);
  if (player.kind === "card")
    return (
      <span className="lb-chip-mark" data-row-chip="card" aria-hidden="true">
        <PlayerDisc player={{ kind: "card", name: player.name, look: nameplateLook(player.card) }} size={size} />
      </span>
    );
  if (player.kind === "plain" && typeof player.colour === "number")
    return (
      <span className="lb-chip-mark" data-row-chip="plain" aria-hidden="true">
        <PlayerDisc player={{ kind: "guest", name: player.name, guestColour: player.colour }} size={size} />
      </span>
    );
  if (player.kind === "plain")
    return (
      <span className="lb-chip-mark lb-chip-disc" data-row-chip="initial" aria-hidden="true">
        {player.name.slice(0, 1).toUpperCase()}
      </span>
    );
  return (
    <span className="lb-chip-mark" data-row-chip="hidden" data-hidden-disc="" aria-hidden="true">
      <PlayerDisc player={{ kind: "hidden", name: "Hidden player" }} size={size} />
    </span>
  );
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
function RowTier({ tier, ref }: { tier: string | null | undefined; ref?: RefObject<HTMLImageElement | null> }) {
  const src = tier ? compactEmblemUrl(tier) : null;
  return src ? <img ref={ref} className="lb-slim-tier" src={src} alt="" aria-hidden="true" width={20} height={20} data-row-tier={tier ?? ""} /> : null;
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
  gapExtra,
  showTime = false,
  markYou = true,
  ownName = false,
  onOpen,
}: {
  row: BoardRow;
  shared: boolean;
  gap?: BoardGap | null | undefined;
  /** Words after the gap in your row ("top 18%" on the Daily). */
  gapExtra?: string | null | undefined;
  /** The Daily's Time column (time used), after the score. */
  showTime?: boolean;
  /**
   * Your own row's name says " (you)" (false: the gold bar alone marks it, King of the Hill's rows). The name is always
   * drawn whole, shrunk to fit, never "…" (FitRowName; Joe's rule, 4 Dec 2026).
   */
  markYou?: boolean;
  /** RowBand's `ownName`. */
  ownName?: boolean;
  onOpen?: ((row: BoardRow) => void) | undefined;
}) {
  const name = rowName(row);
  const open = onOpen && canOpenCard(row) ? () => onOpen(row) : undefined;
  const gapText = row.isMe ? [gapLine(gap), gapExtra].filter(Boolean).join(" · ") || null : null;
  const time = showTime && typeof row.timeMs === "number" ? boardTime(row.timeMs) : null;
  const band = rowNameplate(row).kind === "card";
  const parts = (
    <>
      <SlimPlace rank={row.rank} shared={shared} />
      {band ? null : <RowChip row={row} />}
      <span className="lb-slim-who" data-row-band={band ? "" : undefined}>
        {band ? (
          <span className="lb-band">
            <RowBand row={row} you={row.isMe && markYou} ownName={ownName && row.isMe} />
          </span>
        ) : (
          <span className="lb-slim-name">
            {/* Without markYou, your own row is marked by its gold bar alone (" (you)" stays in the label). */}
            <FitRowName name={!markYou && row.isMe && row.name ? row.name : name} tier={row.hidden ? null : row.tier} />
          </span>
        )}
        {gapText ? (
          <span className="lb-slim-gap" data-board-gap>
            {gapText}
          </span>
        ) : null}
      </span>
      <span className="lb-value">{row.value.toLocaleString("en-GB")}</span>
      {showTime ? <span className="lb-time">{time ?? ""}</span> : null}
    </>
  );
  const label = `${row.rank}${shared ? " (shared)" : ""}, ${name}, ${row.value.toLocaleString("en-GB")}${time ? `, ${time}` : ""}${gapText ? `, ${gapText}` : ""}`;
  return (
    <li
      className="lb-slim"
      style={rowColour(row)}
      data-board-row={row.rank}
      data-me={row.isMe ? "" : undefined}
      data-hidden-player={row.hidden ? "" : undefined}
      data-has-card={row.card ? "" : undefined}
      data-banded={band ? "" : undefined}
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
/** A row's name kept whole (useFitName: the tier emblem put away, then the font cut to fit, never "…"). */
function FitRowName({ name, tier }: { name: string; tier: string | null | undefined }) {
  const box = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const emblem = useRef<HTMLImageElement>(null);
  useFitName(box, text, `${name}|${tier ?? ""}`, emblem);
  return (
    <>
      <span ref={box} className="lb-slim-text" data-fit-name="">
        <span ref={text} data-fit-text="">
          {name}
        </span>
      </span>
      <RowTier tier={tier} ref={emblem} />
    </>
  );
}

export function AroundList({
  rows,
  gap,
  gapExtra,
  showTime = false,
  markYou = true,
  ownName = false,
  label,
  onOpen,
}: {
  rows: readonly BoardRow[];
  gap: BoardGap | null | undefined;
  gapExtra?: string | null | undefined;
  showTime?: boolean;
  /** SlimRow's `markYou`. */
  markYou?: boolean;
  /** RowBand's `ownName`. */
  ownName?: boolean;
  label: string;
  onOpen?: (row: BoardRow) => void;
}) {
  return (
    <div className="lb-board" data-board-around data-time-last={showTime ? "" : undefined}>
      <ol className="lb-rows" aria-label={label}>
        {rows.map((row, i) => (
          <SlimRow
            key={`${row.rank}-${i}`}
            row={row}
            shared={sharedAt(rows, i)}
            gap={gap}
            gapExtra={gapExtra}
            showTime={showTime}
            markYou={markYou}
            ownName={ownName}
            onOpen={onOpen}
          />
        ))}
      </ol>
    </div>
  );
}

/**
 * A category board's head (Stage 7, PR 4; the signed layout of 24 Dec 2026): a panel edged in the category's own colour
 * (its `--category-*` token), "Top Logic players" and, where `lead` is given, the #1 player's card band with "1st in
 * Logic" under the name and the rating on the right, a tap opening their card like any row. A hidden #1 shows "Hidden
 * player" and no card. Shown above the board opened on you in place of the small top 3; on the top view (the full-card
 * podium below) it carries the title only, so nobody is drawn twice.
 */
export function CategoryLead({
  category,
  label,
  lead,
  onOpen,
}: {
  category: string;
  label: string;
  /** The board's #1 (the opened-on-you read's first top row); null for the title alone. */
  lead: BoardRow | null;
  onOpen?: ((row: BoardRow) => void) | undefined;
}) {
  const style = { "--lb-cat": `var(--category-${category})` } as CSSProperties;
  const first = lead && lead.rank === 1 ? lead : null;
  const name = first ? rowName(first) : "";
  const card = first ? (
    <>
      {rowNameplate(first).kind === "card" ? (
        <span className="lb-band">
          <RowBand row={first} />
        </span>
      ) : (
        <span className="lb-catlead-plain">
          <RowChip row={first} />
          <span className="lb-slim-name">
            <FitRowName name={name} tier={null} />
          </span>
        </span>
      )}
      <span className="lb-catlead-caption" data-category-caption>
        {`1st in ${label}`}
      </span>
      <span className="lb-value">{first.value.toLocaleString("en-GB")}</span>
    </>
  ) : null;
  return (
    <section className="lb-catlead" style={style} data-category-lead={category} data-title-only={first ? undefined : ""} aria-label={`${label} board`}>
      <p className="lb-catlead-title">{`Top ${label} players`}</p>
      {first ? (
        <div className="lb-catlead-first" data-category-first data-hidden-player={first.hidden ? "" : undefined} style={rowColour(first)}>
          {onOpen && canOpenCard(first) ? (
            <button
              type="button"
              className="lb-catlead-card press"
              onClick={() => onOpen(first)}
              aria-label={`1st in ${label}, ${name}, ${first.value.toLocaleString("en-GB")}. Open card`}
              data-open-card
            >
              {card}
            </button>
          ) : (
            <div className="lb-catlead-card">{card}</div>
          )}
        </div>
      ) : null}
    </section>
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
            <FitName className="lb-top3-name" text={name} />
            <span className="lb-top3-value">
              <Medal family="flight" place={row.rank} shared={shared} />
              <span className="lb-value">{row.value.toLocaleString("en-GB")}</span>
            </span>
          </>
        );
        const label = `${ordinal(row.rank)}${shared ? " (shared)" : ""}, ${name}, ${row.value.toLocaleString("en-GB")}`;
        return (
          <li key={`${row.rank}-${i}`} className="lb-top3-item" style={rowColour(row)} data-me={row.isMe ? "" : undefined} data-hidden-player={row.hidden ? "" : undefined}>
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

/**
 * The Daily's column heading (Stage 7, PR 2; Joe, 30 Nov 2026): Place, Player, Score and Time (time used, the
 * tie-break), lined up over the rows below it: `slim` over the board opened on you, `full` over the top 100 and friends.
 */
export function ColumnHead({ variant }: { variant: "slim" | "full" }) {
  return (
    <div className="lb-colh" data-colh={variant} aria-hidden="true" data-board-colh>
      <span className="lb-colh-place">Place</span>
      <span className="lb-colh-player">Player</span>
      <span className="lb-colh-score">Score</span>
      <span className="lb-colh-time">Time</span>
    </div>
  );
}

const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Joint winners' names on one line, or "Juniper and 2 others" once they don't fit (Joe, 4 Dec 2026): the full line is
 * measured in a hidden copy against the space the line has, before paint and again when that space changes.
 */
function useNamesFit(full: string, joint: boolean): [RefObject<HTMLSpanElement | null>, RefObject<HTMLSpanElement | null>, boolean] {
  const lineRef = useRef<HTMLSpanElement>(null);
  const probeRef = useRef<HTMLSpanElement>(null);
  const [short, setShort] = useState(false);
  useBeforePaint(() => {
    const line = lineRef.current;
    const probe = probeRef.current;
    if (!joint || !line || !probe) return;
    const fit = () => {
      if (line.clientWidth === 0) return;
      setShort(probe.scrollWidth > line.clientWidth + 1);
    };
    fit();
    let live = true;
    document.fonts?.ready.then(() => live && fit(), () => undefined);
    if (typeof ResizeObserver === "undefined") return () => void (live = false);
    const watch = new ResizeObserver(fit);
    watch.observe(line);
    return () => {
      live = false;
      watch.disconnect();
    };
  }, [full, joint]);
  return [lineRef, probeRef, joint && short];
}

/**
 * Yesterday's winner (Stage 7, PR 2): kept on today's Daily board for 24 hours after their board froze. Joint winners
 * are named together ("Juniper, Fen and Ivy", or "Juniper and 2 others" when they don't fit), a hidden winner as "Hidden
 * player"; the chip is the first winner's. A tap opens the winner's card, or, for joint winners, every winner's card
 * (`onOpenAll`, WinnersSheet).
 */
export function YesterdayStrip({
  yesterday,
  onOpen,
  onOpenAll,
}: {
  yesterday: DailyYesterday;
  onOpen?: (row: BoardRow) => void;
  onOpenAll?: () => void;
}) {
  const first = yesterday.winners[0];
  const joint = yesterday.winners.length > 1;
  const full = yesterdayNames(yesterday);
  const [lineRef, probeRef, short] = useNamesFit(full, joint);
  if (!first) return null;
  const date = yesterdayDate(yesterday);
  const heading = yesterdayHeading(yesterday);
  const names = short ? yesterdayNamesShort(yesterday) : full;
  // The short line keeps "and 2 others" whole; on the narrowest phones the whole line shrinks (FitName), never "…".
  const firstName = yesterdayNames({ ...yesterday, winners: [first] });
  const value = first.value.toLocaleString("en-GB");
  const inner = (
    <>
      <RowChip row={first} size={40} />
      <span className="lb-yest-text">
        <span className="lb-yest-head">{heading}</span>
        {/* The line kept whole (Joe's rule: no name is ever cut): "… and 2 others" when the names don't fit, then shrunk. */}
        <FitName className="lb-yest-name" text={names} boxRef={lineRef} data-names-short={short ? "" : undefined}>
          {short ? (
            <>
              <span className="lb-yest-first">{firstName}</span>
              <span className="lb-yest-more">{names.slice(firstName.length)}</span>
            </>
          ) : (
            names
          )}
        </FitName>
        {joint ? (
          <span className="lb-yest-probe" aria-hidden="true" ref={probeRef}>
            {full}
          </span>
        ) : null}
      </span>
      <span className="lb-yest-side">
        <span className="lb-value">{value}</span>
        <span className="lb-yest-date">{date}</span>
      </span>
    </>
  );
  const label = `${heading}, ${date}: ${full}, ${value}`;
  const open = joint ? onOpenAll : onOpen && canOpenCard(first) ? () => onOpen(first) : undefined;
  return (
    <div
      className="lb-yest"
      data-daily-yesterday={yesterday.winners.length}
      data-hidden-player={first.hidden || first.deleted ? "" : undefined}
    >
      {open ? (
        <button type="button" className="lb-yest-in press" onClick={open} aria-label={`${label}. ${joint ? "Open their cards" : "Open card"}`} data-open-card>
          {inner}
        </button>
      ) : (
        <span className="lb-yest-in" aria-label={label}>
          {inner}
        </span>
      )}
    </div>
  );
}

function yesterdayDate(y: DailyYesterday): string {
  return new Date(`${y.day}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}

/**
 * Every joint winner of yesterday's Daily in one sheet (Joe, 4 Dec 2026): each visible account's full card, a hidden or
 * deleted winner as "Hidden player" on a plain disc, a player with no card their colour and initial; each with 1st and
 * the score.
 */
export function WinnersSheet({ yesterday, onClose }: { yesterday: DailyYesterday | null; onClose: () => void }) {
  if (!yesterday || yesterday.winners.length < 2) return null;
  const date = yesterdayDate(yesterday);
  return (
    <Sheet onClose={onClose} title={yesterdayHeading(yesterday)} closeLabel="Close" data={{ "data-winners-sheet": "" }}>
      <div className="nameplate-sheet lb-winners" data-names="">
        <p className="nameplate-sheet-line">
          {date} · joint 1st · {yesterday.winners[0]!.value.toLocaleString("en-GB")}
        </p>
        <ul className="lb-winners-list">
          {yesterday.winners.map((row, i) => {
            const player = rowNameplate(row);
            return (
              <li key={i} data-winner={i + 1} data-hidden-player={player.kind === "hidden" ? "" : undefined}>
                {nameplateOpens(player) ? <NameplateFullCard player={player} fitName /> : <NameplateStrip player={player} label={rowName(row)} fitName />}
              </li>
            );
          })}
        </ul>
      </div>
    </Sheet>
  );
}
