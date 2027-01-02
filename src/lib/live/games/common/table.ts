/** Common Ground live's table for two: the cards as they lie, a tap on a picture, and the sounds of what happens. */
import { commonLiveSounds } from "@/lib/fx/gameSounds";
import { JZ_FONT, clamp01, easeOut } from "@/lib/arcade/joulzArt.renderer";
import type { CanvasSize } from "@/lib/arcade/engine";
import type { FingerKind, Look, VersusInput, VersusTable } from "../versus/spec";
import type { CgGround } from "./deal";
import { cgCardOf, cgIsGold, COMMON_LIVE_TAP, type CommonLiveState } from "./game";
import { loadGroundPictures } from "./pictures";
import { commonLayout, drawCard, drawLock, paintCloth, pictureAt, placesOf, say, type Disc } from "./table.renderer";
import { COMMON_LIVE_TUNING as T } from "./tuning";

type S = CommonLiveState;
const YOU = "#22E4FF";
const THEM = "#FF8657";
const FLY_MS = 620;
/** A card on its way to whoever took it. */
interface Gone {
  ground: CgGround;
  card: number;
  by: number;
  points: number;
  from: number;
  at: number;
}
export const cardLook = (ground: CgGround, card: number): number => ground.n * 16 + card + 1;
export const groundLook = (ground: CgGround): number => ground.n * 16 + 15;

export class CommonTable implements VersusTable<S> {
  private look: Look<S> | null = null;
  private was: S | null = null;
  private at = 0;
  private gone: Gone[] = [];
  /** The last picture tapped, and when. */
  private pressed: { pic: number; n: number; at: number } | null = null;
  private acted = false;
  private readonly sounds: ReturnType<typeof commonLiveSounds> | null;
  constructor(private readonly rival: string, sounds: boolean) {
    this.sounds = sounds ? commonLiveSounds() : null;
    loadGroundPictures();
  }
  forget(): void {
    this.was = null;
    this.gone = [];
  }
  see(look: Look<S>, at: number): void {
    const { now } = look;
    const { was, sounds } = this;
    this.at = at;
    if (was && now.tick >= was.tick && now.tick - was.tick < 30) {
      for (const seat of [0, 1] as const) {
        const mine = seat === 0;
        const { take, wrong } = now.news[seat];
        const old = was.news[seat];
        if (take && take.t !== old.take?.t) {
          const from = Math.max(0, was.places.findIndex((p) => p.card === take.card));
          const ground = take.n === now.ground.n ? now.ground : (now.was?.ground ?? now.ground);
          this.gone = this.gone.filter((g) => g.card !== take.card || g.ground.n !== take.n);
          this.gone.push({ ground, card: take.card, by: take.both ? 3 : seat + 1, points: take.points, from, at });
          if (!take.both || mine) sounds?.take(mine, take.points > 1);
        }
        if (mine && wrong && wrong.t !== old.wrong?.t) sounds?.wrong();
        if (mine && now.news[0].late && now.news[0].late.t !== old.late?.t) sounds?.late();
      }
      if (now.ground.n !== was.ground.n) sounds?.ground();
    }
    this.gone = this.gone.filter((g) => at - g.at < FLY_MS);
    this.was = now;
    this.look = look;
  }
  draw(c: CanvasRenderingContext2D, size: CanvasSize): void {
    const look = this.look;
    paintCloth(c, size);
    if (!look) return;
    const { now: s, time, waiting, still } = look;
    const L = commonLayout(size);
    const turning = s.turn > 0;
    // The ground: the old one goes as the new one comes.
    const since = ((time - (s.ground.n ? (s.was?.t ?? 0) : 0)) * 1000) / 60;
    const inNow = waiting ? 0.999 : still ? 1 : clamp01(since / 260);
    const wrong = s.news[0].wrong;
    const press = this.pressed && this.pressed.n === s.ground.n && this.at - this.pressed.at < 260 ? this.pressed : null;
    const lockLeft = look.as === "player" ? ((s.locked[0] - time) * 1000) / 60 : 0;
    if (!waiting) {
      drawCard(c, L.ground, {
        pics: s.ground.pics, look: groundLook(s.ground), in: inNow, a: turning ? 0.75 : 1,
        mark: (pic) => {
          const card = cgCardOf(s.ground, pic);
          const q = card >= 0 ? s.taken[card] : null;
          if (q) {
            const age = ((time - q.t) * 1000) / 60;
            const k = still ? 1 : clamp01(age / 420);
            return { a: 1 - easeOut(k), swell: 1 + 0.3 * k, ring: k < 1 ? ink(q.by) : null };
          }
          if (wrong && wrong.pic === pic && lockLeft > 0) return { ring: "#FF4A62", wash: "rgba(255,70,90,0.24)" };
          return press?.pic === pic ? { swell: 1.08 } : null;
        },
      });
      s.places.forEach((p, k) => {
        if (p.card < 0 || s.taken[p.card]) return;
        const gold = cgIsGold(s, p.card);
        const d = place(L.places, k, gold);
        drawCard(c, d, { pics: s.ground.cards[p.card]!.pics, look: cardLook(s.ground, p.card), gold, in: still ? (time >= p.at ? 1 : 0) : clamp01((time - p.at) / 14), mark: (pic) => (wrong && wrong.pic === pic && lockLeft > 0 ? { ring: "#FF4A62", wash: "rgba(255,70,90,0.24)" } : null) });
        if (gold && time >= p.at) say(c, size.width, "+2", d.x + d.r * 0.74, d.y - d.r * 0.74, Math.max(17, d.r * 0.26), "#FFE27A");
      });
    }
    for (const g of this.gone) {
      const k = clamp01((this.at - g.at) / FLY_MS);
      const hold = clamp01((k - 0.42) / 0.58);
      const d = place(L.places, g.from, g.card === g.ground.cards.length - 1);
      const out = g.by === 3 ? 0 : g.by === 1 ? -1 : 1;
      const to = { ...d, x: d.x + (still ? 0 : out * hold * hold * size.width * 0.4), y: d.y - (still ? 0 : hold * hold * (d.y + d.r * 0.5)) };
      const colour = ink(g.by);
      drawCard(c, to, { pics: g.ground.cards[g.card]!.pics, look: cardLook(g.ground, g.card), gold: g.card === g.ground.cards.length - 1, a: 1 - hold, ring: colour, mark: (pic) => (pic === g.ground.cards[g.card]!.answer ? { ring: colour, swell: 1.12 } : { a: 0.35 }) });
      say(c, size.width, `+${g.points}`, to.x, to.y - 2, Math.max(22, d.r * 0.44), g.by === 2 ? "#FFC7AE" : "#C8F8FF", 1 - hold);
      if (g.by !== 1 && look.as !== "tv") say(c, size.width, g.by === 3 ? "Both of you" : this.rival, to.x, to.y + d.r * 0.5, 13, "#FFFFFF", 1 - hold);
    }
    if (lockLeft > 0) drawLock(c, size, L.ground, lockLeft, (T.lock * 1000) / 60);
    if (!this.acted && look.as === "player" && !waiting && !look.over && s.tick > 90 && s.tick < 600) {
      c.font = `700 13px ${JZ_FONT}`;
      say(c, size.width, "Tap the picture both cards share", L.ground.x, L.ground.y + L.ground.r - 26, 14, "#FFFFFF", clamp01((s.tick - 90) / 20));
    }
  }
  finger(kind: FingerKind, x: number, y: number, size: CanvasSize): VersusInput | null {
    const s = this.was;
    if (kind !== "down" || !s || s.turn || s.locked[0] > s.tick) return null;
    const L = commonLayout(size);
    let pic = pictureAt(L.ground, placesOf(s.ground.pics, groundLook(s.ground)), x, y);
    if (pic >= 0 && s.taken[cgCardOf(s.ground, pic)]) pic = -1;
    for (const [k, p] of s.places.entries()) if (pic < 0 && p.card >= 0 && !s.taken[p.card] && s.tick >= p.at) pic = pictureAt(place(L.places, k, cgIsGold(s, p.card)), placesOf(s.ground.cards[p.card]!.pics, cardLook(s.ground, p.card)), x, y);
    if (pic < 0) return null;
    this.acted = true;
    this.pressed = { pic, n: s.ground.n, at: this.at };
    return [COMMON_LIVE_TAP, [pic, s.ground.n & 255]];
  }
}
/** The gold card comes larger, in the middle of the small ones' room. */
function place(places: readonly Disc[], k: number, gold: boolean): Disc {
  const d = places[k] ?? places[1]!;
  if (!gold) return d;
  const [a, b] = [places[0]!, places[1]!];
  const nested = Math.abs(a.y - b.y) > 4;
  return nested ? { x: b.x, y: (a.y + b.y) / 2, r: Math.min(b.r * 1.25, 130) } : { ...b, r: b.r * 1.05 };
}
const ink = (by: number): string => (by === 1 ? YOU : by === 2 ? THEM : "#FFFFFF");
