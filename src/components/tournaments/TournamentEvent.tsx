import { PlaceDisc } from "@/components/app/TabIcons";
import { eventArt } from "@/design/art/prizes";
import { PodiumBlock } from "@/design/art";
import { FitText } from "@/components/app/FitText";
import { useAppMoment } from "@/components/fx/useMomentEnter";
/**
 * An event page (wave 4, W4b; docs/mockups/wave-4/07 and 08): what it is, when, who's in, the fixed prizes, how it
 * works and entry; once live, the Arena's live board and "Find a duel", or the Score Attack's Play. Everything shown is
 * the server's answer; the phone decides nothing. Tokens and shared components only (DESIGN.md).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";

import { AccountHead } from "@/components/account/AccountParts";
import { PhoneShell } from "@/components/duel/PhoneShell";
import { Button, EmptyState, Icon, LiveTag, Medal, Panel, Row, SectionHeader, SkeletonPage } from "@/design/components";
import { nameplateOpens, useNameplateSheet } from "@/design/identity";
import { cardPlayerFromNameplate, PlayerCardSheet, PlayerDisc, PlayerPlate } from "@/design/identity/card";
import { PlayerBadge } from "@/components/duel/PlayerBadge";
import { plateName, type PlateView } from "@/lib/identity/plates";
import { ukTime } from "@/lib/publicSchedule";
import { playCueSlot } from "@/lib/sound";
import { ARENA_PAIR_DUELS, SCORE_ATTACK_ROUNDS } from "@/config/tournamentConfig";
import { KIND_LABEL, placeLabel, scoreAttackMaximum, smallestPaidField, UNDER_REVIEW_LINE } from "@/lib/tournaments/rules";
import { noteTournamentRoom } from "@/lib/tournaments/tournamentRoom";
import { countdown, enterTournament, entryLabel, tournamentsBackend, useTournamentEvent } from "@/lib/tournaments/tournamentsApi";
import type { ArenaBoard, ArenaPoll, EntryOption, ScoreAttackBoard, TournamentEventView } from "@/lib/tournaments/types";

import { dayLabel, inMinutes } from "./TournamentHub";
import { KIND_ART, TournamentArt } from "./TournamentArt";
import { BigEventLive } from "./BigEventLive";
import { bigHowItWorks, CHAMPIONSHIP_NOT_HELD, CHAMPIONSHIP_NOT_HELD_LINE, CUP_MIN_ENTRANTS, isBigKind } from "@/lib/tournaments/eventRules";

/** The plain "how it works" lines per kind (the full rules page has the rest). */
export function howItWorks(ev: Pick<TournamentEventView, "kind" | "rounds" | "pickLabel">): string[] {
  // The Category Cup and the Joulz Championship (W4c).
  if (isBigKind(ev.kind)) return bigHowItWorks(ev.kind, ev.pickLabel);
  if (ev.kind === "arena")
    return [
      "For 45 minutes, play back-to-back best-of-3 duels against other entrants near your level.",
      "Win 2 points a duel. After two wins in a row, each win counts double until the streak breaks.",
      `Your first ${ARENA_PAIR_DUELS} duels against the same player count.`,
      "Most points takes it. It starts with 4 or more entrants, and prizes need 4 who play.",
      "Doesn’t change your rating.",
    ];
  const rounds = ev.rounds ?? SCORE_ATTACK_ROUNDS;
  return [
    `Everyone plays the same ${rounds} ${ev.pickLabel} games once each. The maximum is ${scoreAttackMaximum(rounds)} points.`,
    "Highest total wins; the faster total time breaks a tie.",
    `Any number of players, but with fewer than ${smallestPaidField("score_attack")} there are no prizes and every entry is given back.`,
    "Doesn’t change your rating.",
  ];
}

function prizeText(coins: number, trophy: string | null): string {
  return `${coins.toLocaleString("en-GB")} coins${trophy ? `, ${trophy} trophy` : ""}`;
}

function whenText(ev: TournamentEventView, now: number): string {
  if (ev.kind === "score_attack") return `${dayLabel(ev.startsAt, now)}, all day (UK time)`;
  if (isBigKind(ev.kind)) return `${dayLabel(ev.startsAt, now)}, ${ukTime(ev.startsAt)} UK, about 90 min`;
  return `${dayLabel(ev.startsAt, now)}, ${ukTime(ev.startsAt)} UK, about 45 min`;
}

function EntryButtons({ ev, busy, onEnter }: { ev: TournamentEventView; busy: boolean; onEnter: (o: EntryOption) => void }) {
  const firstUsable = ev.entryOptions.find((o) => o.affordable);
  return (
    <div className="tn-enter" data-tournament-enter>
      {ev.entryOptions.map((o) => (
        <Button
          key={o.entry}
          variant={o === firstUsable ? "gold" : "secondary"}
          size={o === firstUsable ? 52 : 46}
          block
          disabled={busy || !o.affordable}
          onClick={() => onEnter(o)}
          data-entry={o.entry}
        >
          {o.entry === "free" ? "Enter, free" : `Enter with ${entryLabel(o.entry, o.coins).toLowerCase()}${o.held !== null ? ` (${o.held} held)` : ""}`}
        </Button>
      ))}
      {ev.entryOptions.some((o) => o.entry === "coins") ? (
        <p className="tn-meta">Refunded in full if it doesn’t run. Prizes are fixed by Joulz; entries never go into a prize pot.</p>
      ) : null}
    </div>
  );
}

export function ArenaLive({ ev, now }: { ev: TournamentEventView; now: number }) {
  const navigate = useNavigate();
  const [board, setBoard] = useState<ArenaBoard | null>(null);
  const [state, setState] = useState<"idle" | "searching" | "closed">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const searching = useRef(false);

  const loadBoard = useCallback(async () => {
    const b = await tournamentsBackend();
    if (!b) return;
    try {
      const answer = await b.arenaBoard(ev.id);
      if (answer) setBoard(answer);
    } catch {
      // keep the last board
    }
  }, [ev.id]);

  useEffect(() => {
    void loadBoard();
    const id = window.setInterval(() => void loadBoard(), 5_000);
    return () => window.clearInterval(id);
  }, [loadBoard]);

  const handle = useCallback(
    (poll: ArenaPoll | null) => {
      if (!poll) return;
      if (poll.state === "duel" && poll.duel.roomCode) {
        searching.current = false;
        noteTournamentRoom(poll.duel.roomCode, ev.id);
        void navigate({ to: "/duel/$code", params: { code: poll.duel.roomCode } });
      } else if (poll.state === "closed") {
        searching.current = false;
        setState("closed");
        setMessage(poll.message);
      } else if (poll.state === "idle") {
        searching.current = false;
        setState("idle");
      }
    },
    [navigate, ev.id],
  );

  useEffect(() => {
    if (state !== "searching") return;
    const id = window.setInterval(async () => {
      const b = await tournamentsBackend();
      if (!b || !searching.current) return;
      try {
        handle(await b.arenaPoll(ev.id));
      } catch {
        // try again next second
      }
    }, 1_000);
    return () => window.clearInterval(id);
  }, [state, ev.id, handle]);

  useEffect(
    () => () => {
      if (searching.current) void tournamentsBackend().then((b) => b?.arenaLeave(ev.id));
    },
    [ev.id],
  );

  const find = async () => {
    const b = await tournamentsBackend();
    if (!b) return;
    setMessage(null);
    setState("searching");
    searching.current = true;
    try {
      handle(await b.arenaReady(ev.id));
    } catch {
      searching.current = false;
      setState("idle");
      setMessage("Couldn’t reach us. Give it another go.");
    }
  };
  const stop = async () => {
    searching.current = false;
    setState("idle");
    const b = await tournamentsBackend();
    await b?.arenaLeave(ev.id);
  };

  const me = board?.me ?? null;
  const [openCard, openRow, closeCard] = useNameplateSheet<OpenRow>();
  return (
    <div className="jz-page-stack" data-arena-live>
      <Panel pad>
        <div className="tn-live-head">
          <LiveTag />
          <span className="tn-meta">{`Ends in ${countdown(ev.endsAt - now)}`}</span>
        </div>
        <div className="tn-stats">
          <span className="tn-stat">
            <span className="tn-stat-value">{me ? ordinal(me.place) : "–"}</span>
            <span className="tn-meta">your place</span>
          </span>
          <span className="tn-stat">
            <span className="tn-stat-value">{me?.points ?? 0}</span>
            <span className="tn-meta">points</span>
          </span>
          <span className="tn-stat">
            <span className="tn-stat-value">{me?.streak ?? 0}</span>
            <span className="tn-meta">win streak</span>
          </span>
        </div>
        <p className="tn-rule">Win 2 points a duel. After two wins in a row, each win counts double.</p>
        {board?.uncounted ? (
          <p className="tn-rule" data-arena-uncounted={board.uncounted}>
            {`${board.uncounted} ${board.uncounted === 1 ? "duel" : "duels"} didn’t count: only your first ${ARENA_PAIR_DUELS} against the same player do.`}
          </p>
        ) : null}
        {board?.underReview ? (
          <p className="tn-rule" data-under-review>
            {UNDER_REVIEW_LINE}
          </p>
        ) : null}
        {state === "searching" ? (
          <div className="tn-actions">
            <p className="tn-meta" role="status">
              Finding your next opponent…
            </p>
            <Button variant="secondary" size={46} onClick={() => void stop()}>
              Stop
            </Button>
          </div>
        ) : state === "closed" ? null : (
          <Button variant="gold" size={52} block onClick={() => void find()} data-arena-find>
            {me && me.played > 0 ? "Next duel" : "Find a duel"}
          </Button>
        )}
        {message ? <p className="tn-meta" role="status">{message}</p> : null}
      </Panel>
      <section aria-label="Leaderboard" className="jz-page-section">
        <SectionHeader title="Points" right={board ? <span className="jz-meta-line">{`${board.players} playing`}</span> : undefined} />
        <PlatePodium kind={ev.kind}
          rows={(board?.rows ?? []).map((r) => ({ place: r.place, plate: r.plate, isMe: r.isMe, value: `${r.points}`, valueLabel: `${r.points} points` }))}
          onOpen={openRow}
        />
        {splitPodium(board?.rows ?? []).below.length > 0 ? (
        <Panel as="ol">
          {splitPodium(board?.rows ?? []).below.map((r) => (
            <PlateRow
              key={r.playerId}
              place={r.place}
              plate={r.plate}
              isMe={r.isMe}
              sub={r.streak >= 2 ? `${r.streak} in a row` : `${r.wins} ${r.wins === 1 ? "win" : "wins"}`}
              value={`${r.points}`}
              valueLabel={`${r.points} points`}
              onOpen={openRow}
              data={{ "data-arena-row": r.place }}
            />
          ))}
        </Panel>
        ) : null}
      </section>
      <PlayerCardSheet player={openCard ? cardPlayerFromNameplate(openCard.plate) : null} onClose={closeCard}>
        {openCard?.line}
      </PlayerCardSheet>
    </div>
  );
}

function ordinal(n: number): string {
  return placeLabel(n, n);
}

export function ScoreAttackPlay({ ev, onPlay }: { ev: TournamentEventView; onPlay: () => void }) {
  const [board, setBoard] = useState<ScoreAttackBoard | null>(null);
  useEffect(() => {
    void tournamentsBackend().then(async (b) => {
      if (!b) return;
      try {
        setBoard(await b.scoreAttackBoard(ev.id));
      } catch {
        // nothing to show yet
      }
    });
  }, [ev.id]);
  const rounds = board?.rounds ?? ev.rounds ?? SCORE_ATTACK_ROUNDS;
  const maximum = scoreAttackMaximum(rounds);
  const me = board?.me ?? null;
  const done = me?.finished === true;
  const [openCard, openRow, closeCard] = useNameplateSheet<OpenRow>();
  // The tournament result (15 Nov 2026, the effects pass): the kit's win payoff on your total, once it's in.
  useAppMoment("win", "[data-tournament-result]", done ? ev.id : null);
  return (
    <div className="jz-page-stack" data-score-attack>
      <Panel pad>
        {board?.underReview ? (
          <p className="tn-rule" data-under-review>
            {UNDER_REVIEW_LINE}
          </p>
        ) : done ? (
          <>
            <h3 className="tn-card-title" data-tournament-result>{`Your total: ${me!.total.toLocaleString("en-GB")} / ${maximum}`}</h3>
            <p className="tn-meta">{me!.place ? `${ordinal(me!.place)} of ${board!.count}${ev.status === "finished" ? "" : " so far"}` : "Places show once the board opens."}</p>
          </>
        ) : ev.status === "live" ? (
          <>
            <p className="tn-meta">{me ? `${me.roundsDone} of ${rounds} games played` : `${rounds} games, once each · ${maximum} points possible`}</p>
            <Button variant="gold" size={52} block onClick={onPlay} data-score-attack-play>
              {me ? "Continue" : "Play"}
            </Button>
          </>
        ) : (
          <p className="tn-meta">{ev.status === "scheduled" ? `Opens ${dayLabel(ev.startsAt, Date.now()).toLowerCase()} at midnight.` : "This Score Attack has closed."}</p>
        )}
      </Panel>
      {board?.open && board.rows.length ? (
        <section aria-label="Leaderboard" className="jz-page-section">
          <SectionHeader title="Leaderboard" right={<span className="jz-meta-line">{`${board.count} played · Max ${maximum}`}</span>} />
          <PlatePodium kind={ev.kind}
            rows={board.rows.map((r) => ({ place: r.place, plate: r.plate, isMe: r.isMe, value: r.total.toLocaleString("en-GB"), valueLabel: r.total.toLocaleString("en-GB") }))}
            onOpen={openRow}
          />
          {splitPodium(board.rows).below.length > 0 ? (
          <Panel as="ol">
            {splitPodium(board.rows).below.map((r) => (
              <PlateRow
                key={`${r.place}`}
                place={r.place}
                plate={r.plate}
                isMe={r.isMe}
                value={r.total.toLocaleString("en-GB")}
                valueLabel={r.total.toLocaleString("en-GB")}
                onOpen={openRow}
              />
            ))}
          </Panel>
          ) : null}
        </section>
      ) : null}
      <PlayerCardSheet player={openCard ? cardPlayerFromNameplate(openCard.plate) : null} onClose={closeCard}>
        {openCard?.line}
      </PlayerCardSheet>
    </div>
  );
}

function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

/** The event page. `onBack` returns to the hub; `onPlayScoreAttack` opens the Score Attack's run on its room. */
export function TournamentEventScreen({
  eventId,
  onBack,
  onRules,
  onPlayScoreAttack,
}: {
  eventId: string;
  onBack: () => void;
  onRules: (kind: string) => void;
  onPlayScoreAttack: (roomId: string, title: string) => void;
}) {
  const { event: ev, loaded, refresh } = useTournamentEvent(eventId);
  const now = useNow();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (!loaded)
    return (
      <PhoneShell bare skin="tournaments">
        <SkeletonPage label="Loading the tournament" />
      </PhoneShell>
    );
  if (!ev)
    return (
      <PhoneShell bare skin="tournaments">
        <div className="tn-page">
          <AccountHead title="Tournament" onBack={onBack} />
          <EmptyState layout="page" tone="cool" title="That tournament isn’t here" body="It may have finished, or tournaments aren’t open to you yet." action={{ label: "Back to Tournaments", onClick: onBack }} />
        </div>
      </PhoneShell>
    );

  const entered = ev.mine !== null && !ev.mine.refunded;
  const enter = async (o: EntryOption) => {
    const b = await tournamentsBackend();
    if (!b) return;
    setBusy(true);
    setMessage(null);
    try {
      const out = await enterTournament(b, ev.id, o.entry);
      if (!out.ok) setMessage(out.message);
      // N129 (Lane D, group 3): entered. (A prize paid shows as the trophy moment, which has its own sound.)
      else playCueSlot("moment.tournament.entered");
      refresh();
    } catch {
      setMessage("Couldn’t reach us. Give it another go.");
    } finally {
      setBusy(false);
    }
  };
  const remind = async () => {
    const b = await tournamentsBackend();
    if (!b) return;
    await b.remind(ev.id, !ev.reminded).catch(() => undefined);
    refresh();
  };
  const play = async () => {
    const b = await tournamentsBackend();
    if (!b) return;
    const out = await b.scoreAttackStart(ev.id).catch(() => ({ ok: false as const, message: "Couldn’t reach us. Give it another go." }));
    if (out.ok) onPlayScoreAttack(out.roomId, ev.title);
    else setMessage(out.message);
  };

  return (
    <PhoneShell bare skin="tournaments">
      <div className="tn-page" data-tournament-event={ev.id} data-kind={ev.kind}>
        <AccountHead title="Tournament" onBack={onBack} />
        <div className="tn-event-grid">
        <div className="tn-event-main">
        <header className="jz-panel tn-event-hero jz-cut-lg" data-tournament-hero>
          <TournamentArt name={KIND_ART[ev.kind]} size={64} />
          <div className="tn-hero-text">
            <span className="tn-live-head">
              {ev.status === "live" ? <LiveTag /> : null}
              <span className="tn-kind">{`${KIND_LABEL[ev.kind]} · ${ev.pickLabel}`}</span>
            </span>
            <h1 className="tn-event-title">{ev.title}</h1>
            <p className="tn-meta">{whenText(ev, now)}</p>
            <p className="tn-meta">{`${ev.entrants} entered`}</p>
          </div>
        </header>

        {ev.status === "cancelled" ? (
          <Panel pad data-tournament-cancelled>
            <h3 className="tn-card-title">{ev.cancelReason === CHAMPIONSHIP_NOT_HELD ? "Not held this month" : "Called off this time"}</h3>
            <p className="tn-meta">
              {ev.cancelReason === "too_few" && ev.kind === "category_cup"
                ? `It needs ${CUP_MIN_ENTRANTS} players to start, and not quite enough came. Every entry has been refunded in full.`
                : ev.cancelReason === CHAMPIONSHIP_NOT_HELD
                  ? CHAMPIONSHIP_NOT_HELD_LINE
                  : ev.cancelReason === "too_few"
                ? `It needs 4 players to start, and not quite enough came. Thanks for turning up.${ev.cancelledNext ? ` The next Arena is ${dayLabel(ev.cancelledNext, now).toLowerCase()} at ${ukTime(ev.cancelledNext)}.` : ""}`
                : "Every entry has been refunded in full."}
            </p>
          </Panel>
        ) : isBigKind(ev.kind) && (ev.status === "live" || ev.status === "finished") && (entered || ev.kind === "championship") ? (
          // The Category Cup and the Joulz Championship (W4c): the round, your match, the standings or the bracket.
          <BigEventLive eventId={ev.id} />
        ) : ev.kind === "championship" && !entered ? (
          <Panel pad data-championship-qualify>
            <p className="tn-meta">The month’s top 64 Score Attack players qualify. No entry fee.</p>
          </Panel>
        ) : entered && ev.status === "live" && ev.kind === "arena" ? (
          <ArenaLive ev={ev} now={now} />
        ) : entered && ev.kind === "score_attack" ? (
          <ScoreAttackPlay ev={ev} onPlay={() => void play()} />
        ) : entered ? (
          <Panel pad data-tournament-entered>
            <h3 className="tn-card-title">You’re in</h3>
            <p className="tn-meta">{ev.status === "finished" ? "This one has finished." : `It starts in ${inMinutes(ev.startsAt - now)}. We’ll remind you.`}</p>
          </Panel>
        ) : ev.entryOpen ? (
          <EntryButtons ev={ev} busy={busy} onEnter={(o) => void enter(o)} />
        ) : (
          <Panel pad>
            <p className="tn-meta">{ev.status === "finished" ? "This one has finished." : ev.startsAt > now ? "Entry opens a day before it starts." : "Entry has closed."}</p>
          </Panel>
        )}
        {ev.underReview ? (
          <p className="tn-rule" role="status" data-under-review>
            {UNDER_REVIEW_LINE}
          </p>
        ) : null}
        {message ? (
          <p className="tn-meta" role="status" data-tournament-message>
            {message}
          </p>
        ) : null}
        {!entered && ev.status !== "cancelled" && ev.status !== "finished" ? (
          <Button variant="quiet" size={44} onClick={() => void remind()} aria-pressed={ev.reminded} data-tournament-remind={ev.id}>
            <Icon name="notifications" size={20} tone={ev.reminded ? "gold" : "text-2"} />
            {ev.reminded ? "Reminder on" : "Remind me"}
          </Button>
        ) : null}

        </div>
        <div className="tn-event-side">
        <section aria-label="Prizes" className="jz-page-section">
          <SectionHeader title="Prizes" />
          <Panel>
            {ev.prizes.map((p) => (
              <Row
                key={p.from}
                icon="44"
                leading={<span className="tn-prize-place">{p.from <= 3 ? <Medal family={eventArt[ev.kind].medal} place={p.from} /> : <span aria-hidden="true">{p.from}</span>}</span>}
                title={prizeText(p.coins, p.trophy)}
                sub={p.minEntrants > 1 ? `${placeLabel(p.from, p.to)} · with ${p.minEntrants}+ entrants` : placeLabel(p.from, p.to)}
              />
            ))}
          </Panel>
          <p className="tn-meta">Prizes are fixed by Joulz. Entry fees never go into a prize pot.</p>
        </section>

        <section aria-label="How it works" className="jz-page-section">
          <SectionHeader title="How it works" />
          <Panel>
            <ol className="tn-how tn-how-pad">
              {howItWorks(ev).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ol>
            <Row as="button" onClick={() => onRules(ev.kind)} data-tournament-rules title="Full rules">
              <Icon name="chevron-right" size={20} tone="text-3" />
            </Row>
          </Panel>
        </section>
        </div>
        </div>
      </div>
    </PhoneShell>
  );
}

/** The row whose full card is open, and the line under the card ("3rd · 12 points"). */
interface OpenRow {
  plate: PlateView;
  line: string;
}

/**
 * One board row (Arena or Score Attack): the place, then the player's PlayerPlate (Joe's rule of 11 Nov 2026; stage 6
 * PR 8: the card band, avatar, name colour and tier emblem for an account, in the name area only),
 * then the value on the plain row. A row with a card opens the player's full card; a guest (colour and initial) and a
 * hidden player ("Hidden player" on a plain disc, decided on the server) open nothing.
 */
export function PlateRow({
  place,
  plate,
  isMe,
  sub,
  value,
  valueLabel,
  onOpen,
  data,
}: {
  place: number;
  plate: PlateView;
  isMe: boolean;
  sub?: string;
  value: string;
  valueLabel: string;
  onOpen: (row: OpenRow) => void;
  data?: Record<string, string | number>;
}) {
  const name = plateName(plate);
  const label = isMe && plate.kind !== "hidden" ? `${name} (you)` : name;
  const parts = (
    <>
      <span className="jz-row-text tn-who">
        <PlayerPlate player={cardPlayerFromNameplate(plate)} label={name} you={isMe} />
        {sub ? <span className="jz-row-sub">{sub}</span> : null}
      </span>
      <span className="tn-points">{value}</span>
    </>
  );
  const rowLabel = `${ordinal(place)}, ${label}, ${valueLabel}`;
  return (
    <Row
      as="li"
      {...data}
      data-me={isMe ? "" : undefined}
      data-hidden-player={plate.kind === "hidden" ? "" : undefined}
      data-has-card={plate.kind === "card" ? "" : undefined}
      className={isMe ? "tn-me" : undefined}
    >
      <span className="tn-place">{place <= 3 ? <PlaceDisc place={place} label={ordinal(place)} /> : place}</span>
      {nameplateOpens(plate) ? (
        <button
          type="button"
          className="tn-row-in press"
          onClick={() => onOpen({ plate, line: `${ordinal(place)} · ${valueLabel}` })}
          aria-label={`${rowLabel}. Open card`}
          data-open-card
        >
          {parts}
        </button>
      ) : (
        <span className="tn-row-in" aria-label={rowLabel}>
          {parts}
        </span>
      )}
    </Row>
  );
}

/** A board row's essentials for the podium. */
interface PodiumRow {
  place: number;
  plate: PlateView;
  isMe: boolean;
  value: string;
  valueLabel: string;
}

/** The podium's rows (the first three placed 1st to 3rd) and the rows below it, so nobody is drawn twice. */
export function splitPodium<T extends { place: number }>(rows: readonly T[]): { podium: T[]; below: T[] } {
  const podium = rows.slice(0, 3).filter((r) => r.place <= 3);
  return { podium, below: rows.slice(podium.length) };
}

/** A podium slot's picture: the player's ringed avatar (stage 6 PR 8), a guest's colour and initial, or a hidden player's plain disc. */
function PodiumFace({ player: plate }: { player: PlateView }) {
  if (plate.kind === "card") return <PlayerDisc player={cardPlayerFromNameplate(plate)} size={56} />;
  if (plate.kind === "plain" && plate.colour !== null)
    return <PlayerBadge look={{ colour: plate.colour, icon: plate.icon ?? null }} name={plate.name} size={56} />;
  return (
    <span className="tn-pod-disc" aria-hidden="true" data-hidden-disc={plate.kind === "hidden" ? "" : undefined}>
      {plate.kind === "plain" ? plate.name.slice(0, 1).toUpperCase() : null}
    </span>
  );
}

/**
 * The top three of a tournament board (Joe, 14 Nov 2026): three compact cards side by side at every size, 2nd · 1st ·
 * 3rd with 1st raised, each the player's mini card, name, medal and points (places and scores under the card, never on
 * it). A hidden player keeps "Hidden player" on a plain disc and opens nothing; a guest keeps colour and initial. With
 * fewer than three on the board, only those show. The rows below start after them (`splitPodium`).
 */
export function PlatePodium({ rows, onOpen, kind = "arena" }: { kind?: TournamentEventView["kind"]; rows: readonly PodiumRow[]; onOpen: (row: OpenRow) => void }) {
  const top = splitPodium(rows).podium;
  if (top.length === 0) return null;
  return (
    <ol className="tn-podium" aria-label="Top 3" data-board-podium={top.length}>
      {top.map((r, i) => {
        const name = plateName(r.plate);
        const shown = r.isMe && r.plate.kind !== "hidden" ? `${name} (you)` : name;
        const opens = nameplateOpens(r.plate);
        const inner = (
          <>
            <PodiumFace player={r.plate} />
            {/* The name alone (your own card is ringed in gold; "(you)" stays in its accessible name). */}
            <FitText className="tn-pod-name">
              {name}
            </FitText>
            <span className="tn-pod-foot">
              <Medal family={eventArt[kind].medal} place={r.place} />
              <PodiumBlock
                family={eventArt[kind].podium}
                place={r.place as 1 | 2 | 3}
                panel={<FitText className="tn-pod-value">{r.value}</FitText>}
              />
            </span>
          </>
        );
        return (
          <li
            key={`${r.place}-${i}`}
            className="tn-pod-step"
            data-podium-place={i + 1}
            data-me={r.isMe ? "" : undefined}
            data-hidden-player={r.plate.kind === "hidden" ? "" : undefined}
          >
            {opens ? (
              <button
                type="button"
                className="tn-pod-card press"
                data-names=""
                onClick={() => onOpen({ plate: r.plate, line: `${ordinal(r.place)} · ${r.valueLabel}` })}
                aria-label={`${ordinal(r.place)}, ${shown}, ${r.valueLabel}. Open card`}
                data-open-card
              >
                {inner}
              </button>
            ) : (
              <span className="tn-pod-card" aria-label={`${ordinal(r.place)}, ${shown}, ${r.valueLabel}`} role="group">
                {inner}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
