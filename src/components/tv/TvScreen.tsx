import { useMemo } from "react";

import { AppWordmark } from "@/components/brand/AppWordmark";
import { PlayerBadge } from "@/components/duel/PlayerBadge";
import { LiveTag, Medal } from "@/design/components";
import { resolvePlayerLooks } from "@/lib/duel/playerLook";
import { APP_URL } from "@/config/appUrl";
import type { TvView } from "@/lib/tv/tv";

import "./tv.css";

/**
 * The room TV (stage 3, 4 Dec 2026; src/lib/tv/tv.ts): what a TV or second screen in the same place shows for a room,
 * drawn from the server's view only (tvViewFn). Three columns, as the plan's concept: how to join (the room code, the
 * address), the moment (the lobby's players, the round's game and who has finished, the round's scores once everyone may
 * read them, "Scores are in" while the final round is held, the podium), and the room's standings. A game screen, so it
 * stays dark in the light theme. Nothing moves on its own but the round's clock. Display only.
 */
export function TvScreen({ view, nowMs }: { view: TvView; nowMs: number }) {
  const looks = useMemo(
    () => resolvePlayerLooks(view.players.map((p) => ({ player_slot: p.slot, colour: p.colour, icon: p.icon }))),
    [view.players],
  );
  const playing = view.status === "in_progress";
  const host = APP_URL.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const context = view.game ? `${view.game.name} · Round ${view.round} of ${view.roundCount}` : playing && view.round >= 1 ? `Round ${view.round} of ${view.roundCount}` : view.status === "finished" ? "Game over" : "Lobby";
  return (
    <div data-tv-screen={view.phase} data-tv-many={view.players.length > 10 || undefined} className="game-screen tv-screen">
      <header className="tv-head">
        <span className="tv-wordmark">
          <AppWordmark still />
        </span>
        <span data-tv-context className="tv-context">
          {context}
        </span>
        {playing && (view.phase === "puzzle" || view.phase === "reveal") ? <LiveTag /> : null}
      </header>
      <aside className="tv-join" aria-label="Join this room">
        <span className="tv-label">Join this room</span>
        <span data-tv-room-code className="tv-code">
          {view.roomCode}
        </span>
        <span className="tv-hint">
          Open <b>{host}</b> and enter the code
        </span>
      </aside>
      <main className="tv-main">
        <Moment view={view} looks={looks} nowMs={nowMs} />
      </main>
      <aside className="tv-standings" aria-label="Room standings">
        <h2 className="tv-side-title">Room standings</h2>
        {view.standings.length ? (
          <>
            <p className="tv-hint">After round {view.standingsThrough}</p>
            <ol className="tv-rows">
              {view.standings.map((s) => (
                <li key={s.slot} data-tv-standing={s.slot} className="tv-row">
                  <span className="tv-place">{s.position}</span>
                  <PlayerBadge look={looks.get(s.slot)} name={s.name} size={32} />
                  <span className="tv-name">{s.name}</span>
                  <span className="tv-score">{s.total}</span>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <p className="tv-hint">The standings start after round 1.</p>
        )}
      </aside>
    </div>
  );
}

type Looks = ReturnType<typeof resolvePlayerLooks>;

function Moment({ view, looks, nowMs }: { view: TvView; looks: Looks; nowMs: number }) {
  if (view.status === "waiting" || view.status === "countdown")
    return (
      <section data-tv-moment="lobby" className="tv-moment">
        <h1 className="tv-title">Waiting for the host to start</h1>
        <PlayerGrid view={view} looks={looks} ticks={false} />
      </section>
    );
  if (view.status === "finished" || view.phase === "winner_reveal") {
    const top = view.standings.slice(0, 3);
    return (
      <section data-tv-moment="podium" className="tv-moment">
        <h1 className="tv-title">{view.status === "finished" ? "Final standings" : "And the winner is"}</h1>
        <ol className="tv-podium">
          {top.map((s) => (
            <li key={s.slot} data-tv-podium={s.position} className="tv-podium-row">
              <Medal place={s.position} size="l" />
              <PlayerBadge look={looks.get(s.slot)} name={s.name} size={48} />
              <span className="tv-name tv-big">{s.name}</span>
              <span className="tv-score tv-big">{s.total}</span>
            </li>
          ))}
        </ol>
      </section>
    );
  }
  if (view.finalHeld)
    return (
      <section data-tv-moment="held" className="tv-moment">
        <h1 className="tv-title">Scores are in</h1>
        <p className="tv-sub">Everyone’s rounds are revealed with the winner.</p>
        <PlayerGrid view={view} looks={looks} ticks />
      </section>
    );
  if (view.roundScores && (view.phase === "result" || view.phase === "standings"))
    return (
      <section data-tv-moment="round" className="tv-moment">
        <h1 className="tv-title">Round {view.round} scores</h1>
        <ol className="tv-rows tv-rows-big">
          {view.roundScores.map((r, i) => (
            <li key={r.slot} data-tv-round-score={r.slot} className="tv-row">
              <span className="tv-place">{i + 1}</span>
              <PlayerBadge look={looks.get(r.slot)} name={r.name} size={40} />
              <span className="tv-name">{r.name}</span>
              <span className="tv-score">{r.score}</span>
            </li>
          ))}
        </ol>
      </section>
    );
  const left = view.timeLimitMs !== null && view.phaseStartedAtMs !== null && view.phase === "puzzle" ? Math.max(0, view.timeLimitMs - (nowMs - view.phaseStartedAtMs)) : null;
  return (
    <section data-tv-moment="round-live" className="tv-moment">
      <h1 className="tv-title">{view.game ? view.game.name : `Round ${view.round}`}</h1>
      {left !== null ? (
        <p data-tv-clock className="tv-clock">
          {Math.floor(Math.ceil(left / 1000) / 60)}:{String(Math.ceil(left / 1000) % 60).padStart(2, "0")}
        </p>
      ) : (
        <p className="tv-sub">{view.phase === "reveal" ? "Time’s up" : "Get ready"}</p>
      )}
      <PlayerGrid view={view} looks={looks} ticks={view.phase === "puzzle" || view.phase === "reveal"} />
    </section>
  );
}

function PlayerGrid({ view, looks, ticks }: { view: TvView; looks: Looks; ticks: boolean }) {
  return (
    <ul className="tv-players">
      {view.players.map((p) => (
        <li key={p.slot} data-tv-player={p.slot} data-finished={ticks && p.finished ? "" : undefined} className="tv-player">
          <PlayerBadge look={looks.get(p.slot)} name={p.name} size={44} />
          <span className="tv-name">{p.name}</span>
          {ticks ? <span className="tv-tick">{p.finished ? "✓ Finished" : p.away ? "Away" : "Playing"}</span> : null}
        </li>
      ))}
    </ul>
  );
}
