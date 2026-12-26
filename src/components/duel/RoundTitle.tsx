import { useEffect, useMemo, useRef } from "react";
import { serverNow } from "@/lib/duel/clock";
import { puzzleDef } from "@/lib/duel/catalogue";
import {
  ROUND_TITLE_MS,
  ROUND_TITLE_VOICE_MS,
  ROUND_TITLE_VOICE_CUTOFF_MS,
  roundTitleFrame,
} from "@/lib/duel/startPresentation";
import type { PuzzleType } from "@/lib/duel/types";
import { FINAL_PUNCH_MS, roundMomentSpec } from "@/lib/fx/roomMoments";
import { roundMusicFor } from "@/lib/fx/theme";
import { songSoundFor } from "@/lib/arcade/beatSongTuning";
import { playVoice, prepareBeatTrack, prepareRoundMusic, stopMusicExcept, type VoiceId } from "@/lib/sound";
import { useMomentElapsed } from "@/lib/fx/useRoomMoments";
import { Dots } from "./Dots";
import { RoomMomentFx } from "./RoomMomentFx";
import { GameMotif } from "@/design/components/GameMotif";
import { useRichMoments } from "@/components/fx/useMomentEnter";
import { RoundStrip } from "@/components/moments/RoundStrip";
import { isFinalRound } from "@/components/moments/lastRoundSignal";

/** A round's title may outlive itself this long before the screen says why (an ordinary hand-over never shows it). */
export const ROUND_WAIT_AFTER_MS = 600;

/**
 * Over a round's title that has played out while its game is still on the way (the whole-app audit's finding 3, 26 Dec
 * 2026): the title's own last frame is an empty hall, so a slow or lost read left nothing on the screen at all.
 */
export function RoundOnItsWay({ round, connection }: { round: number; /** This phone's own connection is the trouble. */ connection: boolean }) {
  return (
    <div role="status" data-round-waiting={connection ? "connection" : "game"} className="round-waiting">
      <p className="round-waiting-title">{connection ? "Connection trouble" : `Round ${round}`}</p>
      <p className="round-waiting-line">
        {connection ? "Reconnecting" : "Getting your game ready"} <Dots className="bg-foreground/70" />
      </p>
    </div>
  );
}

/** Room-only, shell-free title; presentation and cues use the shared clock. */
export function RoundTitle({
  startedAt,
  round,
  totalRounds,
  type,
  note,
}: {
  startedAt: number;
  round: number;
  totalRounds: number;
  type: PuzzleType;
  /** A line under the category, fading with it: a knockout room's "2 players knocked out this round" (stage 9 PR 4). */
  note?: string | null;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const categoryLine = useRef<HTMLParagraphElement>(null);
  // Registry category is the draw category, independent of engine implementation.
  const category = puzzleDef(type).category;
  const final = isFinalRound(round, totalRounds);
  const moment = useMemo(() => roundMomentSpec(round, totalRounds), [round, totalRounds]);
  const elapsed = useMomentElapsed(startedAt);
  // The effects pass (15 Nov 2026): the round's numeral, large and faint behind the title (decorative; the title says it).
  const rich = useRichMoments();

  useEffect(() => {
    stopMusicExcept("music_round_title", 0);
    prepareRoundMusic(roundMusicFor(type, category));
    if (type === "beat") prepareBeatTrack(songSoundFor(null, serverNow()));
  }, [type, category]);

  useEffect(() => {
    const elapsed = serverNow() - startedAt;
    if (elapsed > ROUND_TITLE_VOICE_CUTOFF_MS) return;
    const voice: VoiceId | null = final
      ? "finalRound"
      : round >= 1 && round <= 11
        ? (`round${round}` as VoiceId)
        : null;
    if (!voice) return;
    let timer: ReturnType<typeof setTimeout>;
    const cue = () => {
      const remaining = startedAt + ROUND_TITLE_VOICE_MS - serverNow();
      if (remaining > 0) timer = setTimeout(cue, remaining);
      else if (serverNow() - startedAt <= ROUND_TITLE_VOICE_CUTOFF_MS) playVoice(voice);
    };
    timer = setTimeout(cue, Math.max(0, ROUND_TITLE_VOICE_MS - elapsed));
    return () => clearTimeout(timer);
  }, [startedAt, round, final]);

  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    root.classList.add("duel-start-lock");
    body.classList.add("duel-start-lock");
    window.scrollTo(0, 0);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const paint = () => {
      const state = roundTitleFrame(serverNow() - startedAt, reduced.matches);
      if (heading.current) {
        heading.current.style.opacity = String(state.titleOpacity);
        heading.current.style.transform = `scale(${state.scale})`;
      }
      if (categoryLine.current) categoryLine.current.style.opacity = String(state.categoryOpacity);
      if (serverNow() - startedAt < ROUND_TITLE_MS) frame = requestAnimationFrame(paint);
    };
    paint();
    return () => {
      cancelAnimationFrame(frame);
      root.classList.remove("duel-start-lock");
      body.classList.remove("duel-start-lock");
    };
  }, [startedAt]);

  return (
    <div className="duel-start-screen" data-category={category} aria-label="Round title">
      <RoomMomentFx spec={moment} startedAt={startedAt} />
      {rich ? (
        <span
          className="round-title-ghost"
          data-final={final ? "" : undefined}
          aria-hidden="true"
          style={{ animationDelay: `${-elapsed}ms` }}
        >
          {final ? "★" : round}
        </span>
      ) : null}
      <div
        className="round-title-lines"
        data-final={final ? "" : undefined}
        style={
          final
            ? { animationDelay: `${-elapsed}ms`, animationDuration: `${FINAL_PUNCH_MS}ms` }
            : undefined
        }
      >
        <h1 ref={heading} className="round-title-heading">
          {final ? "FINAL ROUND" : `ROUND ${round}`}
        </h1>
        <p ref={categoryLine} className="round-title-category">
          {/* Stage 12: the round's game motif before the category, inside the line's height (1em). */}
          <GameMotif type={type} size={20} data-round-title-motif="" style={{ display: "inline-block", width: "1em", height: "1em", verticalAlign: "-0.14em", marginRight: "0.35em" }} />
          {category.toUpperCase()}
          {rich ? <RoundStrip round={round} totalRounds={totalRounds} /> : null}
          {note ? (
            <span className="round-title-note" data-knockout-title-note>
              {note}
            </span>
          ) : null}
        </p>
      </div>
    </div>
  );
}
