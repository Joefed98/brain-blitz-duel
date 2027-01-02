/** Common Ground's table for a whole room: the cards as they lie, a tap on a picture, and the sounds of what happens. */
import { commonLiveSounds } from "@/lib/fx/gameSounds";
import { clamp01, easeOut } from "@/lib/arcade/joulzArt.renderer";
import type { PartyState } from "../party/party";
import type { PartyLook, PartySpot, PartyTable, Size } from "../party/spec";
import { NEWS_TICKS } from "../party/spec";
import { cgCardOf } from "./game";
import { loadGroundPictures } from "./pictures";
import { COMMON_ROOM_TAP, COMMON_ROOM_TUNING as T, type CommonRoomDeal } from "./room";
import { cardLook, groundLook } from "./table";
import { commonLayout, drawCard, drawLock, paintCloth, pictureAt, placesOf } from "./table.renderer";

type S = PartyState<CommonRoomDeal>;
const YOU = "#22E4FF";
const THEM = "#FF8657";

/** The place a card was in when it was taken: the cards are dealt to the places in order, so it is the place the next one came to. */
export function placeWas({ c, answers, takes }: S, card: number): number {
  const at = c.places.findIndex((p) => p.card === card);
  if (at >= 0) return at;
  // Replayed: the first three lie in order, and each later card takes the place of the one that went for it.
  const places = [0, 1, 2].map((k) => (k < answers ? k : -1));
  let next = 3;
  for (const t of [...takes].sort((a, b) => a.t - b.t)) {
    const k = places.indexOf(t.answer);
    if (t.answer === card) return Math.max(0, k);
    if (k >= 0) places[k] = next < c.ground.cards.length ? next++ : -1;
  }
  return 0;
}

export class CommonRoomTable implements PartyTable<CommonRoomDeal> {
  private look: PartyLook<CommonRoomDeal> | null = null;
  private was: S | null = null;
  private at = 0;
  private pressed: { pic: number; n: number; at: number } | null = null;
  private readonly sounds: ReturnType<typeof commonLiveSounds> | null;
  constructor(sounds: boolean) {
    this.sounds = sounds ? commonLiveSounds() : null;
    loadGroundPictures();
  }
  forget(): void {
    this.was = null;
  }
  see(look: PartyLook<CommonRoomDeal>, at: number): void {
    const { now, me } = look;
    const { was, sounds } = this;
    this.at = at;
    if (sounds && was && now.tick >= was.tick && now.tick - was.tick < 30) {
      if (now.n === was.n && now.takes.length > was.takes.length) {
        const mine = now.takes.slice(was.takes.length).some((t) => t.seats.includes(me));
        sounds.take(mine, mine && now.takes.length === 1);
      }
      const [p, q] = [now.players[me], was.players[me]];
      if (p && q && p.wrong !== q.wrong) sounds.wrong();
      if (p && q && p.late !== q.late) sounds.late();
      if (now.n !== was.n) sounds.ground();
    }
    this.was = now;
    this.look = look;
  }
  draw(c: CanvasRenderingContext2D, size: Size): void {
    const look = this.look;
    paintCloth(c, size);
    if (!look || look.waiting) return;
    const { now: s, time, still, me } = look;
    if (time < s.from) return;
    const L = commonLayout(size);
    const { ground, places } = s.c;
    const mine = s.players[me];
    const on = still ? 1 : clamp01((time - s.from) / 16);
    const gone = s.turn && !still ? clamp01((time - s.turn + 18) / 18) : 0;
    const inkOf = (card: number): string => (s.takes.find((t) => t.answer === card)?.seats.includes(me) ? YOU : THEM);
    const lockLeft = look.as === "player" && mine && mine.misses < T.misses ? ((mine.locked - time) * 1000) / 60 : 0;
    const wrong = look.as === "player" && mine && mine.misses && mine.got < 0 && time - mine.wrong < T.lock ? mine.said[0]! : -1;
    const red = (pic: number) => (pic === wrong ? { ring: "#FF4A62", wash: "rgba(255,70,90,0.24)" } : null);
    const press = this.pressed && this.pressed.n === s.n && this.at - this.pressed.at < 260 ? this.pressed.pic : -1;
    c.save();
    c.globalAlpha = 1 - gone;
    drawCard(c, L.ground, {
      pics: ground.pics, look: groundLook(ground), in: on,
      mark: (pic) => {
        const card = cgCardOf(ground, pic);
        const t = card >= 0 ? s.taken[card]! : 0;
        if (t) {
          const k = still ? 1 : clamp01((time - t) / 25);
          // Once all is over the answers nobody found are all that is left to see.
          return { a: 1 - easeOut(k), swell: 1 + 0.3 * k, ring: k < 1 ? inkOf(card) : null };
        }
        if (s.turn && card >= 0 && card < s.answers) return { ring: "#FFFFFF" };
        return red(pic) ?? (pic === press ? { swell: 1.08 } : null);
      },
    });
    places.forEach((p, k) => {
      if (p.card >= 0 && !s.taken[p.card]) drawCard(c, L.places[k]!, { pics: ground.cards[p.card]!.pics, look: cardLook(ground, p.card), in: still ? (time >= p.at ? 1 : 0) : clamp01((time - p.at) / 12), mark: (pic) => (s.turn && pic === ground.cards[p.card]!.answer ? { ring: "#FFFFFF" } : red(pic)) });
    });
    for (const t of s.takes) {
      const k = (time - t.t) / NEWS_TICKS;
      if (k >= 1 || k < 0) continue;
      const card = ground.cards[t.answer]!;
      const a = 1 - clamp01((k - 0.45) / 0.3);
      const colour = t.seats.includes(me) ? YOU : THEM;
      drawCard(c, L.places[placeWas(s, t.answer)]!, { pics: card.pics, look: cardLook(ground, t.answer), a, ring: colour, mark: (pic) => (pic === card.answer ? { ring: colour, swell: 1.1 } : { a: 0.35 }) });
    }
    c.restore();
    if (lockLeft > 0) drawLock(c, size, L.ground, lockLeft, (T.lock * 1000) / 60);
  }
  tap(x: number, y: number, size: Size): readonly [number, readonly number[]] | null {
    const look = this.look;
    if (!look) return null;
    const { now: s, me } = look;
    const mine = s.players[me];
    if (!mine || mine.got >= 0 || mine.misses >= T.misses || s.turn || s.tick < s.from || mine.locked > s.tick) return null;
    const L = commonLayout(size);
    const { ground, places } = s.c;
    let pic = pictureAt(L.ground, placesOf(ground.pics, groundLook(ground)), x, y);
    if (pic >= 0 && s.taken[cgCardOf(ground, pic)]) pic = -1;
    for (const [k, p] of places.entries()) if (pic < 0 && p.card >= 0 && !s.taken[p.card] && s.tick >= p.at) pic = pictureAt(L.places[k]!, placesOf(ground.cards[p.card]!.pics, cardLook(ground, p.card)), x, y);
    if (pic < 0) return null;
    this.pressed = { pic, n: s.n, at: this.at };
    return [COMMON_ROOM_TAP, [pic, s.n]];
  }
}
/** A face on each card as it is taken. */
export function commonSpots(s: S, time: number, size: Size): PartySpot[] {
  const L = commonLayout(size);
  return s.takes.flatMap((t): PartySpot[] => {
    if (time < t.t || time - t.t >= NEWS_TICKS) return [];
    const d = L.places[placeWas(s, t.answer)]!;
    return [{ key: `${s.n}:${t.answer}`, seats: t.seats, x: Math.round(Math.max(76, Math.min(size.width - 76, d.x))), y: Math.round(d.y), size: 38, points: t.points }];
  });
}
