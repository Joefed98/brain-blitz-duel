/** Pieces the scenes share: the real card components, a card stood on the floor with its reflection, a wall-sized slab of a player's card art, type. */
import type { CSSProperties, ReactNode } from "react";
import { FullCard, MiniPlayerCard, PlayerBand, PlayerDisc, StepCard } from "@/design/identity/card";
import { NAME_COLOURS } from "@/design/identity/liveArt";
import { GameMotif } from "@/design/components/GameMotif";
import { PLAYERS, cardPlayer } from "./players";

export { FullCard, MiniPlayerCard, PlayerBand, PlayerDisc, StepCard };
export const PC = [
  "#DFD855",
  "#E3945F",
  "#ED3920",
  "#D45389",
  "#8A65F0",
  "#8D97F4",
  "#77C1DD",
  "#76F4F4",
  "#A7E9A4",
  "#8A8EA3",
  "#008F4F",
  "#FFC7B7",
  "#8F7F00",
  "#3F8787",
  "#FF87FF",
  "#8FA77F",
  "#0087C7",
  "#F7DFB7",
  "#FF7F7F",
  "#FFAF00",
  "#FFCFEF",
  "#C7CFFF",
  "#00C73F",
  "#E700E7",
  "#679700",
  "#BF8FAF",
];
export const pcol = (i: number) => PC[PLAYERS[i]!.colour] ?? "#22E4FF";
export const CAT: Record<string, { name: string; c: string; type: string }> = {
  logic: { name: "Logic", c: "#2ED3B7", type: "sudoku" },
  arcade: { name: "Arcade", c: "#FF4D4D", type: "breaker" },
  word: { name: "Word", c: "#4D8CFF", type: "wordsearch" },
  pattern: { name: "Pattern", c: "#B26BFF", type: "flow" },
  arcade2: { name: "Arcade", c: "#FF4D4D", type: "rally" },
  final: { name: "Arcade", c: "#FF4D4D", type: "matchup" },
};
export const ROUNDS = ["logic", "arcade", "word", "pattern", "arcade2", "final"].map(
  (k) => CAT[k]!,
);
/** A piece: absolutely placed by its centre, moved only by `put(k)`. */
export function P({
  k,
  w,
  h,
  children,
  style,
  className,
}: {
  k: string;
  w?: number;
  h?: number;
  children?: ReactNode;
  style?: CSSProperties;
  className?: string;
}) {
  return (
    <div
      data-k={k}
      className={className}
      style={{
        position: "absolute",
        left: w ? -w / 2 : 0,
        top: h ? -h / 2 : 0,
        width: w,
        height: h,
        opacity: 0,
        willChange: "transform,opacity",
        ...style,
      }}
    >
      {children}
    </div>
  );
}
/** Text centred on its point. */
export function T({
  k,
  size,
  children,
  c = "#EEF2FF",
  weight = 900,
  stretch = 125,
  w = 380,
  lh = 1,
  style,
}: {
  k: string;
  size: number;
  children: ReactNode;
  c?: string;
  weight?: number;
  stretch?: number;
  w?: number;
  lh?: number;
  style?: CSSProperties;
}) {
  return (
    <P
      k={k}
      w={w}
      style={{
        fontFamily: "Archivo",
        fontSize: size,
        fontWeight: weight,
        fontStretch: `${stretch}%`,
        lineHeight: lh,
        color: c,
        textAlign: "center",
        top: (-size * lh) / 2,
        whiteSpace: "nowrap",
        fontVariantNumeric: "tabular-nums",
        ...style,
      }}
    >
      {children}
    </P>
  );
}
/** A full card at any width (drawn at 240, scaled), with its own reflection under it. */
export function Stood({ i, w, reflect = true }: { i: number; w: number; reflect?: boolean }) {
  const s = w / 240,
    h = 360 * s;
  const card = (
    <div style={{ width: 240, height: 360, transform: `scale(${s})`, transformOrigin: "0 0" }}>
      <FullCard player={cardPlayer(i) as never} width={240} />
    </div>
  );
  return (
    <div style={{ position: "relative", width: w, height: h }}>
      {card}
      <div
        data-sweep={i}
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 9,
          overflow: "hidden",
          pointerEvents: "none",
        }}
      >
        <i
          style={{
            position: "absolute",
            top: "-10%",
            bottom: "-10%",
            left: 0,
            width: "55%",
            opacity: 0,
            background: "linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent)",
            transform: "skewX(-14deg)",
          }}
        />
      </div>
      {reflect ? (
        <div
          style={{
            position: "absolute",
            top: h + 5,
            left: 0,
            width: w,
            height: h,
            transform: "scaleY(-1)",
            opacity: 0.3,
            filter: "blur(1.2px)",
            WebkitMaskImage: "linear-gradient(0deg,#000,transparent 42%)",
          }}
        >
          {card}
        </div>
      ) : null}
    </div>
  );
}
/** The podium card, for ranks of players. */
export function Rank({
  i,
  w,
  h,
  reflect = false,
}: {
  i: number;
  w: number;
  h: number;
  reflect?: boolean;
}) {
  const c = <StepCard player={cardPlayer(i) as never} height={h} edge={pcol(i)} />;
  return (
    <div style={{ width: w, height: h, position: "relative" }}>
      {c}
      {reflect ? (
        <div
          style={{
            position: "absolute",
            top: h + 3,
            left: 0,
            width: w,
            transform: "scaleY(-1)",
            opacity: 0.26,
            WebkitMaskImage: "linear-gradient(0deg,#000,transparent 55%)",
          }}
        >
          {c}
        </div>
      ) : null}
    </div>
  );
}
/** A player's name in the name colour they own, at any size. */
export function NameIn({ i, size, style }: { i: number; size: number; style?: CSSProperties }) {
  const look = PLAYERS[i]!.look;
  const nc = look?.nameColour ? NAME_COLOURS[`name-colour.${look.nameColour}`] : undefined;
  const { fontSize: _f, ...rest } = (nc?.style ?? {}) as CSSProperties;
  return (
    <span
      className={nc?.className}
      style={{
        fontFamily: "Archivo",
        fontWeight: 900,
        fontStretch: "118%",
        fontSize: size,
        lineHeight: 1.08,
        color: "#EEF2FF",
        whiteSpace: "nowrap",
        display: "inline-block",
        padding: "0 .08em",
        ...rest,
        ...style,
      }}
    >
      {PLAYERS[i]!.name}
    </span>
  );
}
/** A wall of a player's card art (nothing else on it). Guests get their colour. */
export function ArtWall({ i, w, h }: { i: number; w: number; h: number }) {
  const col = pcol(i);
  if (!PLAYERS[i]!.look)
    return (
      <div style={{ width: w, height: h, background: `color-mix(in srgb, ${col} 34%, #0B1020)` }} />
    );
  return (
    <div
      className="artwall"
      style={{
        width: w,
        height: h,
        overflow: "hidden",
        position: "relative",
        background: "#0B1020",
      }}
    >
      <StepCard player={cardPlayer(i) as never} height={h} edge="transparent" />
    </div>
  );
}
export const Disc = ({ i, size }: { i: number; size: number }) => (
  <PlayerDisc player={cardPlayer(i) as never} size={size} />
);
export function Motif({ type, size, c }: { type: string; size: number; c?: string }) {
  return (
    <span style={{ display: "inline-block", width: size, height: size }}>
      <span
        style={{
          display: "block",
          transform: `scale(${size / 24})`,
          transformOrigin: "0 0",
          width: 24,
          height: 24,
        }}
      >
        <GameMotif
          type={type}
          size={24}
          tone={c ? "inherit" : "family"}
          style={c ? { color: c } : {}}
        />
      </span>
    </span>
  );
}
/** The category, as the title and the intro name it. */
export function Cat({ r, size = 22 }: { r: number; size?: number }) {
  const c = ROUNDS[r - 1]!;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        color: c.c,
        fontWeight: 800,
        fontSize: size,
        fontStretch: "115%",
        lineHeight: 1,
      }}
    >
      <Motif type={c.type} size={size + 4} c={c.c} />
      {c.name}
    </span>
  );
}
export const CSS = `
html,body{margin:0;background:#04060C;overflow:hidden} .artwall .jzcard-step{height:100%!important;border:0!important;border-radius:0!important} .artwall .jzcard-step-name,.artwall .jzcard-land-av{display:none!important}
#stage{position:fixed;inset:0;overflow:hidden;perspective:1000px;font-family:Archivo;color:#EEF2FF} #stage>canvas{position:absolute;inset:0;width:100%;height:100%} #pieces{position:absolute;inset:0;perspective:900px;perspective-origin:50% 45%}
#stage *{animation:none!important;transition:none!important}`;
