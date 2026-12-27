import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { Icon, LiveTag } from "@/design/components";
import { FitText } from "@/components/app/FitText";
import { RoomMiniCard } from "@/components/duel/RoomPlayer";
import { arenaFrame, canvasRatio, cancelArenaFrame } from "@/lib/battery";
import type { PlayerLook } from "@/lib/duel/playerLook";
import type { PuzzleData } from "@/lib/duel/types";
import { NO_LOOK, type GameLook } from "@/lib/arcade/skins/look";
import { makePlaybackDrawer } from "@/lib/replay/playback.renderer";
import { readLiveSeats, subscribeLiveSeats } from "@/lib/live/liveSeats";
import { useFollowWatch } from "@/lib/live/follow/useFollow";
import { followTarget } from "@/lib/live/follow/watch";
import type { LiveStandingPlayer } from "@/lib/live/liveStandings";

const NONE = () => null;
/** How long "Sam finished" shows before the view goes back to the live standings. */
export const FOLLOW_FINISHED_MS = 1800;

/**
 * Follow (stage 3 PR 8, 4 Dec 2026; docs/live/README.md): a finished player watches another player's game as that player
 * sees it (their world, HUD, score and skin), about 1.5 s behind, rebuilt on this phone from the round's deal and the
 * streamed inputs (FollowSim; display only). A bar on top says who is followed, a row at the bottom switches to anyone else
 * still playing, Back returns to the live standings. A switch cross-fades the screens (`live-follow-in`, 320 ms; reduced
 * motion: the global rule's jump to the end). In a rated or tournament game's hidden final 20 % the last frame holds,
 * dimmed. When the followed player finishes, "Sam finished" shows briefly and the view goes back to the standings.
 * A game screen, so it stays dark.
 */
export function FollowView({
  roomId,
  round,
  roundCount,
  dark,
  puzzle,
  players,
  mySlot,
  seat,
  looks,
  gameLookOf,
  context,
  onSwitch,
  onBack,
}: {
  roomId: string;
  round: number;
  roundCount: number;
  /** Whether nobody may look on in this round (lastRound.ts); left out: the last round. */
  dark?: boolean;
  puzzle: PuzzleData;
  players: readonly LiveStandingPlayer[];
  mySlot: number;
  /** The followed player's seat. */
  seat: number;
  looks: ReadonlyMap<number, PlayerLook>;
  /** The followed player's equipped game look (their skin), or none. */
  gameLookOf?: ((seat: number) => GameLook | undefined) | undefined;
  /** "Breaker · Round 2 of 6". */
  context: string;
  onSwitch: (seat: number) => void;
  onBack: () => void;
}) {
  const seats = useSyncExternalStore(subscribeLiveSeats, readLiveSeats, NONE);
  const hidden = seats?.hidden === true;
  const followed = players.find((p) => p.player_slot === seat);
  const name = followed?.display_name?.trim() || "Player";
  const finished = !followed || followed.status === "left" || followed.submitted_round === round;
  const others = players.filter(
    (p) => p.player_slot !== mySlot && p.status !== "left" && p.submitted_round !== round,
  );
  const { watch, heard } = useFollowWatch(roomId, round, roundCount, finished ? null : seat, puzzle, dark);
  const look = gameLookOf?.(seat) ?? NO_LOOK;
  // The seat's stored character, as every phone in the room draws it.
  const character = followed?.character_id ?? null;
  const drawer = useMemo(() => makePlaybackDrawer(puzzle, character ? { ...look, character } : look), [puzzle, look, character]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const holdRef = useRef(hidden);
  holdRef.current = hidden;

  // The frame loop: step the follower towards its target, then draw. Held (no stepping) in the hidden finish.
  useEffect(() => {
    const el = canvas.current;
    if (!el || !drawer) return;
    let jumped = true;
    let frame = 0;
    const loop: FrameRequestCallback = () => {
      frame = arenaFrame(loop);
      const w = watch.current;
      const ctx = el.getContext("2d");
      if (!ctx) return;
      const box = el.getBoundingClientRect();
      const ratio = canvasRatio();
      const cw = Math.max(1, Math.round(box.width * ratio));
      const ch = Math.max(1, Math.round(box.height * ratio));
      if (el.width !== cw || el.height !== ch) {
        el.width = cw;
        el.height = ch;
      }
      if (w.sim && !holdRef.current) {
        const stepped = w.sim.advanceTo(followTarget(w.sim.buffer.tick, w.receivedAt, Date.now()));
        if (stepped > 30) jumped = true;
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      if (!w.sim || !w.heard) return;
      const scale = Math.min(cw / drawer.worldW, ch / drawer.worldH);
      ctx.setTransform(scale, 0, 0, scale, (cw - drawer.worldW * scale) / 2, 0);
      drawer.draw(ctx, w.sim.state, jumped);
      jumped = false;
    };
    frame = arenaFrame(loop);
    return () => cancelArenaFrame(loop, frame);
  }, [drawer, watch, seat]);

  // Back to the standings shortly after the followed player finishes.
  // (`onBack` through a ref: the room re-renders on its clock, which must not restart the wait.)
  const back = useRef(onBack);
  back.current = onBack;
  useEffect(() => {
    if (!finished) return;
    const t = setTimeout(() => back.current(), FOLLOW_FINISHED_MS);
    return () => clearTimeout(t);
  }, [finished]);

  return (
    <div data-follow-view data-follow-seat={seat} className="live-follow">
      <header className="live-follow-bar">
        <button type="button" data-follow-back className="live-follow-back" onClick={onBack} aria-label="Back to the standings">
          <Icon name="back" size={22} />
        </button>
        <RoomMiniCard slot={seat} name={name} look={looks.get(seat)} size={32} />
        <span className="flex min-w-0 flex-1 flex-col">
          <FitText data-follow-name="" className="live-follow-name">
            Watching {name}
          </FitText>
          <FitText className="live-follow-sub">{context}</FitText>
        </span>
        <LiveTag />
      </header>
      <div key={seat} data-follow-stage className="live-follow-stage live-follow-in">
        <canvas ref={canvas} className="live-follow-canvas" aria-label={`${name}’s screen`} />
        {finished ? (
          <p data-follow-finished className="live-follow-msg">
            {name} finished
          </p>
        ) : hidden ? (
          <div data-follow-hidden className="live-follow-hold">
            <p className="live-follow-msg">The last 20 % is hidden</p>
            <FitText as="p" className="live-follow-sub">The reveal shows how it ends.</FitText>
          </div>
        ) : !heard ? (
          <p data-follow-waiting className="live-follow-msg live-follow-wait">
            Waiting for {name}’s screen
          </p>
        ) : null}
      </div>
      {others.length > 1 ? (
        <nav data-follow-switch className="live-follow-switch" aria-label="Watch another player">
          {others.map((p) => (
            <button
              key={p.player_slot}
              type="button"
              data-follow-chip={p.player_slot}
              aria-pressed={p.player_slot === seat}
              className="live-follow-chip"
              onClick={() => p.player_slot !== seat && onSwitch(p.player_slot)}
            >
              <RoomMiniCard slot={p.player_slot} name={p.display_name ?? "Player"} look={looks.get(p.player_slot)} size={24} />
              {/* Never cut (Joe, 5 Dec 2026): the name shrinks to 10 px, then takes two lines; its own span, so the disc's initial isn't read as part of it. */}
              <FitText min={10} className="live-follow-chip-name" data-follow-chip-name="">
                {p.display_name?.trim() || "Player"}
              </FitText>
            </button>
          ))}
        </nav>
      ) : null}
    </div>
  );
}
