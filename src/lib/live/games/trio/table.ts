/** Trio live's table for two: the tiles as they lie, this player's picks, and the sounds of what happens. */
import { trioLiveSounds } from "@/lib/fx/gameSounds";
import { clamp01 } from "@/lib/arcade/joulzArt.renderer";
import type { CanvasSize } from "@/lib/arcade/engine";
import { drawLock, say } from "../common/table.renderer";
import type { FingerKind, Look, VersusInput, VersusTable } from "../versus/spec";
import { TRIO_LIVE_CLAIM, type TrioLiveState } from "./game";
import { drawHollow, drawTile, paintFelt, trioBox, trioLayout, trioPlaceAt } from "./table.renderer";
import { TRIO_LIVE_TUNING as T } from "./tuning";

type S = TrioLiveState;
const YOU = "#22E4FF";
const THEM = "#FF8657";
const PICK = "#ffae35";
const GO_MS = 720;
interface Gone {
  tiles: readonly number[];
  places: readonly number[];
  by: number;
  points: number;
  at: number;
}
const ink = (by: number): string => (by === 1 ? YOU : by === 2 ? THEM : "#FFFFFF");

export class TrioLiveTable implements VersusTable<S> {
  private look: Look<S> | null = null;
  private was: S | null = null;
  private at = 0;
  private picks: number[] = [];
  private gone: Gone[] = [];
  private acted = false;
  private readonly sounds: ReturnType<typeof trioLiveSounds> | null;
  constructor(private readonly rival: string, sounds: boolean) {
    this.sounds = sounds ? trioLiveSounds() : null;
  }
  forget(): void {
    this.was = null;
    this.gone = [];
    this.picks = [];
  }
  see(look: Look<S>, at: number): void {
    const { now } = look;
    const { was, sounds } = this;
    this.at = at;
    if (was && now.tick >= was.tick && now.tick - was.tick < 30) {
      for (const seat of [0, 1] as const) {
        const mine = seat === 0;
        const { take, wrong, late } = now.news[seat];
        const old = was.news[seat];
        if (take && take.t !== old.take?.t) {
          // One the other turned out to have had first is theirs, and was never mine.
          this.gone = this.gone.filter((g) => !g.tiles.some((c) => take.tiles.includes(c)));
          this.gone.push({ tiles: take.tiles, places: take.places, by: take.both ? 3 : seat + 1, points: take.points, at });
          if (!take.both || mine) sounds?.take(mine, take.points > 1);
        }
        if (mine && wrong && wrong.t !== old.wrong?.t) sounds?.wrong();
        if (mine && late && late.t !== old.late?.t) sounds?.late();
      }
      if (now.fills !== was.fills) sounds?.laid();
    }
    this.gone = this.gone.filter((g) => at - g.at < GO_MS);
    this.picks = now.locked[0] > now.tick ? [] : this.picks.filter((c) => now.table.includes(c));
    this.was = now;
    this.look = look;
  }
  draw(c: CanvasRenderingContext2D, size: CanvasSize): void {
    paintFelt(c, size);
    const look = this.look;
    if (!look) return;
    const { now: s, time, waiting, still } = look;
    const L = trioLayout(size);
    const easy = s.ways === 3;
    const lockLeft = look.as === "player" ? ((s.locked[0] - time) * 1000) / 60 : 0;
    const wrong = lockLeft > 0 ? s.news[0].wrong : null;
    s.table.forEach((tile, i) => {
      const { x, y } = trioBox(L, i);
      drawHollow(c, x, y, L.w, L.h);
      if (waiting || tile < 0) return;
      const picked = this.picks.includes(tile);
      // The tiles come down one after another.
      const on = still ? (time >= s.laid[i]! ? 1 : 0) : clamp01((time - s.laid[i]! - (s.laid[i] === T.first ? i * 1.5 : 0)) / 12);
      drawTile(c, tile, x, y, L.w, L.h, easy, { in: on, ring: wrong?.tiles.includes(tile) ? "#e0263c" : picked ? PICK : null, lift: picked ? 3 : 0 });
    });
    for (const g of this.gone) {
      const k = clamp01((this.at - g.at) / GO_MS);
      const go = clamp01((k - 0.6) / 0.4);
      const colour = ink(g.by);
      const at = g.places.map((i) => trioBox(L, i));
      g.tiles.forEach((tile, n) => drawTile(c, tile, at[n]!.x, at[n]!.y, L.w, L.h, easy, { ring: colour, a: 1 - go, lift: still ? 0 : 6 + go * 18 }));
      const [x, y] = [at.reduce((n, p) => n + p.x, 0) / 3 + L.w / 2, at.reduce((n, p) => n + p.y, 0) / 3 + L.h / 2];
      say(c, size.width, `+${g.points}`, x, y, 34, g.by === 2 ? "#FFC7AE" : "#C8F8FF", 1 - go);
      if (g.by !== 1 && look.as !== "tv") say(c, size.width, g.by === 3 ? "Both of you" : this.rival, x, y + 27, 14, "#FFFFFF", 1 - go);
    }
    if (lockLeft > 0) drawLock(c, size, { x: size.width / 2, y: size.height / 2, r: 110 }, lockLeft, (T.lock * 1000) / 60);
    if (!this.acted && look.as === "player" && !waiting && !look.over && s.tick > 120 && s.tick < 700) say(c, size.width, "Tap three tiles to claim them", size.width / 2, size.height / 2, 15, "#FFFFFF", clamp01((s.tick - 120) / 20));
  }
  private pick(i: number): VersusInput | null {
    const s = this.was;
    const tile = s?.table[i] ?? -1;
    if (!s || tile < 0 || s.tick < s.laid[i]! || s.locked[0] > s.tick) return null;
    this.acted = true;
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
    return [TRIO_LIVE_CLAIM, claim];
  }
  finger(kind: FingerKind, x: number, y: number, size: CanvasSize): VersusInput | null {
    return kind === "down" ? this.pick(trioPlaceAt(size, x, y)) : null;
  }
}
