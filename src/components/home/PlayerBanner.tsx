/**
 * Home's player banner (P1, 21 Nov 2026; plan sections 2.1 and 3.3, mockups docs/polish-plan-final/direction/pages/
 * home-mixed-phone, home-mixed-unplaced-phone, home-mixed-open-phone and home-mixed-desktop): Home's one hero and its
 * one gold button, every state one height. Since stage 10 PR 10.2 (3 Dec 2026, Joe; src/lib/home/heroPriority.ts) it
 * adapts: the first that applies of
 *
 * - **Your room is playing** (the device's last room, playing, this device still in it): the round, the code and the
 *   players, gold Rejoin;
 * - **A friend's challenge** (open, not yet played, the soonest to close): who sent it and when it closes, gold Play
 *   the challenge;
 * - **A live event you've entered** (only where tournaments are open): LIVE, its name as the title and the time left,
 *   gold Back to the event;
 * - **Placed** (rated play open to the player, placement done): the tier, the Joulz Rating large, the bar to the next
 *   division, "+22 this week" and gold Find a match, which starts the search. No streak or coins (the top line has
 *   them). The other two ratings (Puzzles, Arcade) are two small chips under the banner, each opening Compete.
 * - **Placement** (rated play open, not yet placed): "Play 5 placement matches to get your rating", five pips, Find a
 *   match.
 * - **Pick up where you left off**: the last game played on this device, its best, gold Play straight to its round;
 * - **New here**: a first game (Warm up's first that isn't today's Featured game), gold Play.
 *
 * The game of the day is today's three's Featured card (stage 10 PR 10.1), so the hero never shows it; "off" (Play now
 * on the game of the day) is drawn only from an older record until the hero settles.
 *
 * The rail's gold Play (AppRail) starts what the banner last showed (useHeroPlay). The banner draws its last state
 * from the play-cards record (src/lib/playCards.ts `hero`) from the first frame and updates in place once every source
 * above the state it would show has answered (`pickHero`'s `final`), so nothing moves; the chips' slot is reserved
 * before the first paint from the same record ("chips").
 *
 * Nothing here decides a rating or a tier: the numbers and words are W3b's status and W3a's TierView as
 * tierDisplay.ts draws them. "+N this week" is the server's: the Joulz Rating change over the rated matches finished
 * since Monday 00:00 UK (useWeekChange), shown only when there is one.
 */
import { FitText } from "@/components/app/FitText";
import { GameMotif } from "@/design/components/GameMotif";
import { useRouter } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";

import { GameIcon } from "@/components/app/GameIcon";
import { PlayerBadge } from "@/components/duel/PlayerBadge";
import { KIND_ART, TournamentArt } from "@/components/tournaments/TournamentArt";
import { Emblem } from "@/design/art/Art";
import { Button, LiveTag, Skeleton } from "@/design/components";
import { MiniCard, type CardLook } from "@/design/identity";
import { useAccount } from "@/lib/account/accountApi";
import { isPlayable, puzzleName } from "@/lib/duel/catalogue";
import { gameOfTheDayAt } from "@/lib/duel/gameOfTheDay";
import { recentPracticeTypes } from "@/lib/duel/practiceRecent";
import type { PuzzleType } from "@/lib/duel/types";
import { useFriendsOverview } from "@/lib/home/homeData";
import { backOf, challengeOf, closesIn, eventOf, firstGameFor, leftIn, pickHero, roomOf, type HeroEvent } from "@/lib/home/heroPriority";
import { useLastOpenRoom } from "@/lib/home/lastRoom";
import { bestOf } from "@/lib/practice/progress";
import { usePracticeProgress } from "@/lib/practice/useProgress";
import { readPlayCards, writePlayCards, type CachedHero } from "@/lib/playCards";
import type { TournamentKind } from "@/lib/tournaments/rules";
import { tournamentsBackend } from "@/lib/tournaments/tournamentsApi";
import type { RatedPick, RatedStatus } from "@/lib/rated/backend";
import { useRatedStatus } from "@/lib/rated/ratedApi";
import { pickProp, recordRatedEvent } from "@/lib/rated/ratedEvents";
import { defaultPick } from "@/lib/rated/rules";
import { PLACEMENT_MATCHES, divisionBar, emblemDivision, emblemTier, ratingText } from "@/lib/rated/tierDisplay";
import type { TierId } from "@/lib/data/ratings";
import { unlockAudio } from "@/lib/sound";

import { HomeArt } from "./HomeArt";

type Router = ReturnType<typeof useRouter>;

const PICK_KEY = "duelz-rated-pick:v1";
const FORMAT_KEY = "duelz-play-format:v1";

function readKey(key: string): string | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** The banner's state as drawn, from rated play's status. */
export function heroOf(status: RatedStatus | null): CachedHero {
  if (!status) return { state: "off" };
  const s = status.standing;
  if (s.state === "placement") return { state: "placement", played: s.results.length };
  const bar = divisionBar(s.rank);
  return {
    state: "placed",
    rating: s.rank.rating,
    tier: s.rank.tier,
    division: s.rank.division,
    rank: s.rank.rank,
    label: s.rank.label,
    fraction: bar.fraction,
    next: bar.next,
    puzzles: s.puzzles.rating,
    arcade: s.arcade.rating,
  };
}

/** How long a source that hasn't answered (rated play's null status above all) is waited for before it counts as none. */
const OFF_AFTER_MS = 6000;

const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * A live tournament this account has entered (heroPriority's `eventOf`), from the tournaments hub: undefined until it
 * answers, null for a guest, with tournaments not open to the player, or nothing entered.
 */
function useHeroEvent(account: boolean): HeroEvent | null | undefined {
  const [event, setEvent] = useState<HeroEvent | null | undefined>(undefined);
  useEffect(() => {
    if (!account) return setEvent(null);
    let live = true;
    void (async () => {
      const b = await tournamentsBackend();
      if (!b) return live && setEvent(null);
      try {
        const hub = await b.hub();
        if (live) setEvent(hub && hub.open ? eventOf(hub.live, Date.now()) : null);
      } catch {
        if (live) setEvent(null);
      }
    })();
    return () => {
      live = false;
    };
  }, [account]);
  return event;
}

/**
 * The banner's state: the last drawn (the play-cards record) until every source above the state it would show has
 * answered (or OFF_AFTER_MS has passed), then the live one, remembered for the next visit. `status` is rated play's
 * live status (null: not open to this player, or not known yet). `hero` is null only on the server's page and the
 * first client render (the banner draws its skeleton, the same height), so a device never shows a state it isn't in;
 * the record is read before the first paint after that.
 */
export function useHero(): { hero: CachedHero | null; status: RatedStatus | null } {
  const status = useRatedStatus();
  const account = useAccount();
  const accountId = account.kind === "account" ? account.userId : null;
  const overview = useFriendsOverview(accountId);
  const progress = usePracticeProgress();
  const room = useLastOpenRoom();
  const event = useHeroEvent(account.kind === "account");
  const [cached, setCached] = useState<CachedHero | null>(null);
  const [device, setDevice] = useState<{ recent: PuzzleType[]; first: PuzzleType | null } | null>(null);
  const [mounted, setMounted] = useState(false);
  const [settledOff, setSettledOff] = useState(false);
  useBeforePaint(() => {
    setCached(readPlayCards().hero ?? null);
    const now = Date.now();
    setDevice({ recent: recentPracticeTypes().filter((t): t is PuzzleType => isPlayable(t)), first: firstGameFor(gameOfTheDayAt(now)) });
    setMounted(true);
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettledOff(true), OFF_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, []);
  // Rated play's part (heroOf): "off" once it is known not to be open (or after the wait).
  const live = status ? heroOf(status) : settledOff ? ({ state: "off" } as CachedHero) : null;
  const known = <T,>(value: T | null | undefined): T | null | undefined => (value === undefined && settledOff ? null : value);
  const bests = useMemo(() => {
    if (!progress) return undefined;
    const out: Record<string, number> = {};
    for (const type of Object.keys(progress.games)) {
      const best = bestOf(progress, type);
      if (best !== null && isPlayable(type)) out[type] = best;
    }
    return out;
  }, [progress]);
  const now = Date.now();
  const pick = device
    ? pickHero({
        room: known(room.settled ? roomOf(room.open ? room.shown : null) : undefined),
        challenge: known(account.kind === "unknown" ? undefined : !accountId ? null : overview ? challengeOf(overview.challenges, now) : undefined),
        event: known(event),
        rated: live === null ? undefined : live.state === "off" ? null : (live as Extract<CachedHero, { state: "placed" | "placement" }>),
        back: known(backOf(device.recent, bests)),
        first: device.first,
      })
    : null;
  const final = pick?.final ? pick.hero : null;
  useEffect(() => {
    if (final) writePlayCards({ hero: final });
    // The record is written whenever the settled state's shape changes.
  }, [JSON.stringify(final)]); // eslint-disable-line react-hooks/exhaustive-deps
  return { hero: mounted ? (final ?? cached ?? pick?.hero ?? { state: "off" }) : null, status };
}

/**
 * "+22 this week" (or −): the Joulz Rating change over this week's rated matches, from the server's match history
 * (ratedWeekChangeFn: Monday 00:00 UK on), so every device shows the same; null for none or no answer. Checks set
 * `window.__DUELZ_RATED_WEEK__` (a number) in place of the call; never read in a production build.
 */
function useWeekChange(placed: boolean): number | null {
  const [change, setChange] = useState<number | null>(null);
  useEffect(() => {
    if (!placed) return setChange(null);
    let live = true;
    if (!import.meta.env.PROD) {
      const stand = (window as unknown as Record<string, unknown>)["__DUELZ_RATED_WEEK__"];
      if (typeof stand === "number") {
        setChange(stand === 0 ? null : stand);
        return;
      }
    }
    void (async () => {
      try {
        const { ratedWeekChangeFn } = await import("@/lib/home/weekChange.functions");
        const answer = await ratedWeekChangeFn();
        if (live) setChange(answer && answer.change !== 0 ? answer.change : null);
      } catch {
        if (live) setChange(null);
      }
    })();
    return () => {
      live = false;
    };
  }, [placed]);
  return change;
}

/** A rated match with this device's last choice of format and pick (the Play page's; best of 3 else). */
function findMatch(router: Router, status: RatedStatus): void {
  unlockAudio();
  const formats = status.options.formats as readonly string[];
  const stored = readKey(FORMAT_KEY);
  const format = stored && formats.includes(stored) ? stored : formats.includes("bo3") ? "bo3" : formats[0];
  const pick: RatedPick | null = defaultPick(status.options, readKey(PICK_KEY) as RatedPick | null);
  if (!format || !pick) return;
  recordRatedEvent({ event: "play_card_tapped", pick: pickProp(pick), placement: status.standing.state === "placement" });
  void router.navigate({ to: "/rated" as never, search: { pick, format } as never, state: { fromPlayTab: true } as never });
}

/**
 * The game of the day's round: straight in, pushed so Back returns here. `quick` asks Games to open the round in its
 * 3-2-1 (the game page's Play; the Games session, P2, reads it: until then the round's intro shows with Ready).
 */
function playGame(router: Router, type: PuzzleType): void {
  unlockAudio();
  void router.navigate({ to: "/practice" as never, search: { game: type, quick: "1" } as never, state: { fromPlayTab: true } as never });
}

/** Today's game of the day, read once on the phone (the server's page: none, so the first render matches). */
function useGameOfTheDay(): PuzzleType | null {
  const [type, setType] = useState<PuzzleType | null>(null);
  useEffect(() => setType(gameOfTheDayAt(Date.now())), []);
  return type;
}

/** What the hero's gold button does, for each state (the banner and the rail's gold Play share it). */
function heroAction(router: Router, hero: CachedHero, status: RatedStatus | null, game: PuzzleType | null): void {
  unlockAudio();
  switch (hero.state) {
    case "room":
      return void router.navigate({ to: "/duel/$code", params: { code: hero.code } as never, state: { fromPlayTab: true } as never });
    case "challenge":
      return void router.navigate({ to: "/challenge" as never, search: { code: hero.code } as never, state: { fromPlayTab: true } as never });
    case "event":
      return void router.navigate({ to: "/tournament" as never, search: { id: hero.id } as never, state: { fromPlayTab: true } as never });
    case "placed":
    case "placement":
      return status ? findMatch(router, status) : undefined;
    case "back":
    case "new":
      return playGame(router, hero.type);
    default:
      return game ? playGame(router, game) : undefined;
  }
}

/**
 * What Home's hero starts, for the rail's gold Play: what the banner last showed (the play-cards record, read at the
 * tap); with no record yet, Find a match where rated play is open, else a new player's first game.
 */
export function useHeroPlay(): () => void {
  const router = useRouter();
  const status = useRatedStatus();
  return () => {
    const now = Date.now();
    const recorded = readPlayCards().hero;
    if (recorded && recorded.state !== "off") return heroAction(router, recorded, status, null);
    if (status) return findMatch(router, status);
    const first = firstGameFor(gameOfTheDayAt(now));
    if (first) playGame(router, first);
  };
}

const LOOK_OF = (look: unknown): CardLook | null => {
  const l = look as Partial<CardLook> | null | undefined;
  return l && typeof l === "object" && l.cardArt && l.frame && l.avatar ? ({ cardArt: l.cardArt, frame: l.frame, nameColour: l.nameColour, avatar: l.avatar } as CardLook) : null;
};

/** The banner's gold button, with its one slow sheen (plan section 1.3; none under Reduce motion). */
function HeroButton({ label, onClick, data }: { label: string; onClick: () => void; data: Record<string, string> }) {
  return (
    <Button variant="gold" size={60} block onClick={onClick} className="hp-banner-play" {...data}>
      <span className="hp-sheen" aria-hidden="true" />
      {label}
    </Button>
  );
}

export function PlayerBanner({ hero, status }: { hero: CachedHero | null; status: RatedStatus | null }) {
  const router = useRouter();
  const game = useGameOfTheDay();
  const week = useWeekChange(hero?.state === "placed");
  const start = () => (hero ? heroAction(router, hero, status, game) : undefined);
  const progress = usePracticeProgress();
  const now = Date.now();

  if (!hero)
    return (
      <section aria-label="Loading" aria-busy="true" className="hp-banner jz-cut-lg" data-hp-banner="pending">
        <div className="hp-banner-top">
          <div className="hp-banner-text">
            <Skeleton width={120} height={20} />
            <Skeleton width="70%" height={44} />
          </div>
        </div>
        <Skeleton height={60} className="hp-banner-skel" />
      </section>
    );

  if (hero.state === "placed") {
    const tier = emblemTier(hero.tier as TierId);
    return (
      <section aria-label="Your rating" className="hp-banner jz-cut-lg" data-hp-banner="placed">
        <div className="hp-banner-top">
          <div className="hp-banner-text">
            <FitText as="p" className="hp-banner-eyebrow">
              {hero.label}
            </FitText>
            <p className="hp-banner-rating" data-hp-rating>
              <span className="sr-only">Joulz Rating </span>
              {ratingText(hero.rating)}
            </p>
          </div>
          <Emblem
            tier={tier}
            division={tier === "lightning" ? undefined : emblemDivision({ division: hero.division })}
            rank={hero.rank ?? undefined}
            size={76}
            marker={false}
            label={hero.label}
            className="hp-banner-emblem"
            top500={hero.tier === "top500"}
          />
        </div>
        <div className="hp-banner-bar" role="progressbar" aria-label={hero.next} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(hero.fraction * 100)}>
          <span style={{ transform: `scaleX(${hero.fraction})` }} />
        </div>
        <div className="hp-banner-line">
          <FitText>{hero.next}</FitText>
          {week !== null ? (
            <span className={week > 0 ? "hp-banner-up" : "hp-banner-down"} data-hp-week-change={week}>
              {week > 0 ? "▲" : "▼"} {Math.abs(week)} this week
            </span>
          ) : null}
        </div>
        <HeroButton label="Find a match" onClick={start} data={{ "data-hp-hero": "match" }} />
      </section>
    );
  }

  if (hero.state === "placement") {
    const played = Math.min(hero.played, PLACEMENT_MATCHES);
    return (
      <section aria-label="Ranked play" className="hp-banner jz-cut-lg" data-hp-banner="placement">
        <div className="hp-banner-top">
          <div className="hp-banner-text">
            <p className="hp-banner-eyebrow">Ranked play</p>
            <h2 className="hp-banner-title" data-wrap-ok>
              Play {PLACEMENT_MATCHES} placement matches to get your rating
            </h2>
          </div>
          <HomeArt name="rated" width={64} className="hp-banner-art" />
        </div>
        <div className="hp-banner-pips" role="img" aria-label={`${played} of ${PLACEMENT_MATCHES} played`}>
          {Array.from({ length: PLACEMENT_MATCHES }, (_, i) => (
            <span key={i} data-on={i < played ? "" : undefined} />
          ))}
          <span className="hp-banner-pips-text">
            {played} of {PLACEMENT_MATCHES} played
          </span>
        </div>
        <HeroButton label="Find a match" onClick={start} data={{ "data-hp-hero": "placement" }} />
      </section>
    );
  }

  if (hero.state === "room")
    return (
      <section aria-label="Your room is playing" className="hp-banner jz-cut-lg" data-hp-banner="room" data-hp-room={hero.code}>
        <div className="hp-banner-top">
          <div className="hp-banner-text">
            <p className="hp-banner-eyebrow hp-banner-live">
              <LiveTag />
              <FitText>
                Round {hero.round} of {hero.rounds}
              </FitText>
            </p>
            <FitText as="h2" className="hp-banner-title hp-banner-title-s" data-wrap-ok="">
              Your room is playing
            </FitText>
            <FitText as="p" className="hp-banner-sub">
              <span className="hp-code">{hero.code}</span>, {hero.players} {hero.players === 1 ? "player" : "players"}
            </FitText>
          </div>
          <HomeArt name="rooms" width={64} className="hp-banner-art" />
        </div>
        <HeroButton label="Rejoin" onClick={start} data={{ "data-hp-hero": "room" }} />
      </section>
    );

  if (hero.state === "challenge") {
    const look = LOOK_OF(hero.from.look);
    return (
      <section aria-label="A challenge for you" className="hp-banner jz-cut-lg" data-hp-banner="challenge" data-hp-challenge={hero.code}>
        <div className="hp-banner-top">
          <div className="hp-banner-text">
            <p className="hp-banner-eyebrow">Your turn</p>
            <FitText as="h2" className="hp-banner-title hp-banner-title-s" data-wrap-ok="">
              {hero.from.username} challenged you
            </FitText>
            <FitText as="p" className="hp-banner-sub">
              {closesIn(hero.expiresAt, now)}
            </FitText>
          </div>
          <span className="hp-banner-face">
            {look ? <MiniCard look={look} size={64} /> : <PlayerBadge look={{ colour: hero.from.colour, icon: null }} name={hero.from.username} size={64} />}
          </span>
        </div>
        <HeroButton label="Play the challenge" onClick={start} data={{ "data-hp-hero": "challenge" }} />
      </section>
    );
  }

  if (hero.state === "event")
    return (
      <section aria-label="Your live event" className="hp-banner jz-cut-lg" data-hp-banner="event" data-hp-event={hero.id}>
        <div className="hp-banner-top">
          <div className="hp-banner-text">
            {/* LIVE stays in the eyebrow and the event's name is the title, two lines at most (Joe, 4 Dec 2026: the
                eyebrow cut "Lunchtime Arena"). */}
            <p className="hp-banner-eyebrow hp-banner-live">
              <LiveTag />
              <FitText>You’re in</FitText>
            </p>
            <FitText as="h2" className="hp-banner-title hp-banner-title-s" data-wrap-ok="">
              {hero.title}
            </FitText>
            <FitText as="p" className="hp-banner-sub">
              {leftIn(hero.endsAt, now)}
            </FitText>
          </div>
          {KIND_ART[hero.kind as TournamentKind] ? <TournamentArt name={KIND_ART[hero.kind as TournamentKind]} size={64} className="hp-banner-art" /> : null}
        </div>
        <HeroButton label="Back to the event" onClick={start} data={{ "data-hp-hero": "event" }} />
      </section>
    );

  if (hero.state === "back" || hero.state === "new") {
    const back = hero.state === "back";
    const best = bestOf(progress, hero.type);
    return (
      <section aria-label={back ? "Pick up where you left off" : "Your first game"} className="hp-banner jz-cut-lg" data-hp-banner={hero.state} data-hp-game={hero.type}>
        <div className="hp-banner-top">
          <div className="hp-banner-text">
            <p className="hp-banner-eyebrow">{back ? "Last played" : "New here"}</p>
            <FitText as="h2" className="hp-banner-title hp-banner-game" data-wrap-ok="">
              {puzzleName(hero.type)}
            </FitText>
            <FitText as="p" className="hp-banner-sub" data-hp-best={best ?? undefined}>
              {best !== null ? `Your best ${best}` : back ? "No best yet" : "A quick first game"}
            </FitText>
          </div>
          <span className="hp-banner-tile">
            <GameIcon type={hero.type} size={96} />
          </span>
        </div>
        <HeroButton label="Play" onClick={start} data={{ "data-hp-hero": "play" }} />
      </section>
    );
  }

  return (
    <section aria-label="Play now" className="hp-banner jz-cut-lg" data-hp-banner="off" data-hp-game={game ?? undefined}>
      <div className="hp-banner-top">
        <div className="hp-banner-text">
          <p className="hp-banner-eyebrow">Game of the day</p>
          <h2 className="hp-banner-title">Play now</h2>
          <FitText as="p" className="hp-banner-sub">
            {/* Stage 12: the featured game's motif before its name, inside the line. */}
            {game ? <GameMotif type={game} size={16} data-hp-motif="" style={{ display: "inline-block", verticalAlign: "-0.15em", marginRight: 6 }} /> : null}
            {game ? puzzleName(game) : " "}
          </FitText>
        </div>
        <span className="hp-banner-tile">{game ? <GameIcon type={game} size={96} /> : null}</span>
      </div>
      <HeroButton label="Play" onClick={start} data={{ "data-hp-hero": "play" }} />
    </section>
  );
}

/** Puzzles and Arcade, placed players only: two small chips under the banner, each opening Compete. */
export function RatingChips({ hero }: { hero: CachedHero | null }) {
  const router = useRouter();
  const chips = useMemo(
    () =>
      hero?.state === "placed"
        ? [
            { key: "puzzles", art: "puzzles" as const, label: "Puzzles", value: hero.puzzles },
            { key: "arcade", art: "arcade" as const, label: "Arcade", value: hero.arcade },
          ]
        : [],
    [hero],
  );
  if (!chips.length) return null;
  return (
    <div className="hp-chips" data-hp-chips>
      {chips.map((c) => (
        <button
          key={c.key}
          type="button"
          className="hp-chip jz-panel press"
          data-rating-chip={c.key}
          onClick={() => {
            unlockAudio();
            void router.navigate({ to: "/tournaments", state: { fromPlayTab: true } as never });
          }}
          aria-label={`${c.label} rating ${c.value === null ? "not played" : ratingText(c.value)}: open Compete`}
        >
          <HomeArt name={c.art} width={24} />
          <FitText className="hp-chip-label">{c.label}</FitText>
          <span className="hp-chip-value">{c.value === null ? "–" : ratingText(c.value)}</span>
        </button>
      ))}
    </div>
  );
}
