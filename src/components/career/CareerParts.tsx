/** The pieces the career page and the match report share (25 Dec 2026; docs/rated/career.md). */
import { useEffect, useState, type ReactNode } from "react";

import { FitText } from "@/components/app/FitText";
import { tileSceneUrl } from "@/components/app/GameIcon";
import { Button, Icon } from "@/design/components";
import type { NameplatePlayer } from "@/design/identity";
import { nameplateName } from "@/design/identity/nameplate";
import { cardPlayerFromNameplate, PlayerDisc } from "@/design/identity/card";
import { FitName } from "@/design/identity/card/FitName";

export type CareerTone = "gold" | "cyan" | "win" | "purple" | "none";

export function CareerHead({ title, right, aside, onBack }: { title: string; right?: string | null | undefined; aside?: ReactNode; onBack: () => void }) {
  return (
    <header className="cr-head">
      <Button variant="icon" onClick={onBack} aria-label="Back" data-career-back>
        <Icon name="back" size={22} />
      </Button>
      <FitText as="h1" className="cr-title">{title}</FitText>
      {right ? <FitText className="cr-head-right">{right}</FitText> : null}
      {aside}
    </header>
  );
}

/** One of the figures across the top: the number over its word, lit in its own colour. */
export function CareerFigure({ name, tone, value, label, spoken }: { name: string; tone: CareerTone; value: string; label: string; spoken?: string }) {
  return (
    <div className="cr-fig" data-career-figure={name} data-tone={tone} role="img" aria-label={spoken ?? `${label} ${value}`}>
      <FitText as="span" className="cr-fig-value">{value}</FitText>
      <FitText as="span" className="cr-fig-label">{label}</FitText>
    </div>
  );
}

export function WinMark({ result, size = 20 }: { result: "won" | "lost" | "level"; size?: number }) {
  return (
    <span className="cr-mark" data-result={result} role="img" aria-label={result === "won" ? "Won" : result === "lost" ? "Lost" : "Drawn"} style={{ width: size, height: size }}>
      {result === "level" ? <b aria-hidden="true">–</b> : <Icon name={result === "won" ? "check" : "close"} size={18} />}
    </span>
  );
}

/** A rating's move: a triangle and the points ("0" with none). */
export function Move({ value }: { value: number }) {
  const dir = value > 0 ? "up" : value < 0 ? "down" : "level";
  return (
    <span className="cr-move" data-change={dir} role="img" aria-label={dir === "level" ? "No change" : `${dir === "up" ? "Up" : "Down"} ${Math.abs(value)}`}>
      {dir === "level" ? null : (
        <svg viewBox="0 0 10 9" width="10" height="9" aria-hidden="true">
          <path d={dir === "up" ? "M5 0 10 9H0Z" : "M5 9 0 0H10Z"} fill="currentColor" />
        </svg>
      )}
      <span aria-hidden="true">{Math.abs(value)}</span>
    </span>
  );
}

/** A game's tile scene, the art alone. */
export function GameArt({ type, size }: { type: string; size?: number }) {
  const url = tileSceneUrl(type);
  return (
    <span className="cr-art" aria-hidden="true" style={size ? { width: size, height: size } : undefined}>
      {url ? <img src={url} alt="" draggable={false} decoding="async" /> : null}
    </span>
  );
}

export function PlateDisc({ player, size }: { player: NameplatePlayer; size: number }) {
  return (
    <span aria-hidden="true" className="cr-disc">
      <PlayerDisc player={cardPlayerFromNameplate(player)} size={size} />
    </span>
  );
}

export function PlateName({ player }: { player: NameplatePlayer }) {
  return <FitName className="cr-name" text={nameplateName(player)} data-names="" />;
}

/** The placement matches as boxes: won, lost, level, then the ones to come. */
export function PlacementPips({ results, of }: { results: readonly ("won" | "lost" | "drawn" | "played")[]; of: number }) {
  return (
    <ol className="cr-pips" data-career-pips={`${results.length}/${of}`} aria-label={`${results.length} of ${of} placement matches played`}>
      {Array.from({ length: of }, (_, i) => {
        const r = results[i];
        return (
          <li key={i} data-pip={r ?? "next"}>
            {r === "won" ? <Icon name="check" size={22} /> : r === "lost" ? <Icon name="close" size={22} /> : r ? "–" : i + 1}
          </li>
        );
      })}
    </ol>
  );
}

/** A phone under 700 px tall: the chart is shorter there. */
export function useShortScreen(): boolean {
  const [short, setShort] = useState(() => typeof window !== "undefined" && window.innerHeight < 700);
  useEffect(() => {
    const read = () => setShort(window.innerHeight < 700);
    window.addEventListener("resize", read);
    return () => window.removeEventListener("resize", read);
  }, []);
  return short;
}

export function Rows({ children, ...data }: { children: ReactNode } & Record<`data-${string}`, string | number | undefined>) {
  return (
    <ul className="cr-rows jz-lit" {...data}>
      {children}
    </ul>
  );
}
