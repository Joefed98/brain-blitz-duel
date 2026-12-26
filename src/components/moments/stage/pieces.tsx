/**
 * What the moments' scenes are made of (engine.ts): a piece placed by its centre and moved only by `put`, a line of type,
 * the real card components stood on the hall's floor, the round's category. Every piece starts hidden: the first frame
 * the player draws (before the browser paints) puts it where the room's clock says it is.
 */
import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";

import { GameMotif } from "@/design/components/GameMotif";
import { FullCard, MiniPlayerCard, StepCard, type CardPlayer } from "@/design/identity/card";

import { pictureOf, type CardPicture } from "./cardPictures";
import { type Put, mix } from "./engine";

/** The full card is two wide, three tall. */
const CARD_ASPECT = 1.5;

/** A player in a moment: their seat, name, stage 6's card and their room colour (a hex, for the light). */
export interface MomentSeat {
  slot: number;
  name: string;
  card: CardPlayer;
  c: string;
  left?: boolean;
}

/** A piece: absolutely placed by its centre, moved only by `put(k)`. `lit`: it can be lit and unlit (its corner radius); `flare`: far brighter than a card. */
export function P({ k, w, h, lit, flare, line, children, style, className }: { k: string; flare?: boolean; line?: boolean; w?: number; h?: number; lit?: number | true; children?: ReactNode; style?: CSSProperties; className?: string }) {
  return (
    <div data-k={k} data-one-line={line ? "" : undefined} className={className ? `mstage-p ${className}` : "mstage-p"} style={{ left: w ? -w / 2 : 0, top: h ? -h / 2 : 0, width: w, height: h, opacity: 0, ...style }}>
      {children}
      {lit === undefined ? null : <Lit radius={lit === true ? 0 : lit} flare={!!flare} />}
    </div>
  );
}
/** How bright a card is ever lit, and a plate or an emblem as it lands (stage.css's greys). */
export const MOST = { card: 1.5, flare: 2.5 } as const;
/** The black and the white layer that light a card (`put`'s `br`). */
export function Lit({ radius, flare = false }: { radius: number; flare?: boolean }) {
  return (
    <>
      <i className="mstage-dk" data-dk="" style={{ borderRadius: radius }} />
      <i className="mstage-lt" data-lt={flare ? MOST.flare : MOST.card} style={{ borderRadius: radius }} />
    </>
  );
}

/** Text centred on its point. `tone`: the quieter of the two inks. */
export function T({ k, size, children, tone = "main", weight = 900, stretch = 125, w = 380, lh = 1, style }: { k: string; size: number; children?: ReactNode; tone?: "main" | "quiet"; weight?: number; stretch?: number; w?: number; lh?: number; style?: CSSProperties }) {
  return (
    <P k={k} w={w} line className={tone === "main" ? "mstage-t" : "mstage-t mstage-quiet"} style={{ fontSize: size, fontWeight: weight, fontStretch: `${stretch}%`, lineHeight: lh, top: (-size * lh) / 2, ...style }}>
      {children}
    </P>
  );
}

const Pictured = ({ pic, w, h }: { pic: CardPicture; w: number; h: number }) => <img src={pic.src} width={w} height={h} alt="" decoding="sync" draggable={false} className="mstage-pic" />;
const Under = ({ pic, w, top, o }: { pic: CardPicture; w: number; top: number; o: number }) => (
  <img src={pic.under} width={w} height={pic.underH} alt="" decoding="sync" draggable={false} className="mstage-pic" data-rf={o} style={{ top }} />
);

/** A card under the stage's light (stage.css `.mstage-lit`); `--mstage-c` is the colour a plain card takes. */
const lit = (seat: MomentSeat, style: CSSProperties): CSSProperties => ({ ...style, ["--mstage-c" as string]: seat.c });

/** A full card at any width (drawn at 240, scaled), with its own reflection under it and a band of light to cross it. */
export function Stood({ seat, w, reflect = true, k }: { seat: MomentSeat; w: number; reflect?: boolean; k: string }) {
  const s = w / 240, h = w * CARD_ASPECT, pic = pictureOf(seat, "full", w, h);
  if (pic)
    return (
      <div style={{ position: "relative", width: w, height: h }}>
        <Pictured pic={pic} w={w} h={h} />
        <div className="mstage-sweep">
          <i data-k={k} style={{ opacity: 0 }} />
        </div>
        <Lit radius={9} />
        {reflect ? <Under pic={pic} w={w} top={h + 5} o={0.3} /> : null}
      </div>
    );
  const card = (
    <div style={{ width: 240, height: 240 * CARD_ASPECT, transform: `scale(${s})`, transformOrigin: "0 0" }}>
      <FullCard player={seat.card} width={240} />
    </div>
  );
  return (
    <div className="mstage-lit" style={lit(seat, { position: "relative", width: w, height: h })}>
      {card}
      <div className="mstage-sweep">
        <i data-k={k} style={{ opacity: 0 }} />
      </div>
      <Lit radius={9} />
      {reflect ? (
        <div className="mstage-reflect mstage-reflect-card" data-rf="0.3" aria-hidden="true" style={{ top: h + 5, width: w, height: h }}>
          {card}
        </div>
      ) : null}
    </div>
  );
}

/** The band of light crossing a stood card: `p` 0 to 1 across it. */
export const sweepOf = (w: number, p: number): Put => ({ o: p <= 0 || p >= 1 ? 0 : Math.sin(p * Math.PI) * 0.9, x: mix(-1.3, 2.5, p) * w * 0.55, sk: -14 });

/** The line-up's card (stage 6's step card, edged in the player's colour). */
export function Rank({ seat, w, h, reflect = false }: { seat: MomentSeat; w: number; h: number; reflect?: boolean }) {
  const pic = pictureOf(seat, "step", w, h);
  if (pic)
    return (
      <div style={{ width: w, height: h, position: "relative" }}>
        <Pictured pic={pic} w={w} h={h} />
        <Lit radius={6} />
        {reflect ? <Under pic={pic} w={w} top={h + 3} o={0.26} /> : null}
      </div>
    );
  const c = <StepCard player={seat.card} height={h} edge={seat.c} />;
  return (
    <div className="mstage-lit" style={lit(seat, { width: w, height: h, position: "relative" })}>
      {c}
      <Lit radius={6} />
      {reflect ? (
        <div className="mstage-reflect mstage-reflect-rank" data-rf="0.26" aria-hidden="true" style={{ top: h + 3, width: w }}>
          {c}
        </div>
      ) : null}
    </div>
  );
}

/** A mini player card on its own row. */
export const Mini = ({ seat }: { seat: MomentSeat }) => (
  <div className="mstage-mini">
    <div className="mstage-mini-in mstage-lit" style={lit(seat, {})}>
      <MiniPlayerCard player={seat.card} height={120} />
      <Lit radius={9} />
    </div>
  </div>
);

/** A picture that can be lit: its black and white shapes over it, as see-through as it is. */
export function LitPicture({ src, size }: { src: string; size: number }) {
  return (
    <>
      <img src={src} width={size} height={size} alt="" className="mstage-img" />
      <img src={src} width={size} height={size} alt="" className="mstage-img mstage-img-dk" data-dk="" />
      <img src={src} width={size} height={size} alt="" className="mstage-img mstage-img-lt" data-lt={MOST.flare} />
    </>
  );
}

/** One line of type that shrinks to its room (10 px at the least), never cut. */
export function FitLine({ text, width }: { text: string; width: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.fontSize = "";
    const wide = el.offsetWidth, base = parseFloat(getComputedStyle(el).fontSize) || 16;
    if (wide > width) el.style.fontSize = `${Math.max(10, Math.floor(((base * width) / wide) * 4) / 4)}px`;
  }, [text, width]);
  return (
    <span ref={ref} className="mstage-fitline">
      {text}
    </span>
  );
}

/** The round's category, as the title and the intro name it. */
export function Cat({ type, name, size = 22 }: { type: string; name: string; size?: number }) {
  return (
    <span className="mstage-cat" style={{ fontSize: size }}>
      <GameMotif type={type} size={24} tone="inherit" style={{ width: size + 4, height: size + 4 }} />
      {name}
    </span>
  );
}

/** Up to twelve in words, for a line that opens with a count. */
const WORDS = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
export const inWords = (n: number) => WORDS[n] ?? String(n);
