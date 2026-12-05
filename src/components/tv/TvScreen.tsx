import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";

import { AppWordmark } from "@/components/brand/AppWordmark";
import { CardSlot, GoldRule } from "@/components/moments/show";
import { LiveTag, Medal, StageBackdrop } from "@/design/components";
import { PlayerBand, PlayerChip, type CardPlayer } from "@/design/identity/card";
import { cardPlayerFromNameplate } from "@/design/identity/card/fromNameplate";
import { APP_URL } from "@/config/appUrl";
import { puzzleInfo } from "@/lib/duel/catalogue";
import { resolvePlayerLooks, type PlayerLook } from "@/lib/duel/playerLook";
import type { PuzzleType } from "@/lib/duel/types";
import { useReducedMotion } from "@/lib/motion";
import type { TvCards, TvView } from "@/lib/tv/tv";
import {
  TV_COL_GAP,
  TV_PODIUM_BLOCK_H,
  TV_PODIUM_CARD_H,
  TV_PODIUM_GAP,
  TV_PODIUM_SIDE_H,
  TV_PODIUM_LAND_MS,
  TV_PODIUM_NATIVE_H,
  TV_PODIUM_NATIVE_W,
  TV_PODIUM_SCALE,
  TV_ROW_GAP,
  TV_ROW_H,
  TV_STAGE_H,
  TV_STAGE_W,
  tvBoardLayout,
  tvStageScale,
  type TvBoardKind,
} from "@/lib/tv/tvLayout";

import "./tv.css";

/**
 * The room TV (stage 3; the look pass, 5 Dec 2026; src/lib/tv/tv.ts, tvLayout.ts): what a TV or second screen in the
 * same place shows for a room, from the server's view only (tvViewFn) and the players' cards (tvCardsFn).
 *
 * One fixed 1920 × 1080 stage, scaled whole to the window over the stage backdrop (a spotlight in rounds warming as
 * players finish; the leaders' colours at the results; full warmth at the winner reveal). A header strip: the game and
 * round, the moment's title, the round's clock and the room code to join. Under it one board: the lobby, who has
 * finished, a round's scores, the standings (every player as stage 6's card band; guests and hidden-outside players on
 * colour and initial), or the podium in stage 8's show kit (blank cards on their blocks, a gold rule, then the names
 * landing 3rd, 2nd, 1st). A game screen, so it stays dark in the light theme. Display only.
 */
export function TvScreen({ view, nowMs, cards = {} }: { view: TvView; nowMs: number; cards?: TvCards }) {
  const looks = useMemo(
    () => resolvePlayerLooks(view.players.map((p) => ({ player_slot: p.slot, colour: p.colour, icon: p.icon }))),
    [view.players],
  );
  const scale = useStageScale();
  const playing = view.status === "in_progress";
  const host = APP_URL.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const moment = momentOf(view);
  const context = view.game ? `${view.game.name} · Round ${view.round} of ${view.roundCount}` : playing && view.round >= 1 ? `Round ${view.round} of ${view.roundCount}` : view.status === "finished" ? "Game over" : "Lobby";
  const left = moment === "round-live" && view.timeLimitMs !== null && view.phaseStartedAtMs !== null && view.phase === "puzzle" ? Math.max(0, view.timeLimitMs - (nowMs - view.phaseStartedAtMs)) : null;
  const player = (slot: number, name: string): CardPlayer => {
    const seat = cards[String(slot)];
    const look = looks.get(slot);
    return seat
      ? cardPlayerFromNameplate({ kind: "card", name, card: seat.card, playerNumber: seat.playerNumber, tier: seat.tier })
      : { kind: "guest", name, guestColour: look?.colour ?? 0, guestIcon: look?.icon ?? null };
  };
  return (
    <div data-tv-screen={view.phase} data-tv-many={view.players.length > 10 || undefined} className="game-screen tv-screen">
      <Backdrop view={view} moment={moment} looks={looks} />
      <div className="tv-stage" style={{ width: TV_STAGE_W, height: TV_STAGE_H, transform: `translate(-50%, -50%) scale(${scale})` }}>
        <header className="tv-head">
          <div className="tv-head-main">
            <div className="tv-head-line">
              <span className="tv-wordmark">
                <AppWordmark still />
              </span>
              <span data-tv-context className="tv-context">
                {context}
              </span>
              {playing && (view.phase === "puzzle" || view.phase === "reveal") ? <LiveTag /> : null}
            </div>
            <h1 className="tv-title">{titleOf(view, moment)}</h1>
          </div>
          {left !== null ? (
            <p data-tv-clock className="tv-clock" aria-label="Time left">
              {Math.floor(Math.ceil(left / 1000) / 60)}:{String(Math.ceil(left / 1000) % 60).padStart(2, "0")}
            </p>
          ) : null}
          <div className="tv-join" aria-label="Join this room">
            <span className="tv-join-label">
              Join at <b>{host}</b>
            </span>
            <span data-tv-room-code className="tv-code">
              {view.roomCode}
            </span>
          </div>
        </header>
        <main className="tv-body">
          <Moment view={view} moment={moment} player={player} />
        </main>
      </div>
    </div>
  );
}

type Moment = "lobby" | "podium" | "held" | "round" | "standings" | "round-live";

function momentOf(view: TvView): Moment {
  if (view.status === "waiting" || view.status === "countdown") return "lobby";
  if (view.status === "finished" || view.phase === "winner_reveal") return "podium";
  if (view.finalHeld) return "held";
  if (view.roundScores && view.phase === "result") return "round";
  if (view.phase === "standings" && view.standings.length) return "standings";
  return "round-live";
}

function titleOf(view: TvView, moment: Moment): string {
  if (moment === "lobby") return "Waiting for the host to start";
  if (moment === "podium") return view.status === "finished" ? "Final standings" : "And the winner is";
  if (moment === "held") return "Scores are in";
  if (moment === "round") return `Round ${view.round} scores`;
  if (moment === "standings") return `Standings after round ${view.standingsThrough}`;
  const done = view.players.filter((p) => p.finished).length;
  if (view.phase === "puzzle") return `${done} of ${view.players.length} finished`;
  if (view.phase === "reveal") return "Time’s up";
  return "Get ready";
}

/** The stage backdrop: a spotlight warming as players finish, the leaders' colours at results, full at the podium. */
function Backdrop({ view, moment, looks }: { view: TvView; moment: Moment; looks: Map<number, PlayerLook> }) {
  const colour = (slot: number | undefined) => (slot === undefined ? undefined : `var(--jz-player-${looks.get(slot)?.colour ?? 0})`);
  if (moment === "round" || moment === "standings") {
    const order = moment === "round" ? (view.roundScores ?? []).map((r) => r.slot) : view.standings.map((s) => s.slot);
    const a = colour(order[0]);
    const b = colour(order[1]);
    const category = view.game ? `var(--category-${puzzleInfo(view.game.type as PuzzleType).category})` : undefined;
    return <StageBackdrop mode="versus" wide {...(a ? { a } : {})} {...(b ? { b } : {})} {...(category ? { category } : {})} />;
  }
  const done = view.players.length ? view.players.filter((p) => p.finished).length / view.players.length : 0;
  const warmth = moment === "podium" ? 1 : moment === "held" ? 0.8 : moment === "lobby" ? 0.2 : view.phase === "puzzle" ? 0.25 + 0.5 * done : 0.3;
  return <StageBackdrop mode="spotlight" warmth={warmth} />;
}

function Moment({ view, moment, player }: { view: TvView; moment: Moment; player: (slot: number, name: string) => CardPlayer }) {
  if (moment === "lobby")
    return (
      <section data-tv-moment="lobby" className="tv-moment">
        <Board kind="lobby" count={view.players.length}>
          {view.players.map((p) => (
            <li key={p.slot} data-tv-player={p.slot} className="tv-row">
              <Plate player={player(p.slot, p.name)} />
            </li>
          ))}
        </Board>
      </section>
    );
  if (moment === "podium") return <Podium view={view} player={player} />;
  if (moment === "round")
    return (
      <section data-tv-moment="round" className="tv-moment">
        <Board kind="scores" count={view.roundScores?.length ?? 0}>
          {(view.roundScores ?? []).map((r, i) => (
            <li key={r.slot} data-tv-round-score={r.slot} className="tv-row" data-first={i === 0 ? "" : undefined}>
              <span className="tv-place">{i + 1}</span>
              <Plate player={player(r.slot, r.name)} />
              <span className="tv-score">{r.score}</span>
            </li>
          ))}
        </Board>
      </section>
    );
  if (moment === "standings")
    return (
      <section data-tv-moment="standings" className="tv-moment">
        <Board kind="standings" count={view.standings.length}>
          {view.standings.map((s) => (
            <li key={s.slot} data-tv-standing={s.slot} className="tv-row">
              <span className="tv-place">{s.position <= 3 ? <Medal place={s.position} size="s" /> : s.position}</span>
              <Plate player={player(s.slot, s.name)} />
              <span className="tv-score">{s.total}</span>
            </li>
          ))}
        </Board>
      </section>
    );
  const ticks = moment === "held" || view.phase === "puzzle" || view.phase === "reveal";
  return (
    <section data-tv-moment={moment} className="tv-moment">
      <Board kind="live" count={view.players.length}>
        {view.players.map((p) => (
          <li key={p.slot} data-tv-player={p.slot} data-finished={ticks && p.finished ? "" : undefined} data-waiting={ticks && !p.finished ? "" : undefined} className="tv-row">
            <Plate player={player(p.slot, p.name)} />
            <span className="tv-tick">{!ticks ? "Ready" : p.finished ? "✓ Finished" : p.away ? "Away" : "Playing"}</span>
          </li>
        ))}
      </Board>
    </section>
  );
}

/** One player in a row: their card band; a guest or a player hidden outside the room on colour and initial. */
function Plate({ player }: { player: CardPlayer }) {
  if (player.kind === "card") return <PlayerBand player={player} height={TV_ROW_H} />;
  return (
    <span className="tv-plain">
      <PlayerChip player={player} size={40} />
    </span>
  );
}

/** A board: rows laid out at the band's own size and scaled up as far as the stage allows (tvBoardLayout). */
function Board({ kind, count, children }: { kind: TvBoardKind; count: number; children: ReactNode }) {
  const layout = tvBoardLayout(count, kind);
  const outerW = layout.cols * layout.colW + (layout.cols - 1) * TV_COL_GAP;
  const style = {
    width: outerW / layout.scale,
    transform: `scale(${layout.scale})`,
    gridTemplateColumns: `repeat(${layout.cols}, minmax(0, 1fr))`,
    gridTemplateRows: `repeat(${layout.rows}, ${TV_ROW_H}px)`,
    columnGap: TV_COL_GAP / layout.scale,
    rowGap: TV_ROW_GAP,
  } as CSSProperties;
  return (
    <div className="tv-board-box" data-tv-board={kind} data-tv-scale={layout.scale.toFixed(2)} style={{ width: outerW, height: layout.height }}>
      <ol className="tv-board" data-kind={kind} style={style}>
        {children}
      </ol>
    </div>
  );
}

/**
 * The winner reveal in stage 8's show kit: three blank cards on their blocks under a gold rule, then the names land
 * last, 3rd, 2nd, 1st (TV_PODIUM_LAND_MS), each with its medal and total. A finished room's TV (or reduced motion)
 * shows them landed.
 */
function Podium({ view, player }: { view: TvView; player: (slot: number, name: string) => CardPlayer }) {
  const reduced = useReducedMotion();
  const still = view.status === "finished" || reduced;
  const [landed, setLanded] = useState<number>(() => (still ? 3 : 0));
  useEffect(() => {
    if (still) {
      setLanded(3);
      return;
    }
    const timers = ([3, 2, 1] as const).map((place, i) => setTimeout(() => setLanded(i + 1), TV_PODIUM_LAND_MS[place]));
    return () => timers.forEach(clearTimeout);
  }, [still]);
  const top = view.standings.slice(0, 3);
  // Blocks drawn 2nd, 1st, 3rd from the left; places land 3rd first (landed counts how many have).
  const order = [top[1], top[0], top[2]].filter(Boolean);
  return (
    <section data-tv-moment="podium" className="tv-moment">
      <div className="tv-podium-box" style={{ width: TV_PODIUM_NATIVE_W * TV_PODIUM_SCALE, height: TV_PODIUM_NATIVE_H * TV_PODIUM_SCALE }}>
        <ol className="tv-podium" style={{ width: TV_PODIUM_NATIVE_W, height: TV_PODIUM_NATIVE_H, gap: TV_PODIUM_GAP, transform: `scale(${TV_PODIUM_SCALE})` }}>
          {order.map((s) => {
            const shown = landed >= 4 - Math.min(s!.position, 3);
            return (
              <li key={s!.slot} data-tv-podium={s!.position} data-landed={shown ? "" : undefined} className="tv-podium-place">
                <CardSlot
                  player={player(s!.slot, s!.name)}
                  height={s!.position === 1 ? TV_PODIUM_CARD_H : TV_PODIUM_SIDE_H}
                  arrive={still ? "none" : "drop"}
                  blank={!shown}
                  nameDrop={shown && !still}
                  play={!still}
                  label={`${["First", "Second", "Third"][Math.min(s!.position, 3) - 1]} place, name to come`}
                />
                <div className="tv-podium-block" data-place={s!.position} style={{ height: TV_PODIUM_BLOCK_H[Math.min(s!.position, 3) as 1 | 2 | 3] }}>
                  <Medal place={s!.position} size="l" />
                  <span className="tv-podium-total">{s!.total}</span>
                </div>
              </li>
            );
          })}
        </ol>
        <GoldRule className="tv-podium-rule" play={!still} delayMs={300} style={{ left: "4%", width: "92%" }} />
      </div>
    </section>
  );
}

/** The stage's scale for this window (1 before the first measure, as on the server). */
function useStageScale(): number {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const measure = () => setScale(tvStageScale(window.innerWidth, window.innerHeight));
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  return scale;
}
