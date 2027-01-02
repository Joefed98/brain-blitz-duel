/** Trio's table for a whole room: twelve tiles that stay, this player's picks, whose trio is whose, and the sounds of what happens. */
import { trioLiveSounds } from "@/lib/fx/gameSounds";
import { clamp01 } from "@/lib/arcade/joulzArt.renderer";
import { LEVELS } from "@/lib/levels/levels";
import { drawLock } from "../common/table.renderer";
import type { PartyState } from "../party/party";
import { NEWS_TICKS, type PartyLook, type PartySpot, type PartyTable, type Size } from "../party/spec";
import { trioWays } from "./deal";
import { TRIO_ROOM_CLAIM, TRIO_ROOM_TUNING as T, type TrioRoomDeal } from "./room";
import { drawHollow, drawTile, paintFelt, trioBox, trioLayout, trioPlaceAt } from "./table.renderer";

type S = PartyState<TrioRoomDeal>;
const YOU = "#22E4FF";
const THEM = "#FF8657";
const PICK = "#ffae35";

export class TrioRoomTable implements PartyTable<TrioRoomDeal> {
  private look: PartyLook<TrioRoomDeal> | null = null;
  private was: S | null = null;
  private picks: number[] = [];
  private readonly sounds: ReturnType<typeof trioLiveSounds> | null;
  constructor(sounds: boolean) {
    this.sounds = sounds ? trioLiveSounds() : null;
  }
  forget(): void {
    this.was = null;
    this.picks = [];
  }
  see(look: PartyLook<TrioRoomDeal>, _at: number): void {
    const { now, me } = look;
    const { was, sounds } = this;
    const [p, q] = [now.players[me], was?.players[me]];
    if (sounds && was && now.tick >= was.tick && now.tick - was.tick < 30) {
      if (now.n === was.n && now.takes.length > was.takes.length) {
        const mine = now.takes.slice(was.takes.length).some((t) => t.seats.includes(me));
        sounds.take(mine, mine && now.takes.length === 1);
      }
      if (p && q && p.wrong !== q.wrong) sounds.wrong();
      if (p && q && p.late !== q.late) sounds.late();
      if (now.n !== was.n) sounds.laid();
    }
    if (was && (now.n !== was.n || now.turn || (p && (p.got >= 0 || p.locked > now.tick)))) this.picks = [];
    this.was = now;
    this.look = look;
  }
  draw(c: CanvasRenderingContext2D, size: Size): void {
    paintFelt(c, size);
    const look = this.look;
    if (!look) return;
    const { now: s, time, waiting, still, me } = look;
    const L = trioLayout(size);
    const easy = trioWays(LEVELS[s.level]!) === 3;
    const mine = s.players[me];
    const shown = !waiting && time >= s.from;
    const lockLeft = look.as === "player" && mine && mine.misses < T.misses ? ((mine.locked - time) * 1000) / 60 : 0;
    const wrong = look.as === "player" && mine && mine.misses && time - mine.wrong < T.lock ? mine.said : [];
    const late = look.as === "player" && mine && mine.late >= s.from && mine.late && time - mine.late < 50 ? mine.said : [];
    const news = s.takes.filter((t) => time >= t.t && time - t.t < NEWS_TICKS);
    const gone = s.turn && !still ? clamp01((time - s.turn + 18) / 18) : 0;
    // Once the deal is over, a trio nobody took is shown.
    const missed = s.turn && s.takes.length < s.answers ? s.c.trios.find((_, i) => !s.taken[i]) : undefined;
    s.c.table.forEach((tile, i) => {
      const { x, y } = trioBox(L, i);
      drawHollow(c, x, y, L.w, L.h);
      if (!shown) return;
      const picked = this.picks.includes(tile);
      const on = still ? 1 : clamp01((time - s.from - i * 1.5) / 12);
      const taken = news.filter((t) => s.c.trios[t.answer]!.includes(tile)).at(-1);
      const ring = picked ? PICK : wrong.includes(tile) ? "#e0263c" : taken ? (taken.seats.includes(me) ? YOU : THEM) : late.includes(tile) ? "#8fb3a8" : missed?.includes(tile) ? "#FFFFFF" : null;
      drawTile(c, tile, x, y, L.w, L.h, easy, { in: on, a: 1 - gone, ring, lift: picked ? 3 : 0 });
    });
    if (lockLeft > 0) drawLock(c, size, { x: size.width / 2, y: size.height / 2, r: 110 }, lockLeft, (T.lock * 1000) / 60);
  }
  tap(x: number, y: number, size: Size): readonly [number, readonly number[]] | null {
    const look = this.look;
    if (!look) return null;
    const { now: s, me } = look;
    const mine = s.players[me];
    const tile = s.c.table[trioPlaceAt(size, x, y)];
    if (tile === undefined || !mine || mine.got >= 0 || mine.misses >= T.misses || s.turn || s.tick < s.from || mine.locked > s.tick) return null;
    if (this.picks.includes(tile)) {
      this.picks = this.picks.filter((c) => c !== tile);
      return null;
    }
    this.picks = [...this.picks, tile];
    if (this.picks.length < 3) {
      this.sounds?.pick();
      return null;
    }
    const claim = this.picks;
    this.picks = [];
    return [TRIO_ROOM_CLAIM, [...claim, s.n]];
  }
}
/** The taker's face over a trio as it goes, and then a small one on each of its tiles. */
export function trioSpots(s: S, time: number, size: Size): PartySpot[] {
  const L = trioLayout(size);
  const on = new Map<number, number>();
  const face = Math.min(20, Math.round(L.w / 5));
  return [...s.takes].sort((a, b) => a.t - b.t).flatMap((t): PartySpot[] => {
    if (time < t.t) return [];
    const places = s.c.trios[t.answer]!.map((tile) => s.c.table.indexOf(tile));
    const marks = places.map((i): PartySpot => {
      const k = on.get(i) ?? 0;
      on.set(i, k + 1);
      const { x, y } = trioBox(L, i);
      return { key: `${s.n}:${t.answer}:${i}`, seats: t.seats.slice(0, 1), x: Math.round(x + 5 + face / 2 + k * (face + 4)), y: Math.round(y + L.h - 5 - face / 2), size: face, points: null };
    });
    if (time - t.t >= NEWS_TICKS) return marks;
    const at = places.map((i) => trioBox(L, i));
    const x = at.reduce((n, p) => n + p.x, 0) / 3 + L.w / 2;
    const y = at.reduce((n, p) => n + p.y, 0) / 3 + L.h / 2;
    return [...marks, { key: `${s.n}:${t.answer}`, seats: t.seats, x: Math.round(Math.max(76, Math.min(size.width - 76, x))), y: Math.round(y), size: 38, points: t.points }];
  });
}
