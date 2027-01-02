/**
 * A moment as a picture (30 Dec 2026; docs/rated/story.md): the game's own poster where a page shows many or the moment is
 * a small part of it; the moment itself is redrawn only on its own page and a shared link's (MomentClip.tsx).
 */
import { useState, type CSSProperties, type ReactNode } from "react";

import { tileSceneUrl } from "@/components/app/GameIcon";
import { PlateDisc } from "@/components/career/CareerParts";
import { posterUrl } from "@/components/games/PosterArt";
import type { NameplatePlayer } from "@/design/identity/nameplate";
import type { PuzzleType } from "@/lib/duel/types";
import { gameName, type Moment } from "@/lib/rated/story";

import { StoryName, colourOf } from "./StoryParts";

export function MomentPicture({ type }: { type: string }) {
  const [failed, setFailed] = useState(false);
  const src = (failed ? null : posterUrl(type)) ?? tileSceneUrl(type as PuzzleType);
  return src ? <img className="sy-pic" src={src} alt="" decoding="async" loading="lazy" draggable={false} onError={failed ? undefined : () => setFailed(true)} /> : null;
}
export const PlayMark = ({ size }: { size: number }) => (
  <span className="sy-play" aria-hidden="true" style={{ "--s": `${size}px` } as CSSProperties}>
    <svg viewBox="0 0 12 14">
      <path d="M1 1v12l10-6Z" fill="currentColor" />
    </svg>
  </span>
);
/** A moment inside another page: its picture, its play mark and its score. */
export const MomentShot = ({ moment, height }: { moment: Moment; height: number }) => (
  <div className="sy-shot" style={{ height }}>
    <MomentPicture type={moment.type} />
    {moment.clip ? <PlayMark size={76} /> : null}
    <b>{Math.round(moment.score)}</b>
  </div>
);
/** Someone who isn't named. */
export const Unnamed = ({ size }: { size: number }) => (
  <span className="sy-unnamed" aria-hidden="true" style={{ width: size, height: size }}>
    <svg viewBox="0 0 24 24" fill="currentColor">
      <circle cx="12" cy="8.5" r="4.5" />
      <path d="M3 23c0-5.5 4-8.5 9-8.5s9 3 9 8.5Z" />
    </svg>
  </span>
);
/** The match as it stood when the game began: you, the games won, and them only when you chose to name them. */
export function Bug({ me, them, standing, game, games }: { me: NameplatePlayer; them: NameplatePlayer | null; standing: readonly [number, number]; game: number; games: number }) {
  return (
    <div className="sy-bug" data-story-bug={them ? "named" : "hidden"}>
      <PlateDisc player={me} size={30} />
      <StoryName player={me} />
      <b>
        {standing[0]}–{standing[1]}
      </b>
      <span className="sy-bug-them">{them ? <StoryName player={them} /> : "Opponent"}</span>
      {them ? <PlateDisc player={them} size={30} /> : <Unnamed size={30} />}
      <small>{`Game ${game} of ${games}`}</small>
    </div>
  );
}
export const Cap = ({ type, title, line, as: As = "h1" }: { type: string; title: string; line: ReactNode; as?: "h1" | "h2" }) => (
  <div className="sy-cap">
    <GameWord type={type} />
    <As data-wrap-ok="">{title}</As>
    <p>{line}</p>
  </div>
);
export const GameWord = ({ type }: { type: string }) => (
  <small className="sy-game-word" style={{ background: colourOf(type) }}>
    {gameName(type)}
  </small>
);
