/**
 * The layered player card in three sizes (stage 6, PR 1; approved by Joe on 30 Nov 2026, gallery version 3):
 *
 * - `FullCard`: a portrait trading card (320 × 480 card units, 240–343 px wide). The card art fills the frame's whole
 *   window, a soft dark fade below the avatar carries the text, the avatar sits in its own ring above the art.
 * - `MiniPlayerCard`: the landscape card (300 × 112 units) at any height from 40 to 150 px, dropping layers as it gets
 *   shorter (rules.ts `miniLayers`). `blank` draws stage 8's neutral card (no name, avatar or player colour); turning
 *   it off with `landing` lands the name and avatar onto it.
 * - `PlayerChip` (a row's name area, the name in its name colour) and `PlayerDisc` (the avatar alone): the avatar ringed in the frame's metal.
 *
 * One accent per card, from the frame's metal (`data-tone`, rules.ts FRAME_TONE). The card art is cut round its focus
 * point to the window's own shape (rules.ts `cropFor`), never stretched, and clipped to the frame's inner window;
 * everything is clipped to the card's own bounds. Nothing here is wired into a screen yet (PRs 7 and 8).
 *
 * Until PR 2 the mini card draws today's frame drawings and the full card a stand-in rule in the frame's metal; until
 * PR 3 the card arts are today's (cropped) and the pins today's renders in the frame's metal tint.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { useArtRest } from "../artRest";

import { PlayerIconSvg } from "@/components/duel/playerIcons";
import { playerInitial, type PlayerIconId } from "@/lib/duel/playerLook";

import { SHOP_KIT_ART } from "@/components/shop/shopKitArt.data";
import { badgeRender, cardPinTint, tierArtUrl } from "@/design/art/rewardArt";

import { avatarKey, avatarMarkup, DEFAULT_AVATAR } from "../avatars";
import { FitName } from "./FitName";
import { CARD_ARTS, FRAMES, NAME_COLOURS } from "../liveArt";
import { DEFAULT_CARD_ART, DEFAULT_FRAME, ensureCardStyles, fill, knownLook, playerNumberLabel, type CardLook } from "../PlayerCard";
import {
  ART_H,
  ART_W,
  cropFor,
  deepFade,
  FULL_H,
  FULL_W,
  FULL_WINDOW_INSET,
  frameContent,
  frameWindow,
  miniLayers,
  miniWidthFor,
  MINI_H,
  MINI_W,
  tierLabel,
  toneOf,
  type Constellation,
} from "./rules";

export interface CardPlayer {
  /** "card": an account's card; "guest": colour and initial, no card; "hidden": "Hidden player" on a plain disc. */
  kind: "card" | "guest" | "hidden";
  name: string;
  look?: CardLook | null;
  playerNumber?: number | null;
  /** The chosen Title line (Rookie by default). */
  title?: string | null;
  /** The signature line: the mastery title (PR 5 supplies it); never a score. */
  signature?: string | null;
  /** The rated tier and, where known, the rating (a room's seat card carries the tier alone). */
  rank?: { tier: string; rating?: number | null } | null;
  /** The showcase: up to three badge slugs. */
  pins?: readonly string[];
  /** The signature game's constellation. */
  constellation?: { game: string; marks: Constellation } | null;
  /** A guest's room colour index (the --jz-player-N swatch). */
  guestColour?: number;
  /** A guest's room icon (drawn in place of their initial), as the room's badge draws it. */
  guestIcon?: string | null;
}

const NONE: readonly string[] = [];

const ratingText = (n: number) => Math.round(n).toLocaleString("en-GB");

function useCardBits(player: CardPlayer, prefixTag: string) {
  ensureCardStyles();
  const prefix = `${prefixTag}${useId().replace(/[^a-zA-Z0-9_-]/g, "")}-`;
  const known = knownLook(player.look ?? { cardArt: DEFAULT_CARD_ART, frame: DEFAULT_FRAME, nameColour: null, avatar: null });
  const avatar = player.look?.avatar ?? DEFAULT_AVATAR;
  // One { __html } object per markup (CLAUDE.md working rule 6).
  const key = avatarKey(avatar);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the key holds every field that changes the drawing
  const avatarHtml = useMemo(() => ({ __html: avatarMarkup(avatar, `${prefix}v-`, "inside") }), [key, prefix]);
  return { prefix, known, avatar, avatarHtml, tone: toneOf(known.frame) };
}

/** The card art cut to a window (card units), clipped to it. */
function ArtWindow({ artId, prefix, founder, box, children }: { artId: string; prefix: string; founder: string; box: { t: number; r: number; b: number; l: number; W: number; H: number }; children?: ReactNode }) {
  const w = box.W - box.l - box.r;
  const h = box.H - box.t - box.b;
  const crop = cropFor(artId, w, h);
  const html = useMemo(() => ({ __html: fill(CARD_ARTS[artId] ?? CARD_ARTS[DEFAULT_CARD_ART]!, `${prefix}a-`, founder) }), [artId, prefix, founder]);
  const style = useMemo<CSSProperties>(
    () => ({ left: `calc(${box.l} * var(--jzcard-u))`, top: `calc(${box.t} * var(--jzcard-u))`, width: `calc(${w} * var(--jzcard-u))`, height: `calc(${h} * var(--jzcard-u))` }),
    [box.l, box.t, w, h],
  );
  const artRef = useRef<SVGSVGElement>(null);
  useArtRest(artRef);
  return (
    <span className="jzcard-win" style={style} data-card-window="" data-crop={`${crop.x.toFixed(2)} ${crop.y.toFixed(2)} ${crop.w.toFixed(2)} ${crop.h.toFixed(2)}`}>
      <svg
        ref={artRef}
        className="jzcard-art"
        viewBox={`${crop.x.toFixed(3)} ${crop.y.toFixed(3)} ${crop.w.toFixed(3)} ${crop.h.toFixed(3)}`}
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
        dangerouslySetInnerHTML={html}
      />
      {children}
    </span>
  );
}

function Ring({ html, size }: { html: { __html: string }; size: string }) {
  return (
    <span className="jzcard-ring" style={{ width: size, height: size }} data-card-avatar="">
      <span className="jzcard-av" dangerouslySetInnerHTML={html} />
    </span>
  );
}

function Initial({ name, colour, icon, size }: { name: string; colour: number; icon?: string | null | undefined; size: string }) {
  return (
    // data-player-badge: a guest's colour and initial (or icon), as the room badge (PlayerBadge) marks it.
    <span className="jzcard-initial font-display" style={{ width: size, height: size, fontSize: `calc(${size} * 0.46)`, ["--jzcard-swatch" as string]: `var(--jz-player-${Math.max(0, Math.min(31, colour))})` }} data-card-initial="" data-player-badge={colour}>
      {icon ? <PlayerIconSvg icon={icon as PlayerIconId} size={24} className="jzcard-icon" /> : playerInitial(name)}
    </span>
  );
}

const HiddenDisc = ({ size }: { size: string }) => <span className="jzcard-hidden-disc" style={{ width: size, height: size }} data-hidden-disc="" />;

/** A name colour item's style with its own font size left out: the card sets the size (never under 13 px). */
const NAME_STYLE_ON_CARD: Record<string, CSSProperties> = {};
function nameStyleOnCard(id: string): CSSProperties {
  if (!NAME_STYLE_ON_CARD[id]) {
    const { fontSize: _size, ...rest } = (NAME_COLOURS[id]?.style ?? {}) as CSSProperties;
    NAME_STYLE_ON_CARD[id] = rest;
  }
  return NAME_STYLE_ON_CARD[id]!;
}

/** The name, never cut: FitName shrinks it and, where `twoLines`, gives it two lines. */
function Name({ name, colour, twoLines = true, min, twoLineMin, maxHeight, onLines, roomOf, marker, breaks }: { name: string; colour: string | null; twoLines?: boolean; min?: number | undefined; twoLineMin?: number | undefined; maxHeight?: number | undefined; onLines?: ((n: 1 | 2 | 3) => void) | undefined; roomOf?: "self" | "marked" | undefined; marker?: string | undefined; breaks?: "anywhere" | "natural" | undefined }) {
  const style = colour ? NAME_COLOURS[colour] : undefined;
  const more = marker ? ` ${marker}` : "";
  return style && colour ? (
    <FitName text={name} twoLines={twoLines} min={min} twoLineMin={twoLineMin} maxHeight={maxHeight} onLines={onLines} roomOf={roomOf} breaks={breaks} className={`jzcard-name ${style.className}${more}`} style={nameStyleOnCard(colour)} data-card-name="" data-name-colour={colour} />
  ) : (
    <FitName text={name} twoLines={twoLines} min={min} twoLineMin={twoLineMin} maxHeight={maxHeight} onLines={onLines} roomOf={roomOf} breaks={breaks} className={`jzcard-name${more}`} data-card-name="" data-plain="" />
  );
}

function Emblem({ tier, width }: { tier: string; width: number }) {
  const src = tierArtUrl(tier, width);
  return src ? <img className="jzcard-emblem" src={src} alt="" draggable={false} data-card-tier={tier} /> : null;
}

function Pill({ rank, playerNumber }: { rank: CardPlayer["rank"]; playerNumber: number | null | undefined }) {
  const label = rank ? tierLabel(rank.tier) : null;
  return (
    <span className="jzcard-pill" data-card-pill={!(rank && label) && playerNumber ? "number" : ""}>
      {rank && label ? (
        <>
          <span className="jzcard-pill-label">{label}</span>
          {rank.rating != null ? <span className="jzcard-pill-value">{ratingText(rank.rating)}</span> : null}
        </>
      ) : (
        <span className="jzcard-pill-value">{playerNumber ? playerNumberLabel(playerNumber) : "Unranked"}</span>
      )}
    </span>
  );
}

function Pin({ slug }: { slug: string }) {
  return <img className="jzcard-pin" style={{ filter: cardPinTint(slug, "var(--jzcard-pin-tint)") }} src={badgeRender(slug) ?? `/art/badges/${slug}.svg`} alt="" draggable={false} data-card-pin={slug} />;
}

const Star = ({ on }: { on: boolean }) => (
  <svg className="jzcard-mark" viewBox="0 0 24 24" aria-hidden="true" data-lit={on ? "" : undefined}>
    {on ? <image href={SHOP_KIT_ART.star.urls[1]} width="24" height="24" /> : <path d="M12 2.6l2.8 6 6.5.7-4.9 4.4 1.4 6.4L12 16.8l-5.8 3.3 1.4-6.4-4.9-4.4 6.5-.7z" />}
  </svg>
);
const Crown = ({ on }: { on: boolean }) => (
  <svg className="jzcard-mark jzcard-crown" viewBox="0 0 29 24" aria-hidden="true" data-lit={on ? "" : undefined}>
    <path d="M3 19 L1.5 6.5 L8.5 12 L14.5 3 L20.5 12 L27.5 6.5 L26 19 Z M3 20 H26 V22.4 H3 Z" />
  </svg>
);

/** Three stars (Easy, Normal, Hard) and the Expert crown beside them at the same spacing. */
export function ConstellationMarks({ marks }: { marks: Constellation }) {
  return (
    <span className="jzcard-marks" data-constellation={marks.map((m) => (m ? 1 : 0)).join("")}>
      <Star on={marks[0]} />
      <Star on={marks[1]} />
      <Star on={marks[2]} />
      <Crown on={marks[3]} />
    </span>
  );
}

function accessibleName(player: CardPlayer): string {
  if (player.kind === "hidden") return "Hidden player";
  const bits = [player.name];
  if (player.kind === "guest") bits.push("guest");
  if (player.title) bits.push(player.title);
  if (player.signature) bits.push(player.signature);
  if (player.rank && tierLabel(player.rank.tier)) bits.push(player.rank.rating != null ? `${tierLabel(player.rank.tier)}, ${ratingText(player.rank.rating)}` : tierLabel(player.rank.tier)!);
  return bits.join(", ");
}

/* ---------------------------------------------------------------- the full card */

/**
 * `foot`: the small portrait card of a match found (signed Dec 2026, 120–180 px wide): a bigger avatar and name, the title,
 * then this in place of the signature, pins and constellation, which can't be read at that size.
 */
export function FullCard({ player, width = 300, blank = false, className, foot }: { player: CardPlayer; width?: number; foot?: ReactNode; /** Stage 8's blank card, full size (stage 6 PR 9): no name, avatar or player colour. */ blank?: boolean; className?: string }) {
  const { prefix, known, avatar, avatarHtml, tone } = useCardBits(player, "pf");
  const u = width / FULL_W;
  const style = useMemo(() => ({ ["--jzcard-u" as string]: `${u}px`, ["--pc-u" as string]: `${u}px`, width: `${width}px`, height: `${(FULL_H * u).toFixed(2)}px` }), [u, width]);
  if (blank) {
    return (
      <div className={`jzcard jzcard-full${className ? ` ${className}` : ""}`} style={style} data-tone="neutral" data-card-size="full" data-card-blank="" role="img" aria-label="Player card, not yet revealed" data-skin-off="">
        <span className="jzcard-base jzcard-plain-edge" />
        <span className="jzcard-full-avatar">
          <span className="jzcard-blank-socket jzcard-full-socket" />
        </span>
        <span className="jzcard-line jzcard-full-blank">
          <span className="jzcard-blank-bar" />
          <span className="jzcard-blank-bar" data-short="" />
        </span>
      </div>
    );
  }
  const founder = playerNumberLabel(player.playerNumber ?? 0);
  const plain = player.kind !== "card";
  const I = FULL_WINDOW_INSET;
  // The small card shows its art over the avatar alone (a wider cut of it), and plain card under the words.
  const small = foot !== undefined;
  const box = useMemo(() => ({ t: small ? 3 : I, r: small ? 3 : I, b: small ? FULL_H * 0.45 : I, l: small ? 3 : I, W: FULL_W, H: FULL_H }), [I, small]);
  const pins = player.pins ?? NONE;
  return (
    <div
      className={`jzcard jzcard-full${className ? ` ${className}` : ""}`}
      style={style}
      data-tone={plain ? "neutral" : tone}
      data-card-size="full"
      data-card-foot={foot !== undefined ? "" : undefined}
      data-card-kind={player.kind}
      data-frame={plain ? undefined : known.frame}
      data-card-art={plain ? undefined : known.cardArt}
      data-avatar={plain ? undefined : avatar.id}
      data-avatar-colour={plain ? undefined : avatar.colour}
      role="img"
      aria-label={accessibleName(player)}
      data-skin-off=""
    >
      <span className="jzcard-base" />
      {plain ? null : (
        <ArtWindow artId={known.cardArt} prefix={prefix} founder={founder} box={box}>
          <span className="jzcard-fade" />
        </ArtWindow>
      )}
      {/* Stand-in for the frame's portrait render (PR 2): a rule in the frame's metal inside the card's edge. */}
      <span className="jzcard-full-frame" data-card-frame="" />
      {player.kind === "card" && player.playerNumber && foot === undefined ? <span className="jzcard-number">{playerNumberLabel(player.playerNumber)}</span> : null}
      <span className="jzcard-full-avatar">
        {player.kind === "hidden" ? (
          <HiddenDisc size="calc(112 * var(--jzcard-u))" />
        ) : player.kind === "guest" ? (
          <Initial name={player.name} colour={player.guestColour ?? 0} icon={player.guestIcon} size="calc(112 * var(--jzcard-u))" />
        ) : (
          <Ring html={avatarHtml} size="calc(118 * var(--jzcard-u))" />
        )}
      </span>
      {/* The line is the room the name is fitted to (stage 6 PR 7 fix-up: a name measuring its own shrink-to-fit box never fitted
          and always drew at 12 px). */}
      <span className="jzcard-line jzcard-full-name" data-fit-room="">
        {player.kind === "hidden" ? <FitName text="Hidden player" twoLines={false} min={12} roomOf="marked" className="jzcard-name" data-card-name="" /> : <Name name={player.name} colour={plain ? null : known.nameColour} twoLines={small} min={small ? 10 : 12} twoLineMin={small ? 10 : undefined} roomOf="marked" />}
      </span>
      {player.kind === "hidden" ? (
        <span className="jzcard-line jzcard-full-title" data-card-title="">This player’s card is private</span>
      ) : foot !== undefined ? (
        <>
          {player.kind === "guest" || player.title ? <span className="jzcard-line jzcard-full-title" data-fit-room="" data-card-title=""><FitName text={player.kind === "guest" ? "Guest" : player.title!} twoLines={false} min={10} roomOf="marked" /></span> : null}
          <span className="jzcard-line jzcard-full-foot">{foot}</span>
        </>
      ) : player.kind === "guest" ? (
        <>
          <span className="jzcard-line jzcard-full-title" data-card-title="">Guest</span>
          <span className="jzcard-line jzcard-full-sig" data-card-signature="" data-none="">Save your progress to make a card</span>
        </>
      ) : (
        <>
          {player.title ? <span className="jzcard-line jzcard-full-title" data-card-title="">{player.title}</span> : null}
          <span className="jzcard-line jzcard-full-sig" data-card-signature="" data-none={player.signature ? undefined : ""}>
            <i aria-hidden="true" />
            <span className="jzcard-sig-text">{player.signature ?? "No mastery yet"}</span>
            <i aria-hidden="true" />
          </span>
          <span className="jzcard-line jzcard-full-plate">
            {player.rank ? <Emblem tier={player.rank.tier} width={36 * u} /> : null}
            <Pill rank={player.rank} playerNumber={player.playerNumber} />
          </span>
          <span className="jzcard-full-rule" />
          <span className="jzcard-line jzcard-full-pins" data-card-pins={pins.slice(0, 3).join(" ")}>
            {[0, 1, 2].map((i) => (pins[i] ? <span key={i} className="jzcard-socket"><Pin slug={pins[i]!} /></span> : <span key={i} className="jzcard-socket" data-empty="" />))}
          </span>
          <span className="jzcard-line jzcard-full-con">
            {player.constellation ? (
              <>
                <span className="jzcard-con-game">{player.constellation.game}</span>
                <ConstellationMarks marks={player.constellation.marks} />
              </>
            ) : (
              <span className="jzcard-con-game" data-none="">Earn stars in Practice</span>
            )}
          </span>
        </>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- the mini card */

export function MiniPlayerCard({
  player,
  height = 112,
  blank = false,
  landing = false,
  className,
}: {
  player: CardPlayer;
  /** 40–150 px. */
  height?: number;
  /** Stage 8's blank card: the plain outline, an empty socket and two quiet bars; no name, avatar or player colour. */
  blank?: boolean;
  /** Draw the name and avatar landing onto the card (stage 8 sets it as it turns `blank` off). */
  landing?: boolean;
  className?: string;
}) {
  const { prefix, known, avatarHtml, tone } = useCardBits(player, "pm");
  const width = miniWidthFor(height);
  const u = width / MINI_W;
  const [nameLines, setNameLines] = useState<1 | 2>(1);
  // A name too wide for two lines (the widest 16-character usernames on the smaller cards) takes the avatar's room;
  // kept for this name and height, so the refit with more room can't bring the avatar back and loop.
  const fitKey = `${player.name}|${height}`;
  const [tightFor, setTightFor] = useState<string | null>(null);
  const tight = tightFor === fitKey;
  const onLines = useCallback((n: 1 | 2 | 3) => {
    if (n === 3) setTightFor(fitKey);
    setNameLines(n === 1 ? 1 : 2);
  }, [fitKey]);
  const layers = miniLayers(height, player.kind === "card" ? known.frame : "frame.plain", nameLines);
  const style = useMemo(() => ({ ["--jzcard-u" as string]: `${u}px`, ["--pc-u" as string]: `${u}px`, width: `${width}px`, height: `${height}px` }), [u, width, height]);
  const founder = playerNumberLabel(player.playerNumber ?? 0);
  const card = player.kind === "card";
  const [t, r, b, l] = frameWindow(known.frame);
  const box = useMemo(() => ({ t, r, b, l, W: MINI_W, H: MINI_H }), [t, r, b, l]);
  const content = card ? frameContent(known.frame) : ([2, 18, 2, 18] as const);
  // On the smallest cards a tall plate (Founding, Top 500, Championship, Season 1) leaves no room for a two-line name at
  // 13 px: the row then keeps clear of the bars only (the art window, sides at least the plain card's 18), so the name
  // never needs a third line.
  const roomy = !card || height - (content[0] + content[2]) * u >= 28;
  const [ct, cr, cb, cl] = roomy ? content : [t + 2, Math.max(18, r + 2), b + 2, Math.max(18, l + 2)];
  // The row's height, px: a two-line name never takes more.
  const rowRoom = Math.floor(height - (ct + cb) * u);
  // A frame with a tall plate (Founding, Top 500, Championship) leaves a row shorter than the avatar (64 units) or the
  // emblem over the pins (68): both are drawn smaller to fit it, so nothing reaches past the content box. Every other
  // frame keeps fit 1 and its markup unchanged.
  const fit = Math.min(1, (MINI_H - ct - cb) / 68);
  const rowStyle = useMemo(
    () => ({
      top: `calc(${ct} * var(--jzcard-u))`,
      right: `calc(${cr} * var(--jzcard-u))`,
      bottom: `calc(${cb} * var(--jzcard-u))`,
      left: `calc(${cl} * var(--jzcard-u))`,
      ...(fit < 1 ? { ["--jzcard-fit" as string]: fit.toFixed(3) } : {}),
    }),
    [ct, cr, cb, cl, fit],
  );
  const avSize = fit < 1 ? `calc(${(64 * fit).toFixed(2)} * var(--jzcard-u))` : "calc(64 * var(--jzcard-u))";
  const frameHtml = useMemo(() => ({ __html: fill(FRAMES[known.frame]!.markup, `${prefix}f-`, founder) }), [known.frame, prefix, founder]);
  if (blank) {
    return (
      <div className={`jzcard jzcard-mini${className ? ` ${className}` : ""}`} style={style} data-tone="neutral" data-card-size="mini" data-card-blank="" role="img" aria-label="Player card, not yet revealed" data-skin-off="">
        <span className="jzcard-base jzcard-plain-edge" />
        <span className="jzcard-row">
          <span className="jzcard-blank-socket" />
          <span className="jzcard-text">
            <span className="jzcard-blank-bar" />
            <span className="jzcard-blank-bar" data-short="" />
          </span>
        </span>
      </div>
    );
  }
  const pins = (player.pins ?? NONE).slice(0, layers.pins);
  return (
    <div
      className={`jzcard jzcard-mini${landing ? " jzcard-landing" : ""}${className ? ` ${className}` : ""}`}
      style={style}
      data-tone={card ? tone : "neutral"}
      data-card-size="mini"
      data-card-kind={player.kind}
      data-frame={card ? known.frame : undefined}
      data-card-art={card ? known.cardArt : undefined}
      data-card-height={height}
      role="img"
      aria-label={accessibleName(player)}
      data-skin-off=""
    >
      <span className="jzcard-base" />
      {card ? (
        <span className="jzcard-land-art">
          <ArtWindow artId={known.cardArt} prefix={prefix} founder={founder} box={box}>
            <span className="jzcard-mfade" data-deep={deepFade(known.cardArt) ? "" : undefined} data-small={height < 72 ? "" : undefined} />
          </ArtWindow>
          <svg className="jzcard-frame" viewBox={`0 0 ${ART_W} ${ART_H}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true" style={FRAMES[known.frame]!.style} dangerouslySetInnerHTML={frameHtml} data-card-frame="" />
        </span>
      ) : (
        <span className="jzcard-base jzcard-plain-edge" />
      )}
      <span className="jzcard-row" style={rowStyle} data-fit={fit < 1 ? "" : undefined}>
        <span className="jzcard-land-av" hidden={tight || undefined}>
          {player.kind === "hidden" ? (
            <HiddenDisc size={avSize} />
          ) : player.kind === "guest" ? (
            <Initial name={player.name} colour={player.guestColour ?? 0} icon={player.guestIcon} size={avSize} />
          ) : (
            <Ring html={avatarHtml} size={avSize} />
          )}
        </span>
        <span className="jzcard-text jzcard-land-name">
          {player.kind === "hidden" ? <FitName text="Hidden player" maxHeight={rowRoom} onLines={onLines} className="jzcard-name" data-card-name="" /> : <Name name={player.name} colour={card ? known.nameColour : null} maxHeight={rowRoom} onLines={onLines} />}
          {player.kind === "guest" && layers.signature ? <span className="jzcard-mini-title" data-card-title="">Guest</span> : null}
          {card && layers.title && player.title ? <span className="jzcard-mini-title" data-card-title="">{player.title}</span> : null}
          {card && layers.signature && player.signature ? (
            <span className="jzcard-mini-sig" data-card-signature="">
              {layers.crown ? <Crown on /> : null}
              <span className="jzcard-sig-text">{player.signature}</span>
            </span>
          ) : null}
          {card && layers.pill ? <Pill rank={player.rank} playerNumber={player.playerNumber} /> : null}
        </span>
        {card && ((player.rank && layers.emblem) || pins.length) ? (
          <span className="jzcard-mini-side jzcard-land-art">
            {player.rank && layers.emblem ? <Emblem tier={player.rank.tier} width={36 * u} /> : null}
            {pins.length ? (
              <span className="jzcard-mini-pins" data-card-pins={pins.join(" ")}>
                {pins.map((slug) => (
                  <Pin key={slug} slug={slug} />
                ))}
              </span>
            ) : null}
          </span>
        ) : null}
      </span>
    </div>
  );
}

/* ---------------------------------------------------------------- the tape's card */

/**
 * The tale of the tape's card (signed Dec 2026): half a phone wide and squarer than the mini card, the art across it, the
 * avatar at the left and the name over its title. Sizes in px, so its words stay the same on every phone.
 */
export function WideCard({ player, width, height = 84 }: { player: CardPlayer; width: number; height?: number }) {
  const { prefix, known, avatarHtml, tone } = useCardBits(player, "pw");
  const card = player.kind === "card";
  const style = useMemo(() => ({ ["--jzcard-u" as string]: "1px", ["--pc-u" as string]: "1px", width: `${width}px`, height: `${height}px` }), [width, height]);
  const box = useMemo(() => ({ t: 0, r: 0, b: 0, l: 0, W: width, H: height }), [width, height]);
  const disc = `${height - 30}px`;
  const title = player.kind === "guest" ? "Guest" : card ? player.title : null;
  return (
    <div className="jzcard jzcard-wide" style={style} data-tone={card ? tone : "neutral"} data-card-size="wide" data-card-kind={player.kind} role="img" aria-label={accessibleName(player)} data-skin-off="">
      <span className="jzcard-base" />
      {card ? (
        <ArtWindow artId={known.cardArt} prefix={prefix} founder={playerNumberLabel(player.playerNumber ?? 0)} box={box}>
          <span className="jzcard-mfade" />
        </ArtWindow>
      ) : null}
      <span className="jzcard-wide-row">
        {player.kind === "hidden" ? <HiddenDisc size={disc} /> : player.kind === "guest" ? <Initial name={player.name} colour={player.guestColour ?? 0} icon={player.guestIcon} size={disc} /> : <Ring html={avatarHtml} size={disc} />}
        <span className="jzcard-text">
          <Name name={player.kind === "hidden" ? "Hidden player" : player.name} colour={card ? known.nameColour : null} min={13} twoLineMin={11} breaks="anywhere" />
          {title ? <FitName text={title} twoLines min={11} twoLineMin={11} className="jzcard-wide-title" data-card-title="" /> : null}
        </span>
      </span>
      <span className="jzcard-wide-frame" data-card-frame="" />
    </div>
  );
}

/* ---------------------------------------------------------------- the chip and the disc */

/** The avatar alone, ringed in the frame's metal (chat, pings, awards, the avatar button). 20–40 px. */
export function PlayerDisc({ player, size = 32 }: { player: CardPlayer; size?: number }) {
  const { known, avatar, avatarHtml, tone } = useCardBits(player, "pd");
  const px = `${size}px`;
  const card = player.kind === "card";
  return (
    <span
      className="jzcard-disc"
      data-tone={card ? tone : "neutral"}
      data-card-size="disc"
      data-frame={card ? known.frame : undefined}
      data-avatar={card ? avatar.id : undefined}
      data-avatar-colour={card ? avatar.colour : undefined}
      style={{ width: px, height: px }} role="img" aria-label={accessibleName(player)}>
      {player.kind === "hidden" ? <HiddenDisc size={px} /> : player.kind === "guest" ? <Initial name={player.name} colour={player.guestColour ?? 0} icon={player.guestIcon} size={px} /> : <Ring html={avatarHtml} size={px} />}
    </span>
  );
}

/** A row's name area: the ringed avatar, the name, the tier emblem; the signature line under the name in rows of 56 px. */
export function PlayerChip({ player, label, signature = false, size = 34, after }: { player: CardPlayer; label?: string | undefined; signature?: boolean; size?: number; after?: ReactNode }) {
  const text = player.kind === "hidden" ? "Hidden player" : (label ?? player.name);
  // The name in its name colour here too (a room of 11 and more draws every player this way).
  const colour = player.kind === "card" && player.look ? knownLook(player.look).nameColour : null;
  const worn = colour ? NAME_COLOURS[colour] : undefined;
  // A name too wide for two lines in a narrow row (the widest 16-character names in a lobby cell) takes the disc's room.
  const [tightFor, setTightFor] = useState<string | null>(null);
  const onLines = useCallback((n: 1 | 2 | 3) => {
    if (n === 3) setTightFor(text);
  }, [text]);
  return (
    <span className="jzcard-chip" data-card-size="chip" data-card-kind={player.kind}>
      {tightFor === text ? null : <PlayerDisc player={player} size={size} />}
      <span className="jzcard-chip-text">
        <FitName text={text} onLines={onLines} className={`jzcard-chip-name jz-name${worn ? ` ${worn.className}` : ""}`} {...(worn && colour ? { style: nameStyleOnCard(colour), "data-name-colour": colour } : {})} data-card-name="" data-hidden={player.kind === "hidden" ? "" : undefined} />
        {signature && player.kind === "card" && player.signature ? <span className="jzcard-chip-sig" data-card-signature="">{player.signature}</span> : null}
        {player.kind === "guest" ? <span className="jzcard-guest-tag">Guest</span> : null}
      </span>
      {player.kind === "card" && player.rank ? <Emblem tier={player.rank.tier} width={16} /> : null}
      {after}
    </span>
  );
}

/* ---------------------------------------------------------------- the step card */

/** The art behind a step card's avatar: the whole window filled, whatever its size (`slice`), so one crop fits every phone. */
function StepArt({ artId, prefix, founder }: { artId: string; prefix: string; founder: string }) {
  const crop = cropFor(artId, 120, 84);
  const html = useMemo(() => ({ __html: fill(CARD_ARTS[artId] ?? CARD_ARTS[DEFAULT_CARD_ART]!, `${prefix}a-`, founder) }), [artId, prefix, founder]);
  const ref = useRef<SVGSVGElement>(null);
  useArtRest(ref);
  return <svg ref={ref} className="jzcard-art" viewBox={`${crop.x.toFixed(3)} ${crop.y.toFixed(3)} ${crop.w.toFixed(3)} ${crop.h.toFixed(3)}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" dangerouslySetInnerHTML={html} />;
}

/** The frame's bars as card.css reads them (nothing for an unframed card, whose markup stays the signed one). */
function barVars(bars: string): Record<string, string> {
  if (!bars) return {};
  const [t, r, b, l] = bars.split(" ");
  return { "--step-ft": t!, "--step-fr": r!, "--step-fb": b!, "--step-fl": l! };
}

/** A frame's picture (every frame draws one, 320 x 132 card units round the 300 x 112 card), read from its own markup. */
const FRAME_PICTURES = new Map<string, string | null>();
function framePicture(id: string): string | null {
  if (!FRAME_PICTURES.has(id)) FRAME_PICTURES.set(id, /<image href="([^"{}]+)" x="-10" y="-10" width="320" height="132"/.exec(FRAMES[id]?.markup ?? "")?.[1] ?? null);
  return FRAME_PICTURES.get(id)!;
}
/** Whether a frame wears a crest on its top rail (a crown, a laurel, a season number), which stands past the card's edge. */
const hasCrest = (id: string): boolean => frameContent(id)[0] - 2 > frameWindow(id)[0];
/** The pieces card.css cuts from the picture: four corners, the plain rail between each pair, and the plate on top. */
const STEP_FRAME_PIECES = ["top", "bottom", "left", "right", "tl", "tr", "bl", "br", "plate"] as const;

/**
 * The player's frame round a step card. The frames are drawn for the wide card, so the upright one is put together from
 * the frame's own corners at their own shape; only the plain rails between them are lengthened or shortened.
 */
function StepFrame({ picture, crest }: { picture: string; crest: boolean }) {
  const style = useMemo(() => ({ ["--step-frame" as string]: `url("${picture}")` }), [picture]);
  return (
    <span className="jzcard-step-frame jzcard-land-art" style={style} aria-hidden="true" data-card-frame="" data-crest={crest ? "" : undefined}>
      {STEP_FRAME_PIECES.map((piece) => (
        <i key={piece} data-piece={piece} />
      ))}
    </span>
  );
}

/**
 * A player standing on a podium step (24 Dec 2026, the signed winner reveal and match finish): their card art with the
 * avatar in the middle, their room colour along the top, their name under it ("(you)" on this phone's own). Joe, 25 Dec
 * 2026: their frame goes round it and their name wears its name colour (a player with neither keeps the signed card). It
 * fills its column; `height` is its height on a short phone, which a taller screen's styles may raise. `blank` is the "?" card
 * before the name drops: nobody's name, art or colour reaches it.
 */
export function StepCard({ player, height, edge, you = false, blank = false, landing = false }: { player: CardPlayer; height: number; edge?: string | undefined; you?: boolean; blank?: boolean; landing?: boolean }) {
  const { prefix, known, avatarHtml, tone } = useCardBits(player, "ps");
  const picture = !blank && player.kind === "card" && known.frame !== DEFAULT_FRAME ? framePicture(known.frame) : null;
  // The frame's own bars (card units), which the art, the avatar and the name keep inside.
  const bars = picture ? frameWindow(known.frame).join(" ") : "";
  // "(you)" gives way where the name would take a third line with it (the widest 16-character names).
  const own = you && player.kind !== "hidden" ? `${player.name} (you)` : null;
  const [tightFor, setTightFor] = useState<string | null>(null);
  const onLines = useCallback((n: 1 | 2 | 3) => {
    if (n === 3 && own) setTightFor(own);
  }, [own]);
  const style = useMemo(() => ({ ["--jzcard-u" as string]: "1px", ["--pc-u" as string]: "1px", ["--step-h" as string]: `${height}px`, ...(edge && !blank ? { ["--step-edge" as string]: edge } : {}), ...barVars(bars) }), [height, edge, blank, bars]);
  if (blank)
    return (
      <span className="jzcard jzcard-step" style={style} data-tone="neutral" data-card-size="mini" data-card-blank="" role="img" aria-label="Player card, not yet revealed" data-skin-off="">
        <span className="jzcard-step-mark" aria-hidden="true">?</span>
        <span className="jzcard-step-bar" aria-hidden="true" />
      </span>
    );
  const card = player.kind === "card";
  // Inside a frame the avatar keeps to the room the bars and a two-line name leave, so it is never cut.
  const size = picture ? "min(var(--step-av), var(--step-av-max))" : "var(--step-av)";
  const colour = card ? known.nameColour : null;
  const worn = colour ? NAME_COLOURS[colour] : undefined;
  return (
    <span
      className={`jzcard jzcard-step${landing ? " jzcard-landing" : ""}`}
      style={style}
      data-tone={card ? tone : "neutral"}
      data-card-size="mini"
      data-card-kind={player.kind}
      data-frame={card ? known.frame : undefined}
      data-framed={picture ? "" : undefined}
      data-card-art={card ? known.cardArt : undefined}
      data-card-height={height}
      role="img"
      aria-label={accessibleName(player)}
      data-skin-off=""
    >
      <span className="jzcard-step-window">
        {card ? (
          <span className="jzcard-land-art jzcard-step-art">
            <StepArt artId={known.cardArt} prefix={prefix} founder={playerNumberLabel(player.playerNumber ?? 0)} />
          </span>
        ) : null}
        <span className="jzcard-land-av">
          {player.kind === "hidden" ? <HiddenDisc size={size} /> : player.kind === "guest" ? <Initial name={player.name} colour={player.guestColour ?? 0} icon={player.guestIcon} size={size} /> : <Ring html={avatarHtml} size={size} />}
        </span>
      </span>
      <span className="jzcard-step-name jzcard-land-name" data-step-own={you ? "" : undefined}>
        {/* Keyed by the frame: a frame that arrives with the player's look narrows the name's room. */}
        <FitName key={bars} text={player.kind === "hidden" ? "Hidden player" : own && tightFor !== own ? own : player.name} onLines={onLines} min={10} twoLineMin={10} maxHeight={26} className={`jzcard-name${worn ? ` ${worn.className}` : ""}`} {...(worn && colour ? { style: nameStyleOnCard(colour), "data-name-colour": colour } : {})} data-card-name="" />
      </span>
      {picture ? <StepFrame picture={picture} crest={hasCrest(known.frame)} /> : null}
    </span>
  );
}

/* ---------------------------------------------------------------- the band */

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** The band's width, px, from which it shows the tier emblem. */
const BAND_EMBLEM_FROM = 180;
/**
 * The band's height (Joe, 4 Dec 2026: at 40 px the bands read as dark shadows, not card art). 60 px, chosen from 56–64:
 * the art keeps its top 26 px clear above the strip on every frame, and a room of 10 still fits a 667 px phone's
 * standings with the list scrolling as before.
 */
export const BAND_H = 60;
/** The strip along the band's bottom that holds the avatar, the name, "You" and the emblem. */
const BAND_STRIP = 30;

/** The band's own width, px, in steps of 4 (the art's crop follows it); measured before the first paint. */
function useBandWidth(fallback: number): [(el: HTMLSpanElement | null) => void, number] {
  const [width, setWidth] = useState(fallback);
  const [el, setEl] = useState<HTMLSpanElement | null>(null);
  useIsoLayoutEffect(() => {
    const win = el?.ownerDocument.defaultView;
    if (!el || !win) return;
    const read = () => {
      // The layout width (offsetWidth), not the drawn one: a scaled parent (the room TV's boards, 5 Dec 2026) must not
      // crop the art for a wider band than the band's own px. Without a layout engine, the drawn width as before.
      const raw = el.offsetWidth || el.getBoundingClientRect().width;
      // Not laid out (hidden, or no layout engine): keep the last width rather than read the band as narrow.
      if (raw < 1) return;
      const w = Math.max(40, Math.round(raw / 4) * 4);
      setWidth((old) => (old === w ? old : w));
    };
    read();
    const observer = typeof win.ResizeObserver === "function" ? new win.ResizeObserver(read) : null;
    observer?.observe(el);
    return () => observer?.disconnect();
  }, [el]);
  return [setEl, width];
}

/**
 * A player row's name area as a band of their card (Joe, 4 Dec 2026: the art people buy is seen by everyone): the card
 * art cut round its focus point to the band's own shape, the frame's metal as its edge, the avatar ringed in that metal,
 * the name in its name colour on a dark plate that ends just past the name (so it stays 4.5:1 and the art shows beside
 * and after it), the tier emblem at the far end. Scores and places sit outside the band. Guests and hidden players keep
 * the plain colour and initial (the chip), and so does `compact` (rooms of 11 and more). The name is never cut: it
 * shrinks to 10 px, then takes two lines.
 */
export function PlayerBand({
  player,
  label,
  height = BAND_H,
  compact = false,
  you = false,
  breaks = "anywhere",
  className,
}: {
  player: CardPlayer;
  /** The written name when it differs from the stored one. */
  label?: string | undefined;
  /** This player's own row: a "You" tag on the band (the chip leaves it to the row). */
  you?: boolean | undefined;
  /** 56–64 px (BAND_H); the art shows above the bottom strip. */
  height?: number;
  /** Rooms of 11 and more: the chip. */
  compact?: boolean;
  /** Where a two-line name may break (FitName `breaks`): the boards ask for natural breaks only (Joe, 5 Dec 2026). */
  breaks?: "anywhere" | "natural" | undefined;
  className?: string | undefined;
}) {
  const { prefix, known, avatar, avatarHtml, tone } = useCardBits(player, "pb");
  // Never shorter than 56 px: below that the art above the strip goes and the bands read as shadows (Joe, 4 Dec 2026).
  height = Math.max(56, Math.min(64, height));
  const [ref, width] = useBandWidth(260);
  const box = useMemo(() => ({ t: 0, r: 0, b: 0, l: 0, W: width, H: height }), [width, height]);
  const style = useMemo(() => ({ ["--jzcard-u" as string]: "1px", ["--pc-u" as string]: "1px", ["--jzcard-strip" as string]: `${BAND_STRIP}px`, height: `${height}px` }), [height]);
  const name = label ?? player.name;
  // A name too wide for two lines (the widest names in a lobby cell) takes the avatar's room; kept for this name and
  // height, so the refit with more room can't bring the avatar back and loop.
  // A narrow band (a lobby cell) leaves the emblem to the full card, so the name keeps its room. My own row's "You"
  // tag sits on the art above the strip (its top-right corner), so it takes none of the name's room.
  // With natural breaks (the boards), a name that would take two lines puts the tier emblem away first and is fitted
  // again at one line (Joe, 5 Dec 2026: shrink to 10 px before two lines; the boards' rule, the emblem goes first). Kept
  // for this name and height, so the refit can't bring the emblem back and loop.
  const [emblemOffFor, setEmblemOffFor] = useState<string | null>(null);
  const showEmblem = !!player.rank && width >= BAND_EMBLEM_FROM && emblemOffFor !== `${name}|${height}`;
  // The key holds the emblem too: once the band has measured itself and the emblem goes, the avatar comes back and the
  // name is fitted again.
  const fitKey = `${name}|${height}|${showEmblem ? 1 : 0}`;
  const [tightFor, setTightFor] = useState<string | null>(null);
  const onLines = useCallback((n: 1 | 2 | 3) => {
    if (n >= 2 && breaks === "natural" && showEmblem) return setEmblemOffFor(`${name}|${height}`);
    if (n === 3) setTightFor(fitKey);
  }, [fitKey, breaks, showEmblem, name, height]);
  if (player.kind !== "card" || compact) return <PlayerChip player={player} label={label} size={34} />;
  const emblem = showEmblem && player.rank ? <Emblem tier={player.rank.tier} width={22} /> : null;
  return (
    <span
      ref={ref}
      className={`jzcard-band${className ? ` ${className}` : ""}`}
      style={style}
      data-tone={tone}
      data-card-size="band"
      data-card-kind="card"
      data-frame={known.frame}
      data-card-art={known.cardArt}
      data-avatar={avatar.id}
      data-avatar-colour={avatar.colour}
      role="img"
      aria-label={accessibleName({ ...player, name })}
      data-skin-off=""
    >
      <ArtWindow artId={known.cardArt} prefix={prefix} founder={playerNumberLabel(player.playerNumber ?? 0)} box={box} />
      <span className="jzcard-band-row">
        {tightFor === fitKey ? null : <Ring html={avatarHtml} size={`${BAND_STRIP + 4}px`} />}
        <span className="jzcard-band-plate" data-fit-room="">
          <span className="jzcard-band-shade">
            <Name name={name} colour={known.nameColour} min={10} twoLineMin={10} maxHeight={BAND_STRIP - 2} roomOf="marked" onLines={onLines} marker="jz-name" breaks={breaks} />
          </span>
        </span>
        {you ? (
          <span className="jzcard-band-you" data-you-tag="">
            You
          </span>
        ) : null}
        {emblem}
      </span>
      <span className="jzcard-band-edge" data-card-frame="" />
    </span>
  );
}
