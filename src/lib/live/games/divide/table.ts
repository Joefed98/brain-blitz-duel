/** The Divide live's table: the board as drawn, a swipe anywhere on it, and the sounds of what happens. */
import { divideLiveSounds } from "@/lib/fx/gameSounds";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import type { FingerKind, Look, VersusInput, VersusTable } from "../versus/spec";
import { divideLiveOwner, drawDivideLive, type DivideLivePicture } from "./board.renderer";
import { DIVIDE_LIVE_H, DIVIDE_LIVE_INPUT, DIVIDE_LIVE_W, divideLiveX, divideLiveY, type DivideLiveState } from "./game";
import { divideShare } from "./share";
import { divideLiveThumb } from "./thumb";

const KEYS: Record<string, number> = { ArrowUp: 1, ArrowRight: 2, ArrowDown: 3, ArrowLeft: 4, " ": 5 };
type S = DivideLiveState;

/** What has happened on the board of late, read from one look to the next. */
export class DivideTable implements VersusTable<S> {
  private readonly thumb = divideLiveThumb();
  private picture: DivideLivePicture | null = null;
  private was: { owner: readonly number[]; now: S; known: S } | null = null;
  private fresh: { cells: number[]; mine: boolean; at: number }[] = [];
  private news: { x: number; y: number; at: number; text: string; mine: boolean; burst: boolean }[] = [];
  private acted = false;
  private readonly sounds: ReturnType<typeof divideLiveSounds> | null;
  constructor(private readonly rival: string, sounds: boolean) {
    this.sounds = sounds ? divideLiveSounds() : null;
  }
  forget(): void {
    this.was = null;
    this.fresh = [];
    this.news = [];
  }
  see(look: Look<S>, at: number): void {
    const { now, known } = look;
    const { owner, ground } = divideLiveOwner(now, known);
    const { was, sounds } = this;
    if (was && now.tick >= was.now.tick && now.tick - was.now.tick < 30) {
      if (was.owner !== owner)
        for (const side of [1, 2]) {
          const cells = owner.flatMap((o, i) => (o === side && was.owner[i] !== side ? [i] : []));
          if (cells.length) this.fresh.push({ cells, mine: side === 1, at });
        }
      const [me, them] = [now.p[0], known.p[1]];
      const [meWas, themWas] = [was.now.p[0], was.known.p[1]];
      if (me.dir !== meWas.dir && me.dir) sounds?.turn();
      if (me.trail.length && !meWas.trail.length) sounds?.leave();
      if ((me.fire && !meWas.fire) || (them.fire && !themWas.fire)) sounds?.lit();
      if (me.fire && !me.fire.hold && meWas.fire?.hold) sounds?.burn();
      for (const [s, before, seat] of [[now, was.now, 0], [known, was.known, 1]] as const) {
        const { claim, caught } = s.news[seat];
        if (claim && claim.t > (before.news[seat].claim?.t ?? 0)) {
          sounds?.claim(seat === 0);
          if (s.held.filter((h) => h === seat + 1).length > before.held.filter((h) => h === seat + 1).length) sounds?.beacon(seat === 0);
          const share = divideShare(claim.n);
          if (share > 0) this.news.push({ x: divideLiveX(claim.at), y: divideLiveY(claim.at), at, text: `+${share}%`, mine: seat === 0, burst: false });
        }
        if (caught && caught.t > (before.news[seat].caught?.t ?? 0)) {
          sounds?.cut(seat === 0);
          this.news.push({ x: divideLiveX(caught.at), y: divideLiveY(caught.at), at, text: caught.by === 2 ? "Burnt" : "Cut!", mine: seat === 1, burst: true });
        }
      }
    }
    this.was = { owner, now, known };
    this.fresh = this.fresh.filter((f) => at - f.at < 520);
    this.news = this.news.filter((n) => at - n.at < 1400);
    if (now.p[0].to >= 0 || now.p[0].trail.length) this.acted = true;
    this.picture = {
      now, known, owner, ground, rival: look.as === "player" ? this.rival : "", words: look.as !== "tv", away: look.away, waiting: look.waiting, still: look.still, low: arcadeReducedEffects(),
      ahead: look.waiting || look.over ? 0 : Math.max(0, Math.min(1, look.time - now.tick)), behind: look.waiting || look.over ? 0 : Math.max(0, Math.min(1, known.tick - look.knownTime)),
      fresh: this.fresh.map((f) => ({ ...f, age: at - f.at })), news: this.news.map((n) => ({ ...n, age: at - n.at })),
      hint: !this.acted && !look.waiting && !look.over && look.as === "player",
    };
  }
  draw(ctx: CanvasRenderingContext2D, size: { width: number; height: number }): void {
    if (this.picture) drawDivideLive(ctx, this.picture, size);
  }
  finger(kind: FingerKind, x: number, y: number, { width, height }: { width: number; height: number }, at: number): VersusInput | null {
    const { thumb } = this;
    const place = [(x / width) * DIVIDE_LIVE_W, (y / height) * DIVIDE_LIVE_H] as const;
    const dir = kind === "down" ? thumb.down(...place, at) : kind === "move" ? thumb.move(...place) : kind === "up" ? thumb.up(...place, at) : thumb.drop();
    return dir ? [DIVIDE_LIVE_INPUT, [dir]] : null;
  }
  key(kind: "down" | "up", key: string): VersusInput | boolean {
    const a = KEYS[key];
    return a === undefined ? false : kind === "down" ? [DIVIDE_LIVE_INPUT, [a]] : true;
  }
}
