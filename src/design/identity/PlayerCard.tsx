/**
 * The player card (wave 2, session A2): one component, used everywhere a card shows (Profile, Customise's preview,
 * later the Shop's previews and other players' cards through getPublicCard).
 *
 * Built from the approved item sources (docs/art/wave-2/items, cut into playerCardArt.data.ts by
 * scripts/player-card-art.ts): the card art and the frame drawn in one svg exactly as the sources draw them, the
 * avatar from docs/art/avatars in the player's colour, the name in its name colour. The sample player on the art
 * (SkyRacer, Logician, Storm II, 2,046) is not part of any item.
 *
 * Card rules (docs/art/wave-2/README.md): the tier and rating always sit in a dark pill: once a player has placed in
 * rated play (wave 3, `rank`) the tier and division in the tier's colour and the rating in bold white even-width
 * digits; before placement the player number, "#0001", or "Guest"; every name colour keeps a dark edge (the
 * sources' own shadows and strokes); nothing decorative sits over scores or places (the card is never drawn in
 * standings). Legendaries, the Neon Circuit frame, Founding and Top 500 animate; every motion stops under
 * prefers-reduced-motion (the sources' own rules, scoped to `.pcard`).
 *
 * The card scales to its width (card units: `--pc-u`, one source pixel), 300 × 112 at 300 px wide.
 */
import { useEffect, useId, useLayoutEffect, useMemo, useRef } from "react";

import { useArtRest } from "./artRest";

import { useFitName } from "./fitName";

import { Emblem, type Tier } from "@/design/art";
import { badgeRender, top500EmblemUrl } from "@/design/art/rewardArt";
import { PLAYER_COLOURS } from "@/lib/duel/playerLook";
import { FitText } from "@/components/app/FitText";
import { ratingText, tierColour, type RankView } from "@/lib/rated/tierDisplay";

import { avatarKey, avatarMarkup, DEFAULT_AVATAR } from "./avatars";
import { ensureCosmeticStyles, hasCosmetics, type AvatarCosmetics } from "./cosmetics";
import { CARD_ARTS, CARD_CHROME_CSS, CARD_MOTION_CSS, FRAMES, NAME_COLOURS } from "./liveArt";

export const DEFAULT_CARD_ART = "card-art.joulz-navy";
export const DEFAULT_FRAME = "frame.plain";

export interface CardLook {
  cardArt: string | null;
  frame: string | null;
  nameColour: string | null;
  avatar: ({ id: string; colour: number; gem: string | null } & AvatarCosmetics) | null;
}

const NO_BADGES: readonly string[] = [];

export const DEFAULT_LOOK: CardLook = { cardArt: DEFAULT_CARD_ART, frame: DEFAULT_FRAME, nameColour: null, avatar: null };

/* One <style> for every card on the page (the chrome and the items' motion), added once. */
const STYLE_ID = "jz-player-card-css";
export function ensureCardStyles(): void {
  if (typeof document === "undefined" || document.getElementById(STYLE_ID)) return;
  const el = document.createElement("style");
  el.id = STYLE_ID;
  el.textContent = `${CARD_CHROME_CSS}\n${CARD_MOTION_CSS}`;
  document.head.appendChild(el);
}

/** "#0042" (four digits at least). */
export function playerNumberLabel(n: number): string {
  return `#${String(Math.max(0, Math.floor(n))).padStart(4, "0")}`;
}

/** Fills a piece's id prefix (and the Founding frame's number) for one card. */
export function fill(markup: string, prefix: string, founder: string): string {
  return markup.replaceAll("{{p}}", prefix).replaceAll("{{founder}}", founder);
}

/** The smallest a card's name is drawn before it takes a second line (Joe, 4 Dec 2026: no name is ever cut with "…"). */
export const CARD_NAME_MIN_PX = 10;

/**
 * Fits the full card's name to its box: as drawn when it fits; else a half pixel smaller at a time down to
 * CARD_NAME_MIN_PX; else that size on two lines. Measured before paint and again when the card's box changes size
 * (the card scales with its width). Nothing changes in the DOM while the name fits, or on a re-render.
 */
function useFitCardName(name: string) {
  const ref = useRef<HTMLSpanElement | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof window === "undefined") return;
    const fit = () => {
      if (el.style.fontSize || el.style.whiteSpace) {
        el.style.fontSize = "";
        el.style.whiteSpace = "";
        el.style.overflowWrap = "";
      }
      if (el.scrollWidth <= el.clientWidth + 0.5) return;
      let size = parseFloat(getComputedStyle(el).fontSize) || 18;
      while (size > CARD_NAME_MIN_PX && el.scrollWidth > el.clientWidth + 0.5) {
        size = Math.max(CARD_NAME_MIN_PX, size - 0.5);
        el.style.fontSize = `${size}px`;
      }
      if (el.scrollWidth > el.clientWidth + 0.5) {
        el.style.whiteSpace = "normal";
        el.style.overflowWrap = "anywhere";
      }
    };
    fit();
    const box = el.parentElement;
    if (!box || typeof ResizeObserver === "undefined") return;
    let width = box.clientWidth;
    const observer = new ResizeObserver(() => {
      if (box.clientWidth === width) return;
      width = box.clientWidth;
      fit();
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, [name]);
  return ref;
}

/** Whether every piece of a look has art here (an unknown id draws the default, never nothing). */
export function knownLook(look: CardLook): { cardArt: string; frame: string; nameColour: string | null } {
  return {
    cardArt: look.cardArt && CARD_ARTS[look.cardArt] ? look.cardArt : DEFAULT_CARD_ART,
    frame: look.frame && FRAMES[look.frame] ? look.frame : DEFAULT_FRAME,
    nameColour: look.nameColour && NAME_COLOURS[look.nameColour] ? look.nameColour : null,
  };
}

/** No box: the fit stays off (useFitName with a box that is never set). */
const NO_BOX = { current: null };

export function PlayerCard({
  look,
  name,
  playerNumber,
  guest = false,
  guestColour = 0,
  title = null,
  badges = NO_BADGES,
  rank = null,
  label,
  className,
  fitName = false,
  liveArt = false,
}: {
  look: CardLook;
  name: string;
  /** The card art's light loops (Shop's try-on, Customise); elsewhere it plays a pass, then rests (artRest.ts). */
  liveArt?: boolean;
  /** The account's player number (the pill until wave 3), or null. */
  playerNumber: number | null;
  /**
   * A guest's card: "Guest" in the pill and, in the avatar's place, their colour and initial (guests keep the room
   * badge's look; avatars come with an account). `guestColour` is the room look's colour index.
   */
  guest?: boolean;
  guestColour?: number;
  /** The title under the name (C2: the equipped title's name, Rookie by default); null draws none. */
  title?: string | null;
  /** Up to three badges on the card (C2: their slugs, in order); drawn bottom right from docs/art/badges. */
  badges?: readonly string[] | undefined;
  /**
   * The player's rated standing once placed (wave 3): the pill then shows the tier and division in the tier colour and
   * the rating. Null (before placement, or no rated play): the player number as before. Never for a guest.
   */
  rank?: Pick<RankView, "tier" | "label" | "rating"> | null;
  /** The card's accessible name (defaults to "{name}'s card"). */
  label?: string | undefined;
  className?: string;
  /**
   * The name drawn whole at any length (useFitName: its font cut just enough to fit, never "…"; King of the Hill's
   * king's card, Joe's rule of 4 Dec 2026). Off: the name exactly as before.
   */
  fitName?: boolean;
}) {
  ensureCardStyles();
  const nameBox = useRef<HTMLSpanElement>(null);
  const nameText = useRef<HTMLSpanElement>(null);
  useFitName(fitName ? nameBox : NO_BOX, nameText, fitName ? name : null);
  const nameInner = fitName ? (
    <span ref={nameText} data-fit-text="">
      {name}
    </span>
  ) : (
    name
  );
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const prefix = `pc${id}-`;
  const known = knownLook(look);
  const founder = playerNumberLabel(playerNumber ?? 0);
  // One { __html } object per markup (CLAUDE.md working rule 6): rebuilt only when the look changes.
  const svgHtml = useMemo(
    () => ({ __html: fill(CARD_ARTS[known.cardArt]!, `${prefix}a-`, founder) + fill(FRAMES[known.frame]!.markup, `${prefix}f-`, founder) }),
    [known.cardArt, known.frame, prefix, founder],
  );
  const avatar = look.avatar ?? DEFAULT_AVATAR;
  const avatarHtml = useMemo(() => ({ __html: avatarMarkup(avatar, `${prefix}v-`) }), [avatarKey(avatar), prefix]); // eslint-disable-line react-hooks/exhaustive-deps
  // Wave 2 E2: an avatar wearing a finish, accessory or special edition (its motion scoped to .jzc).
  const dressed = !guest && hasCosmetics(avatar);
  if (dressed) ensureCosmeticStyles();
  const nameStyle = known.nameColour ? NAME_COLOURS[known.nameColour]! : null;
  const nameRef = useFitCardName(name);
  const ranked = !guest && rank ? rank : null;
  const pill = guest ? "Guest" : playerNumber && playerNumber > 0 ? playerNumberLabel(playerNumber) : null;
  const artRef = useRef<SVGSVGElement>(null);
  useArtRest(artRef, liveArt);
  return (
    <div
      role="img"
      aria-label={label ?? `${name}’s card`}
      data-player-card=""
      data-card-art={known.cardArt}
      data-frame={known.frame}
      data-name-colour={known.nameColour ?? "plain"}
      data-avatar={guest ? "initial" : avatar.id}
      className={`pcard${className ? ` ${className}` : ""}`}
    >
      <div className="pcard-in" aria-hidden="true">
        <svg
          ref={artRef}
          className="pcard-svg"
          viewBox="0 0 300 112"
          preserveAspectRatio="none"
          style={FRAMES[known.frame]!.style}
          dangerouslySetInnerHTML={svgHtml}
        />
        <div className="pcard-row">
          {guest ? (
            <span
              className="pcard-av pcard-initial"
              data-card-initial=""
              style={{ ["--pc-badge" as string]: `var(--jz-player-${PLAYER_COLOURS[guestColour] ? guestColour : 0})` }}
            >
              {(Array.from(name.trim())[0] ?? "?").toLocaleUpperCase()}
            </span>
          ) : (
            <span className={dressed ? "pcard-av jzc" : "pcard-av"} dangerouslySetInnerHTML={avatarHtml} />
          )}
          <span className="pcard-text">
            {nameStyle ? (
              <span
                ref={fitName ? nameBox : nameRef}
                data-card-name=""
                data-fit-name={fitName ? "" : undefined}
                className={`pcard-name ${nameStyle.className}`}
                style={nameStyle.style}
              >
                {nameInner}
              </span>
            ) : (
              <span ref={fitName ? nameBox : nameRef} data-card-name="" data-fit-name={fitName ? "" : undefined} data-plain="" className="pcard-name">
                {nameInner}
              </span>
            )}
            {title ? (
              <span data-card-title="" className="pcard-title">
                {title}
              </span>
            ) : null}
            {ranked ? (
              <span data-card-pill="" data-card-rank={ranked.tier} className="pcard-pill">
                <span className="pcard-pill-label" style={{ color: tierColour(ranked.tier) }}>
                  {ranked.label}
                </span>
                <span className="pcard-pill-value">{ratingText(ranked.rating)}</span>
              </span>
            ) : pill ? (
              <span data-card-pill="" className="pcard-pill">
                <span className="pcard-pill-value">{pill}</span>
              </span>
            ) : null}
          </span>
        </div>
        {badges.length ? (
          <span className="pcard-badges" data-card-badges={badges.join(" ")}>
            {badges.slice(0, 3).map((slug) => (
              <img key={slug} src={badgeRender(slug) ?? `/art/badges/${slug}.svg`} alt="" data-card-badge={slug} draggable={false} />
            ))}
          </span>
        ) : null}
      </div>
    </div>
  );
}

/**
 * One piece of a card on its own (Customise's tiles): a card art, or a frame over the Joulz Navy card art, with no
 * avatar or name, at the tile's width.
 */
export function CardPiece({ id, liveArt = false }: { id: string; /** The art's light loops (Customise); elsewhere a pass, then rest. */ liveArt?: boolean }) {
  ensureCardStyles();
  const prefix = `pp${useId().replace(/[^a-zA-Z0-9_-]/g, "")}-`;
  const frame = FRAMES[id];
  const n = playerNumberLabel(0);
  const html = useMemo(
    () => ({
      __html: frame
        ? fill(CARD_ARTS[DEFAULT_CARD_ART]!, `${prefix}a-`, n) + fill(frame.markup, `${prefix}f-`, n)
        : fill(CARD_ARTS[id] ?? CARD_ARTS[DEFAULT_CARD_ART]!, `${prefix}a-`, n) + fill(FRAMES[DEFAULT_FRAME]!.markup, `${prefix}f-`, n),
    }),
    [id, prefix, frame, n],
  );
  const artRef = useRef<SVGSVGElement>(null);
  useArtRest(artRef, liveArt);
  return (
    <span className="pcard cz-item-preview" aria-hidden="true" data-piece={id}>
      <svg ref={artRef} className="pcard-svg" viewBox="0 0 300 112" preserveAspectRatio="none" style={frame?.style} dangerouslySetInnerHTML={html} />
    </span>
  );
}

/** A name tile draws the name at the card's own size (one card unit = 1 px), whatever the tile's width. */
const NAME_PIECE_UNITS = { ["--pc-u" as string]: "0.85px" } as const;

/** A name colour on its own (Customise's tiles): the player's name drawn in it, on the card's dark. */
export function NamePiece({ id, name }: { id: string | null; name: string }) {
  ensureCardStyles();
  const style = id ? NAME_COLOURS[id] : undefined;
  return (
    <span className="pcard cz-name-preview" aria-hidden="true" data-piece={id ?? "plain"}>
      <span className="pcard-in" style={NAME_PIECE_UNITS}>
        <span className="pcard-row">
          {style ? (
            <span className={`pcard-name ${style.className}`} style={style.style}>
              {name}
            </span>
          ) : (
            <span data-plain="" className="pcard-name">
              {name}
            </span>
          )}
        </span>
      </span>
    </span>
  );
}

/**
 * A player's card as a small square (lists: Friends, requests, search; Joe, 11 Nov 2026: a player's card, avatar and
 * frame show wherever they appear). The two ends of their card (card art and frame, the left 56 and right 56 card
 * units of the same sources, side by side, so the frame closes round the tile) with their avatar in the middle, in
 * its colour. No name, title or badges (the row writes the name). `size` is the tile's side in px.
 */
export function MiniCard({ look, size = 48, label }: { look: CardLook; size?: number; label?: string }) {
  ensureCardStyles();
  const prefix = `pm${useId().replace(/[^a-zA-Z0-9_-]/g, "")}-`;
  const known = knownLook(look);
  const n = playerNumberLabel(0);
  const art = CARD_ARTS[known.cardArt]!;
  const frame = FRAMES[known.frame]!;
  // One { __html } object per markup (CLAUDE.md working rule 6).
  const ends = useMemo(
    () => ({
      __html:
        `<svg x="0" y="0" width="56" height="112" viewBox="0 0 56 112" preserveAspectRatio="none">` +
        fill(art, `${prefix}la-`, n) +
        fill(frame.markup, `${prefix}lf-`, n) +
        `</svg><svg x="56" y="0" width="56" height="112" viewBox="244 0 56 112" preserveAspectRatio="none">` +
        fill(art, `${prefix}ra-`, n) +
        fill(frame.markup, `${prefix}rf-`, n) +
        `</svg>`,
    }),
    [art, frame, prefix, n],
  );
  const avatar = look.avatar ?? DEFAULT_AVATAR;
  const avatarHtml = useMemo(() => ({ __html: avatarMarkup(avatar, `${prefix}v-`, "inside") }), [avatarKey(avatar), prefix]); // eslint-disable-line react-hooks/exhaustive-deps
  const box = useMemo(() => ({ width: `${size}px`, height: `${size}px` }), [size]);
  const artRef = useRef<SVGSVGElement>(null);
  useArtRest(artRef);
  return (
    <span
      className="pcard pcard-mini"
      style={box}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-mini-card=""
      data-card-art={known.cardArt}
      data-frame={known.frame}
      data-avatar={avatar.id}
      data-avatar-colour={avatar.colour}
    >
      <svg ref={artRef} className="pcard-svg" viewBox="0 0 112 112" preserveAspectRatio="none" style={frame.style} dangerouslySetInnerHTML={ends} />
      <span className="pcard-mini-av" dangerouslySetInnerHTML={avatarHtml} />
    </span>
  );
}

/** The strip draws the card's own pieces at a fixed unit, so the name reads at ~15 px whatever the strip's width. */
const STRIP_UNITS = { ["--pc-u" as string]: "0.85px" } as const;

/**
 * A player's nameplate strip (Joe's rule, 11 Nov 2026: a player's card, avatar and frame show wherever they appear): the
 * player card's art and frame across a 44 px strip, the avatar and the username in its name colour. It sits in a list
 * row's name area only; places, scores and times stay outside it on the plain row. No title, pill or badges.
 */
export function CardStrip({
  look,
  name,
  label,
  playerNumber = null,
  tier = null,
  badges = NO_BADGES,
  fitName = false,
}: {
  look: CardLook;
  name: string;
  label?: string;
  /** For the Founding frame's number. */
  playerNumber?: number | null;
  /** W3a's shown tier id ("volt", "top500"…): its emblem after the name. */
  tier?: string | null;
  /** C2's badges on the card (up to three slugs). */
  badges?: readonly string[];
  /**
   * The name drawn whole, never "…" (Joe's rule, 4 Dec 2026; the boards' rows): once the badges and the tier emblem
   * have made room (useStripBadgeFit, which runs first), the name shrinks to fit, then takes two lines (useFitName).
   */
  fitName?: boolean;
}) {
  ensureCardStyles();
  const prefix = `ps${useId().replace(/[^a-zA-Z0-9_-]/g, "")}-`;
  const known = knownLook(look);
  const founder = playerNumberLabel(playerNumber ?? 0);
  // One { __html } object per markup (CLAUDE.md working rule 6).
  const svgHtml = useMemo(
    () => ({ __html: fill(CARD_ARTS[known.cardArt]!, `${prefix}a-`, founder) + fill(FRAMES[known.frame]!.markup, `${prefix}f-`, founder) }),
    [known.cardArt, known.frame, prefix, founder],
  );
  const avatar = look.avatar ?? DEFAULT_AVATAR;
  const avatarHtml = useMemo(() => ({ __html: avatarMarkup(avatar, `${prefix}v-`, "inside") }), [avatarKey(avatar), prefix]); // eslint-disable-line react-hooks/exhaustive-deps
  const nameStyle = known.nameColour ? NAME_COLOURS[known.nameColour]! : null;
  const rowRef = useRef<HTMLSpanElement>(null);
  const fitKey = `${name}|${tier ?? ""}|${badges.slice(0, 3).join(" ")}`;
  useStripBadgeFit(rowRef, fitKey);
  const nameBox = useRef<HTMLSpanElement>(null);
  const nameText = useRef<HTMLSpanElement>(null);
  useFitName(fitName ? nameBox : NO_BOX, nameText, fitName ? fitKey : null);
  const artRef = useRef<SVGSVGElement>(null);
  useArtRest(artRef);
  // With fitName the name is a box and its text (the hook measures both); without it, the markup is as before.
  const nameInner = fitName ? (
    <span ref={nameText} data-fit-text="">
      {name}
    </span>
  ) : (
    name
  );
  const nameAttrs = fitName ? { ref: nameBox, "data-fit-name": "" } : { "data-ellipsis": "" };
  return (
    <span
      role="img"
      aria-label={label ?? name}
      data-card-strip=""
      data-card-art={known.cardArt}
      data-frame={known.frame}
      data-name-colour={known.nameColour ?? "plain"}
      data-avatar={avatar.id}
      // The card's approved art (A2's items, judged against their pictures by identity-motion-check) is cosmetic art,
      // not the page skin, as a game's own art is: data-skin-off.
      data-skin-off=""
      className="pcard pcard-strip"
    >
      <span className="pcard-in" style={STRIP_UNITS} aria-hidden="true">
        <svg ref={artRef} className="pcard-svg" viewBox="0 0 300 112" preserveAspectRatio="none" style={FRAMES[known.frame]!.style} dangerouslySetInnerHTML={svgHtml} />
        <span className="pcard-row" ref={rowRef}>
          <span className="pcard-av" dangerouslySetInnerHTML={avatarHtml} />
          {nameStyle ? (
            <span data-card-name="" {...nameAttrs} className={`pcard-name ${nameStyle.className}`} style={nameStyle.style}>
              {nameInner}
            </span>
          ) : (
            <span data-card-name="" {...nameAttrs} data-plain="" className="pcard-name">
              {nameInner}
            </span>
          )}
          {tier ? <StripTier tier={tier} /> : null}
          {badges.length ? (
            <span className="pcard-strip-badges" data-card-badges={badges.slice(0, 3).join(" ")}>
              {badges.slice(0, 3).map((slug) => (
                <img key={slug} src={badgeRender(slug) ?? `/art/badges/${slug}.svg`} alt="" data-card-badge={slug} draggable={false} />
              ))}
            </span>
          ) : null}
        </span>
      </span>
    </span>
  );
}

const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * On a tight row the name comes first (Joe, 4 Dec 2026, Stage 7 PR 2): the strip's badges stay inside the nameplate and
 * drop, last first, while the name is cut short or the row runs past its strip; then the tier emblem. Measured before paint and again when the
 * strip's width changes; what drops is only hidden (`hidden`), so `data-card-badges` still names every badge.
 * Where nothing is laid out (the server, happy-dom) every badge stays.
 */
function useStripBadgeFit(rowRef: { current: HTMLSpanElement | null }, key: string) {
  useBeforePaint(() => {
    const row = rowRef.current;
    if (!row) return;
    const fit = () => {
      const badges = [...row.querySelectorAll<HTMLElement>("[data-card-badge]")];
      if (badges.length === 0 && !row.querySelector(".pcard-strip-tier")) return;
      const box = row.querySelector<HTMLElement>(".pcard-strip-badges");
      if (box) box.hidden = false;
      for (const b of badges) b.hidden = false;
      const name = row.querySelector<HTMLElement>("[data-card-name]");
      const tight = () =>
        (name !== null && name.scrollWidth > name.clientWidth + 1) || row.scrollWidth > row.clientWidth + 1;
      for (let i = badges.length - 1; i >= 0 && tight(); i -= 1) badges[i]!.hidden = true;
      if (box) box.hidden = badges.every((b) => b.hidden);
      // Then the tier emblem, the last thing beside the name.
      const tier = row.querySelector<HTMLElement>(".pcard-strip-tier");
      if (tier) {
        tier.hidden = false;
        if (tight()) tier.hidden = true;
      }
    };
    fit();
    // The name's own width changes once its font has loaded.
    let live = true;
    document.fonts?.ready.then(() => live && fit(), () => undefined);
    if (typeof ResizeObserver === "undefined") return () => void (live = false);
    let width = row.clientWidth;
    const watch = new ResizeObserver(() => {
      if (row.clientWidth === width) return;
      width = row.clientWidth;
      fit();
    });
    watch.observe(row);
    return () => {
      live = false;
      watch.disconnect();
    };
  }, [key]);
}

const STRIP_TIERS: readonly Tier[] = ["spark", "charge", "volt", "surge", "storm", "lightning"];

/** A tier's emblem at nameplate size (the Top 500's own emblem, mockup 03's art, for the Top 500). */
function StripTier({ tier }: { tier: string }) {
  if (tier === "top500")
    return <img className="pcard-strip-tier" data-card-tier="top500" src={top500EmblemUrl()} alt="" width={16} height={20} draggable={false} />;
  if (!(STRIP_TIERS as readonly string[]).includes(tier)) return null;
  return (
    <span className="pcard-strip-tier" data-card-tier={tier}>
      <Emblem tier={tier as Tier} size={18} marker={false} />
    </span>
  );
}
