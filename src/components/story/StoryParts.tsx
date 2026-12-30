/**
 * The pieces every page of Ranked story shares (30 Dec 2026; docs/rated/story.md): the dark page on the tier's light, the
 * large tier emblem with its division's lights, your score first and gold, the last five, and a game's five stars.
 */
import { useEffect, useLayoutEffect, type CSSProperties, type ReactNode } from "react";

import { FitText } from "@/components/app/FitText";
import { CareerHead, PlateDisc, WinMark } from "@/components/career/CareerParts";
import { Icon } from "@/design/components";
import { FitName } from "@/design/identity/card/FitName";
import { nameplateName, type NameplatePlayer } from "@/design/identity/nameplate";
import { holdDarkPage } from "@/lib/appearance";
import type { TierId } from "@/lib/data/ratings";
import { arcadeGroupOf } from "@/lib/duel/arcadeGroups";
import { puzzleDef } from "@/lib/duel/catalogue";
import type { PuzzleType } from "@/lib/duel/types";
import { STEPS, type GameMastery, type Step, type StoryResult, type Tally } from "@/lib/rated/story";

const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** The tier's light on a page that isn't one of the story's own (the career page's three tabs). */
/** A name whole: it shrinks to 10 px before it takes two lines. */
export const StoryName = ({ player }: { player: NameplatePlayer }) => <FitName className="cr-name" text={nameplateName(player)} min={10} twoLineMin={10} data-names="" />;

export function TierGround({ tier }: { tier: TierId | null }) {
  return tier ? <div aria-hidden="true" className="sy-ground sy-tint" data-tier={tier} /> : null;
}

export interface StoryPageProps {
  /** Unplaced is lit as Spark, the first tier. */
  tier: TierId | null;
  /** Where the light sits: behind the page's own subject. */
  at?: string;
  at2?: string;
  /** The second light's tier, where the page is about two players. */
  second?: TierId | null;
  name: string;
  title?: string;
  right?: string | null;
  aside?: ReactNode;
  className?: string;
  onBack?: () => void;
  foot?: ReactNode;
  children: ReactNode;
}
/** One full page of the story: always dark, whatever the theme. */
export function StoryPage({ tier, at, at2, second, name, title, right, aside, className = "", onBack, foot, children }: StoryPageProps) {
  useBeforePaint(holdDarkPage, []);
  const lights = {
    ...(at ? { "--at": at } : {}),
    ...(at2 ? { "--at2": at2 } : {}),
    ...(second ? { "--t2": `var(--jz-light-${second}-1)` } : {}),
  } as CSSProperties;
  return (
    <div className={`cr-page sy-page sy-tint ${className}`} data-tier={tier ?? "spark"} data-story={name} style={lights}>
      <div aria-hidden="true" className="sy-ground" />
      {title && onBack ? <CareerHead title={title} right={right} aside={aside} onBack={onBack} /> : null}
      {children}
      {foot}
    </div>
  );
}
export const StoryFoot = ({ two, children }: { two?: boolean; children: ReactNode }) => (
  <div className="sy-foot" data-two={two ? "" : undefined}>
    {children}
  </div>
);

/** The signed tier emblem, trimmed of its file's wide clear edge. */
export function Emb({ tier, size }: { tier: TierId; size: number }) {
  return (
    <span aria-hidden="true" className="sy-emb" style={{ width: size, height: size }}>
      <img src={`/identity/emblems/${tier}${tier === "top500" ? "-large" : ""}.webp`} alt="" draggable={false} decoding="async" />
    </span>
  );
}
/** A division as three lights: I is all three, III is one; none for a tier without divisions. */
export function DivisionLights({ label, size = 16 }: { label: string; size?: number }) {
  const n = / (I+)$/.exec(label)?.[1]?.length ?? 0;
  return n ? (
    <span aria-hidden="true" className="sy-lights" style={{ "--s": `${size}px` } as CSSProperties}>
      {[1, 2, 3].map((i) => (
        <i key={i} data-on={i <= 4 - n ? "" : undefined} />
      ))}
    </span>
  ) : null;
}
/** The big emblem in its dial: a finish's. */
export function EmblemDial({ tier, size }: { tier: TierId; size: number }) {
  return (
    <span aria-hidden="true" className="sy-dial" style={{ width: size, height: size }}>
      <svg viewBox="0 0 200 200">
        <circle cx="100" cy="100" r="98" />
        <circle cx="100" cy="100" r="95" />
      </svg>
      <Emb tier={tier} size={size * 0.79} />
    </span>
  );
}

/** Two numbers, yours always first and gold. */
export function Score({ wins, losses, size, as = "b" }: Tally & { size?: number; as?: "b" | "span" }) {
  const As = as;
  return (
    <As className="sy-score" style={size ? { fontSize: size, lineHeight: 1.06 } : undefined}>
      <span className="sr-only">{`You ${wins}, them ${losses}`}</span>
      <em aria-hidden="true">{wins}</em>
      <span aria-hidden="true">–{losses}</span>
    </As>
  );
}
/** You on the left, them on the right, the record between. */
export function Faces({ me, them, size, wins, losses, under, onThem }: { me: NameplatePlayer; them: NameplatePlayer; size: number; under?: string; onThem?: (() => void) | undefined } & Tally) {
  const face = (p: NameplatePlayer) => (
    <>
      <PlateDisc player={p} size={size} />
      <StoryName player={p} />
    </>
  );
  return (
    <div className="cr-sides sy-faces">
      <span className="cr-side">{face(me)}</span>
      <span className="sy-mid">
        <Score wins={wins} losses={losses} />
        {under ? <small>{under}</small> : null}
      </span>
      {onThem ? (
        <button type="button" className="cr-side press" onClick={onThem} data-story-rival>
          {face(them)}
        </button>
      ) : (
        <span className="cr-side">{face(them)}</span>
      )}
    </div>
  );
}
const SPOKEN: Record<StoryResult, string> = { win: "won", loss: "lost", draw: "drew" };
/** The last five meetings, the oldest on the left. */
export function LastFive({ latest }: { latest: readonly StoryResult[] }) {
  const five = latest.slice(0, 5).reverse();
  return (
    <span className="sy-five" role="img" aria-label={`Last ${five.length}: ${five.map((r) => SPOKEN[r]).join(", ")}`}>
      {five.map((r, i) => (
        <i key={i}>
          <WinMark result={r === "win" ? "won" : r === "loss" ? "lost" : "level"} />
        </i>
      ))}
    </span>
  );
}
export function LastRow({ latest, className = "" }: { latest: readonly StoryResult[]; className?: string }) {
  return (
    <div className={`sy-last ${className}`}>
      <span>{latest.length < 5 ? `Last ${latest.length === 3 ? "three" : "four"}` : "Last five"}</span>
      <LastFive latest={latest} />
    </div>
  );
}
/** The record season by season, the newest first; left out with one season alone, which is the whole record. */
export function SeasonRecords({ seasons, className = "jz-lit" }: { seasons: readonly (Tally & { name: string })[]; className?: string }) {
  return seasons.length ? (
    <div className={`sy-three ${className}`} data-story-seasons={seasons.length}>
      {seasons.map((s) => (
        <div key={s.name}>
          <FitText as="small">{s.name}</FitText>
          <Score wins={s.wins} losses={s.losses} />
        </div>
      ))}
    </div>
  ) : null;
}

/** A game's five stars, the same everywhere: Easy, Normal, Hard, Proven, Master. */
export function Stars({ earned, fresh }: { earned: readonly Step[]; fresh?: boolean }) {
  const last = earned[earned.length - 1];
  return (
    <span className="sy-stars" role="img" aria-label={`${earned.length} of 5 stars`} data-story-stars={earned.length}>
      {STEPS.map((s) => (
        <span key={s.id} data-new={fresh && s.id === last ? "" : undefined}>
          <i className="sy-star" data-on={earned.includes(s.id) ? "" : undefined} />
        </span>
      ))}
    </span>
  );
}
/** The same five on a game's own page, the next one's ring filling with a Master's wins. */
export function Ladder({ game, next, part }: { game: Pick<GameMastery, "earned" | "open">; next: Step | null; part: number }) {
  return (
    <div className="sy-ladder" role="img" aria-label={STEPS.map((s) => `${s.label}, ${game.earned.includes(s.id) ? "earned" : "not yet"}`).join("; ")}>
      <div className="sy-ladder-h">
        <b>Practice</b>
        <b>Ranked</b>
      </div>
      <div className="sy-ladder-s">
        {STEPS.map((s, i) => {
          const on = game.earned.includes(s.id);
          const joined = on && i > 0 && game.earned.includes(STEPS[i - 1]!.id);
          return (
            <span
              key={s.id}
              data-on={on ? "" : undefined}
              data-next={s.id === next ? "" : undefined}
              data-joined={joined ? "" : undefined}
              data-shut={on || game.open.includes(s.id) ? undefined : ""}
              style={{ "--p": on ? 1 : s.id === next ? part : 0 } as CSSProperties}
            >
              <em>
                <i className="sy-star" data-on={on ? "" : undefined} />
              </em>
              {s.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** Home's one strip under the hero. `end` is a button of its own; without one the whole strip opens. */
export function Strip({ name, art, title, line, end, onOpen, spoken }: { name: string; art: ReactNode; title: ReactNode; line: ReactNode; end?: ReactNode; onOpen?: () => void; spoken?: string }) {
  const body = (
    <>
      <span className="sy-strip-art">{art}</span>
      <span className="sy-strip-text">
        <span className="sy-strip-title">{title}</span>
        <span className="sy-strip-line">{line}</span>
      </span>
      {end ?? (
        <span className="sy-chev" aria-hidden="true">
          <Icon name="chevron-right" size={20} />
        </span>
      )}
    </>
  );
  return end || !onOpen ? (
    <div className="sy-strip jz-lit" data-story-strip={name}>
      {body}
    </div>
  ) : (
    <button type="button" className="sy-strip sy-pressable jz-lit press" data-story-strip={name} onClick={onOpen} aria-label={spoken}>
      {body}
    </button>
  );
}
/** A player's own colour. */
export function plateColour(p: NameplatePlayer, fallback = "var(--jz-text-3)"): string {
  const c = p.kind === "card" ? p.card.colour : p.kind === "plain" ? p.colour : null;
  return c === null ? fallback : `var(--jz-player-${c})`;
}
/** A game's own colour: its arcade group's, or its category's. */
export function colourOf(type: string): string {
  const group = arcadeGroupOf(type);
  return group ? `var(--group-${group})` : `var(--category-${puzzleDef(type as PuzzleType).category})`;
}
