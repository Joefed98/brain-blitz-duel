/**
 * The share cards' art, loaded on the phone before a card is drawn (stage 8 PR 6): the round games' tiles (GameIcon's
 * pictures), the approved medal art and podium renders for the room card, the gold trophy for the series card, and the
 * rating tier's emblem for the weekly card. Anything that fails to load is left out (the card draws its fallback).
 */
import { gameIconImages } from "@/components/share/gameIconImages";
import { podiumRender } from "@/design/art/podiumArt";
import { emblemRender } from "@/design/art/rewardArt";
import { MEDAL_BOX, TROPHY_BOX, defs, medal, resolved, svgDocument, trophy, type MedalMetal } from "@/design/art/markup";
import type { PuzzleType } from "@/lib/duel/types";

import type { ShareCard } from "./index";
import type { CardAssets, Img } from "./frame";

async function image(src: string, w?: number, h?: number): Promise<Img> {
  if (typeof Image === "undefined") return null;
  const img = w && h ? new Image(w, h) : new Image();
  img.src = src;
  try {
    await img.decode();
    return img;
  } catch {
    return null;
  }
}

/** One piece of the approved art (src/design/art/markup.ts) as an image, the tokens read from the page. */
function artImage(box: { x: number; y: number; w: number; h: number }, w: number, inside: string): Promise<Img> {
  if (typeof document === "undefined") return Promise.resolve(null);
  const style = getComputedStyle(document.documentElement);
  const h = Math.round((w * box.h) / box.w);
  const svg = resolved(svgDocument(box, w, h, inside), (name) => style.getPropertyValue(name));
  return image(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, w, h);
}

const METALS: [number, MedalMetal][] = [
  [1, "gold"],
  [2, "silver"],
  [3, "bronze"],
];

export async function loadCardArt(card: ShareCard): Promise<CardAssets> {
  const out: { -readonly [K in keyof CardAssets]: CardAssets[K] } = {};
  const games = card.kind === "challenge" || card.kind === "room" ? card.games : card.kind === "back" ? (card.games ?? []) : [];
  const jobs: Promise<void>[] = [];
  if (games.length)
    jobs.push(
      gameIconImages(games as PuzzleType[]).then(
        (icons) => void (out.icons = icons),
        () => undefined,
      ),
    );
  if (card.kind === "room") {
    const medals = new Map<number, Img>();
    const podium = new Map<number, Img>();
    out.medals = medals;
    out.podium = podium;
    for (const [place, metal] of METALS) {
      jobs.push(artImage(MEDAL_BOX, 160, defs("m") + medal("m", metal)).then((img) => void medals.set(place, img)));
      const render = podiumRender(place);
      if (render) jobs.push(image(render.href).then((img) => void podium.set(place, img)));
    }
  }
  if (card.kind === "series") jobs.push(artImage(TROPHY_BOX.gold, 460, defs("t") + trophy("t", "gold", 2)).then((img) => void (out.trophy = img)));
  if (card.kind === "weekly" && card.tier) {
    const src = emblemRender(card.tier);
    if (src) jobs.push(image(src).then((img) => void (out.emblem = img)));
  }
  await Promise.all(jobs);
  return out;
}
