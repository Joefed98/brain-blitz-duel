/**
 * The room result card (stage 8 PR 6): "Beat Priya by 78" first, then place and total ("2nd of 6 · 963"), the room line,
 * the player card, the podium (the top three's totals and names on the podium art, medals above), and the round games.
 */
import { ordinal } from "@/lib/duel/ordinal";
import { ptsLabel } from "@/lib/duel/resultPresentation";

import { type CardAssets, type Ctx, type SharePlayer, drawArt, drawBrag, drawFrame, drawHeadline, drawPlayerCard, drawSub, drawTileRow, fmt, goldFill, INK, PODIUM_METAL as METAL, roundRect } from "./frame";

export interface RoomCardTop {
  place: number;
  name: string;
  total: number;
  /** Position points rooms: the placing points, drawn in the total's place. */
  points?: number;
}

export interface RoomCard {
  kind: "room";
  brag: string;
  player: SharePlayer | null;
  /** The sharer's place (ties share it), or null after leaving. */
  place: number | null;
  players: number;
  total: number;
  /** Position points rooms: the sharer's placing points, the big figure (the total then sits in the room line). */
  points?: number;
  /** "Room KQ7D · 6 rounds". */
  roomLine: string;
  top: RoomCardTop[];
  games: string[];
  foot: string;
}

export function roomHeadline(card: Pick<RoomCard, "place" | "players" | "total" | "points">): string {
  if (card.points !== undefined) return card.place ? `${ordinal(card.place)} of ${card.players} · ${ptsLabel(card.points)}` : ptsLabel(card.points);
  return card.place ? `${ordinal(card.place)} of ${card.players} · ${fmt(card.total)}` : `${fmt(card.total)} points`;
}

export function drawRoomCard(c: Ctx, card: RoomCard, assets: CardAssets = {}): void {
  drawFrame(c, card.foot);
  drawBrag(c, card.brag, 196);
  drawHeadline(c, 256, roomHeadline(card), null, 96);
  drawSub(c, card.roomLine, 370);
  drawPlayerCard(c, card.player, 450);
  // The podium: 2nd, 1st, 3rd, 280 wide, 1st raised.
  const cw = 280;
  [1, 0, 2].forEach((pi, col) => {
    const row = card.top.find((t) => t.place === pi + 1) ?? card.top[pi];
    if (!row) return;
    const x = 100 + col * 300;
    const y = 760 - [60, 24, 0][pi]!;
    const h = drawArt(c, assets.podium?.get(pi + 1), x, y, cw) || 0;
    const blockH = h || 160;
    if (!h) {
      roundRect(c, x, y, cw, blockH, 18);
      const metal = METAL[pi + 1];
      if (metal) {
        const g = c.createLinearGradient(0, y, 0, y + blockH);
        g.addColorStop(0, metal[0]);
        g.addColorStop(1, metal[1]);
        c.fillStyle = g;
      } else c.fillStyle = goldFill(c, x, y, cw, blockH);
      c.fill();
    }
    c.save();
    c.fillStyle = INK;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `800 ${Math.round(blockH * 0.35)}px "Archivo", system-ui, sans-serif`;
    c.fillText(fmt(row.points ?? row.total), x + cw * 0.43, y + blockH * 0.34, cw * 0.60);
    c.font = `700 ${Math.round(blockH * 0.20)}px "Archivo", system-ui, sans-serif`;
    c.fillText(row.name, x + cw * 0.43, y + blockH * 0.61, cw * 0.60);
    c.restore();
    const medal = assets.medals?.get(pi + 1);
    if (medal) drawArt(c, medal, x + cw / 2 - 40, y - 100, 80);
  });
  drawTileRow(c, card.games, 1010, assets.icons, 110);
}
