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
import { playVoice, prepareBeatTrack, prepareRoundMusic, stopMusicExcept, type VoiceId } from "@/lib/sound";
import { useMomentElapsed } from "@/lib/fx/useRoomMoments";
import { RoomMomentFx } from "./RoomMomentFx";
import { useRichMoments } from "@/components/fx/useMomentEnter";
import { RoundStrip } from "@/components/moments/RoundStrip";
import { isFinalRound } from "@/components/moments/lastRoundSignal";
import { StakesLine } from "@/components/live/StakesLine";
import type { Stakes } from "@/lib/live/stakes";

/** Room-only, shell-free title; presentation and cues use the shared clock. */
export function RoundTitle({
  startedAt,
  round,
  totalRounds,
  type,
  stakes = null,
}: {
  startedAt: number;
  round: number;
  totalRounds: number;
  type: PuzzleType;
  /** The final round's stakes line (stage 3 PR 3; the room route passes it for an ordinary room's last round only). */
  stakes?: Stakes | null;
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
    if (type === "beat") prepareBeatTrack();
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
          {category.toUpperCase()}
          {rich ? <RoundStrip round={round} totalRounds={totalRounds} /> : null}
        </p>
        {final && stakes ? <StakesLine stakes={stakes} place="title" /> : null}
      </div>
    </div>
  );
}
