/**
 * Home's sections (phase 2 step 3, 14 Nov 2026; P1, 21 Nov 2026: Joe's mix of H1 and H2, plan section 3.3, mockups
 * docs/polish-plan-final/direction/pages/home-mixed-*). Under the player banner (PlayerBanner.tsx): Today, the three
 * cards (Daily Puzzle, Daily Arcade, Featured; stage 10 PR 10.1) with the streak's flame; Play friends with Create and Join;
 * Jump back in (this device's last four games). This week (the season pass's weekly challenges) and Friends are the
 * computer's side column only. Each section shows only what exists for this player today and draws nothing
 * otherwise, so a switched-off feature leaves no gap.
 */
import { FitText } from "@/components/app/FitText";
import { MoreLink } from "@/components/app/MoreLink";
import { useRouter } from "@tanstack/react-router";
import type { CSSProperties, ReactNode } from "react";

import { GameIcon } from "@/components/app/GameIcon";
import { JoulesBolt } from "@/components/pass/JoulesBolt";
import { PlayerBadge } from "@/components/duel/PlayerBadge";
import { Button, GameTile, Icon, Progress, SectionHeader, type IconName } from "@/design/components";
import { MiniCard, type CardLook } from "@/design/identity";
import type { OverviewFriend } from "@/lib/data/friends.server";
import { PUZZLE_REGISTRY, puzzleInfo, puzzleName } from "@/lib/duel/catalogue";
import { arcadeGroupOf } from "@/lib/duel/arcadeGroups";
import type { DailyKind, DailyStatus } from "@/lib/duel/daily";
import { streakFlame, streakLabel, todayCards, type TodayCard } from "@/lib/home/todayThree";
import type { PuzzleType } from "@/lib/duel/types";
import { statusText } from "@/lib/friends/friends";
import { gamePageHref } from "@/lib/nav/gamePage";
import { bestOf, levelStarsOf, type PracticeProgressView } from "@/lib/practice/progress";
import { usePass } from "@/lib/pass/passApi";
import type { RatedPick } from "@/lib/rated/backend";
import { pickLabel } from "@/lib/rated/rules";
import { unlockAudio } from "@/lib/sound";
import { useClock } from "@/components/app/useClock";

import { HomeArt } from "./HomeArt";

type Router = ReturnType<typeof useRouter>;

/** Pushed from Home, so Back returns to Home. */
export function openFromHome(router: Router, to: string, search?: Record<string, string>): void {
  unlockAudio();
  void router.navigate({ to: to as never, ...(search ? { search: search as never } : {}), state: { fromPlayTab: true } as never });
}

/** A game's page (gamePageHref, the Games session's), pushed from Home. */
export function openGame(router: Router, type: string): void {
  unlockAudio();
  void router.navigate({ href: gamePageHref(type), state: { fromPlayTab: true } as never } as never);
}

/* ------------------------------------------------------------------ today's three */

const nf = new Intl.NumberFormat("en-GB");

/** The Featured card's glow: its game's category colour, or its arcade group's (the tiles' border colours). */
function featuredLight(type: PuzzleType): string {
  const group = arcadeGroupOf(type);
  return group ? `var(--group-${group})` : `var(--category-${puzzleInfo(type).category})`;
}

/** A game's family by name: its puzzle category or its arcade group. */
function familyOf(type: PuzzleType): string {
  return pickLabel((arcadeGroupOf(type) ?? puzzleInfo(type).category) as RatedPick);
}

function TodayCardView({ card, art, light, onOpen }: { card: TodayCard; art: ReactNode; light?: string | undefined; onOpen: () => void }) {
  return (
    <button
      type="button"
      className="hp-daily hp-today-card jz-panel press"
      data-hp-daily={card.kind}
      data-today-done={card.done ? "" : undefined}
      data-daily-open={card.kind === "featured" ? undefined : card.kind}
      onClick={onOpen}
      aria-label={`${card.action}: ${card.title}${card.done ? ", done today" : ""}`}
      style={light ? ({ "--hp-light": light } as CSSProperties) : undefined}
    >
      <span className="hp-today-art" aria-hidden="true">
        {art}
      </span>
      {card.done ? (
        <>
          <span className="hp-today-tick" aria-hidden="true">
            <Icon name="check" size={18} />
          </span>
          <span className="sr-only">Done</span>
        </>
      ) : null}
      <FitText className="hp-daily-title">
        {card.title}
      </FitText>
      <FitText className="hp-daily-line">
        {card.line}
      </FitText>
    </button>
  );
}

/**
 * Today's three (stage 10 PR 10.1, Joe 3 Dec 2026): Daily Puzzle, Daily Arcade and Featured (the game of the day),
 * always in that order, each a card keeping the dailies' soft gradient and glow (Featured's in its game's colour),
 * with a cyan tick once done today; the Daily streak on the Today line in words (the Final, 24 Dec 2026), its flame lit
 * once a Daily counts today. A Daily opens the Daily (its results once played); Featured opens its game's
 * page. Rules: lib/home/todayThree.ts.
 */
export function DailyHero({
  status,
  onOpen,
  streak,
  featured,
}: {
  status: DailyStatus;
  counts?: unknown;
  onOpen: (kind: DailyKind) => void;
  streak: number;
  featured: { type: PuzzleType | null; best: number | null; playedToday: boolean };
}) {
  const router = useRouter();
  const [puzzle, arcade, feature] = todayCards(status, {
    name: featured.type ? puzzleName(featured.type) : "Featured",
    best: featured.best,
    playedToday: featured.playedToday,
  });
  const flame = streakFlame(streak, status);
  return (
    <section aria-labelledby="hp-today-title" data-daily-card className="hp-today">
      <SectionHeader
        title={<span id="hp-today-title">Today</span>}
        right={
          flame === "none" ? null : (
            <button
              type="button"
              className="hp-streak jz-more-link press"
              data-hp-streak={streak}
              data-hp-flame={flame}
              onClick={() => openFromHome(router, "/daily")}
              aria-label={streakLabel(streak, flame)}
            >
              {flame === "lit" ? <Icon name="streak" size={18} tone="gold" /> : null}
              <span>{streak}-day streak</span>
              <Icon name="chevron-right" size={18} />
            </button>
          )
        }
      />
      <div className="hp-dailies">
        <TodayCardView card={puzzle!} art={<HomeArt name="dailyPuzzle" width={64} />} onOpen={() => onOpen("puzzle")} />
        <TodayCardView card={arcade!} art={<HomeArt name="dailyArcade" width={64} />} onOpen={() => onOpen("arcade")} />
        <TodayCardView
          card={feature!}
          art={featured.type ? <GameIcon type={featured.type} size={68} /> : null}
          light={featured.type ? featuredLight(featured.type) : undefined}
          onOpen={() => (featured.type ? openGame(router, featured.type) : undefined)}
        />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ play friends */

/** Rooms (the Final, 24 Dec 2026; Play friends before): a room with friends, Create (one tap) and Join (the code). */
export function PlayFriends({ onCreate, onJoin, busy, error }: { onCreate: () => void; onJoin: () => void; busy: boolean; error: string | null }) {
  return (
    <section aria-label="Play friends" className="hp-friends-play jz-panel" data-hp-play-friends>
      <HomeArt name="rooms" width={32} className="hp-friends-play-art" />
      <FitText as="h2" className="hp-friends-play-title">
        Rooms
      </FitText>
      <span className="hp-friends-play-note">Play with friends</span>
      <div className="hp-friends-play-actions">
        <Button variant="secondary" size={48} onClick={onCreate} loading={busy} data-hp-create>
          {busy ? null : <Icon name="add" size={20} />}
          Create room
        </Button>
        <Button variant="secondary" size={48} onClick={onJoin} data-hp-join>
          <Icon name="hash" size={20} />
          Join room
        </Button>
      </div>
      {error ? (
        <p role="alert" className="hp-friends-play-error" data-wrap-ok>
          {error}
        </p>
      ) : null}
    </section>
  );
}

/* ------------------------------------------------------------------ jump back in */

/**
 * Jump back in: this device's last games, each a card with the game's own tile, its name and your best on it, opening
 * its page. `explore` (nothing played yet but the game the banner shows): the same row of games to try, with their
 * category in place of a best.
 */
export function RecentlyPlayed({ types, bests = null, explore = false }: { types: readonly PuzzleType[]; bests?: PracticeProgressView | null; explore?: boolean }) {
  const router = useRouter();
  if (!types.length) return null;
  const title = explore ? "Explore games" : "Jump back in";
  const lineOf = (type: PuzzleType) => {
    const best = explore ? null : bestOf(bests, type);
    return best !== null ? `Best ${best}` : familyOf(type);
  };
  return (
    <section aria-label={title} className="jz-page-section" data-hp-recent={explore ? "explore" : ""}>
      <SectionHeader
        title={title}
        right={
          <MoreLink label="All games" onClick={() => openFromHome(router, "/practice")}>
            Games
          </MoreLink>
        }
      />
      <ul className="hp-recent">
        {types.map((type) => (
          <li key={type}>
            <a
              href={gamePageHref(type)}
              data-recent-game={type}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                e.preventDefault();
                openGame(router, type);
              }}
              aria-label={`${PUZZLE_REGISTRY[type].name}, ${lineOf(type)}`}
              className="hp-recent-game press"
            >
              <GameTile
                type={type}
                size="card"
                name={
                  // Two lines where a name needs them (Joe's tile rule), as on the Games tab's tiles.
                  <span aria-hidden="true" data-wrap-ok="">
                    {PUZZLE_REGISTRY[type].name}
                  </span>
                }
                stars={levelStarsOf(bests, type)}
              />
              <FitText className="hp-recent-line">{lineOf(type)}</FitText>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ the closing row */

/** One quiet row under the games: Friends for an account, Save your progress for a guest. */
export function HomeRow({ icon, title, line, onClick, ...data }: { icon: IconName; title: string; line: string; onClick: () => void } & Record<`data-${string}`, string>) {
  return (
    <button type="button" className="hp-row jz-panel press" onClick={onClick} {...data}>
      <Icon name={icon} size={24} />
      <span className="hp-row-text">
        <FitText className="hp-row-title">{title}</FitText>
        <FitText className="hp-row-sub">{line}</FitText>
      </span>
      <Icon name="chevron-right" size={20} />
    </button>
  );
}

/* ------------------------------------------------------------------ this week */

/** The season pass's weekly challenges (D2), where the pass is on for this account; a tap opens the Pass. */
export function WeeklyCard({ eligible }: { eligible: boolean }) {
  const router = useRouter();
  const pass = usePass(eligible);
  if (!eligible || pass.state !== "open" || !pass.view.weekly?.challenges.length) return null;
  const challenges = pass.view.weekly.challenges;
  return (
    <section aria-label="This week" className="hp-week jz-panel" data-hp-week>
      <button type="button" className="hp-week-head press" onClick={() => openFromHome(router, "/shop", { part: "pass" })}>
        <HomeArt name="week" />
        <span className="hp-week-titles">
          <FitText className="hp-week-title">This week</FitText>
          <FitText className="hp-week-sub">Resets on Monday</FitText>
        </span>
        <Icon name="chevron-right" size={20} className="jz-chevron" />
      </button>
      <ul className="hp-week-list">
        {challenges.map((c) => (
          <li key={c.id} className="hp-week-row" data-week-challenge={c.id} data-done={c.completed ? "" : undefined}>
            <span className="hp-week-goal" data-wrap-ok>
              {c.text}
            </span>
            <span className="hp-week-joules">
              <JoulesBolt size={14} />
              {nf.format(c.joules)}
            </span>
            <Progress value={c.need > 0 ? c.done / c.need : 0} done={c.completed} className="hp-week-bar" />
            <span className="hp-week-count">
              {Math.min(c.done, c.need)}/{c.need}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ friends */

const LOOK_OF = (look: NonNullable<OverviewFriend["look"]>): CardLook => ({ cardArt: look.cardArt, frame: look.frame, nameColour: look.nameColour, avatar: look.avatar });

function FriendFace({ friend, size }: { friend: OverviewFriend; size: number }) {
  if (friend.look) return <MiniCard look={LOOK_OF(friend.look)} size={size} />;
  return <PlayerBadge look={{ colour: friend.colour, icon: null }} name={friend.username} size={size} />;
}

export function FriendsRow({ friends }: { friends: readonly OverviewFriend[] }) {
  const router = useRouter();
  const now = useClock([]);
  if (!friends.length) return null;
  return (
    <section aria-label="Friends" className="jz-page-section" data-hp-friends>
      <SectionHeader
        title="Friends"
        right={
          <button type="button" onClick={() => openFromHome(router, "/friends")} className="jz-link press -my-2.5 -mr-1 h-11 px-1">
            All friends
          </button>
        }
      />
      <ul className="hp-friends" data-scroll-x>
        {friends.slice(0, 8).map((f) => (
          <li key={f.id}>
            <button type="button" onClick={() => openFromHome(router, "/friends", { player: f.id })} className="hp-friend jz-panel press" data-friend={f.id}>
              <FriendFace friend={f} size={56} />
              <FitText className="hp-friend-name">
                {f.username}
              </FitText>
              <FitText className="hp-friend-status">
                {statusText(f.status, now) || "Friend"}
              </FitText>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
