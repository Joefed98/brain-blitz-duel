/** Word Thief live's table for two: the words in both vaults, the loose letters, the line this player is spelling, and the sounds of what happens. */
import { clamp01, easeOut } from "@/lib/arcade/joulzArt.renderer";
import type { CanvasSize } from "@/lib/arcade/engine";
import { thiefLiveSounds } from "@/lib/fx/gameSounds";
import type { FingerKind, Look, VersusInput, VersusTable } from "../versus/spec";
import { THIEF_LIVE_WORD, thiefInput, type ThiefLiveState, type ThiefWordOn } from "./game";
import { drawButton, drawLetter, drawTray, drawVault, inBox, paintBank, thiefLayout, thiefLetterAt, thiefWordAt, write, type ThiefLayout, type TileTone } from "./table.renderer";
import { THIEF_LIVE_TUNING as T, THIEF_LONGEST, THIEF_WORTH } from "./tuning";

type S = ThiefLiveState;
const YOU = "#22E4FF";
const THEM = "#FF8657";
const FLY_MS = 560;
/** A letter tapped: one of the middle's by its number, or a place in the word being taken. */
type Pick = { c: string; id: number } | { c: string; pos: number };
/** A word on its way: each letter from where it was. */
interface Fly {
  id: number;
  w: string;
  by: 1 | 2;
  from: { x: number; y: number; w: number; h: number }[];
  at: number;
}

export class ThiefTable implements VersusTable<S> {
  private look: Look<S> | null = null;
  private was: S | null = null;
  private at = 0;
  /** Where each word and each letter lies, for as long as it does: nothing on the table moves up for another. */
  private places = new Map<number, number>();
  private spots = new Map<number, number>();
  private fly: Fly[] = [];
  private of = 0;
  private line: Pick[] = [];
  /** Said on the line until something is tapped. */
  private said: { text: string; bad: boolean } | null = null;
  private layout: ThiefLayout | null = null;
  private readonly sounds: ReturnType<typeof thiefLiveSounds> | null;
  constructor(private readonly rival: string, sounds: boolean) {
    this.sounds = sounds ? thiefLiveSounds() : null;
  }
  forget(): void {
    this.was = null;
    this.fly = [];
    this.places.clear();
    this.spots.clear();
    this.clear();
  }
  private clear(): void {
    this.of = 0;
    this.line = [];
    this.said = null;
  }
  private settle(s: S): void {
    for (const side of [1, 2] as const) {
      const here = s.words.filter((w) => w.by === side);
      const taken = new Set(here.flatMap((w) => this.places.get(w.id) ?? []));
      for (const w of here) {
        if (this.places.has(w.id)) continue;
        let n = 0;
        while (taken.has(n)) n++;
        taken.add(n);
        this.places.set(w.id, n);
      }
    }
    const taken = new Set(s.pool.flatMap((l) => this.spots.get(l.id) ?? []));
    for (const l of s.pool) {
      if (this.spots.has(l.id)) continue;
      let n = 0;
      while (taken.has(n)) n++;
      taken.add(n);
      this.spots.set(l.id, n);
    }
    for (const id of this.places.keys()) if (!s.words.some((w) => w.id === id)) this.places.delete(id);
    for (const id of this.spots.keys()) if (!s.pool.some((l) => l.id === id)) this.spots.delete(id);
  }
  see(look: Look<S>, at: number): void {
    const { now } = look;
    const { was, sounds, layout: L } = this;
    this.at = at;
    if (was && now.tick >= was.tick && now.tick - was.tick < 30) {
      for (const seat of [0, 1] as const) {
        const mine = seat === 0;
        const { made, bad, late } = now.news[seat];
        const old = was.news[seat];
        if (made && made.t !== old.made?.t) {
          const grown = made.of?.by === seat + 1;
          if (L) {
            const spare: { c: string; at: { x: number; y: number; w: number; h: number } }[] = [];
            const o = made.of;
            if (o) {
              const p = thiefWordAt(L, o.by === 1 ? 1 : 0, this.places.get(o.id) ?? 0);
              [...o.w].forEach((c, i) => spare.push({ c, at: { x: p.x + i * L.tile.w, y: p.y, w: L.tile.w, h: L.tile.h } }));
            }
            for (const id of made.letters) {
              const c = was.pool.find((l) => l.id === id)?.c;
              if (c) spare.push({ c, at: { ...thiefLetterAt(L, this.spots.get(id) ?? 0), w: L.letter, h: L.letter } });
            }
            this.fly.push({ id: made.id, w: made.w, by: (seat + 1) as 1 | 2, at, from: [...made.w].map((c) => spare.splice(Math.max(0, spare.findIndex((x) => x.c === c)), 1)[0]?.at ?? { ...L.tray, w: L.letter, h: L.letter }) });
          }
          // A word grown lies where it lay.
          if (grown && made.of) this.places.set(made.id, this.places.get(made.of.id) ?? 0);
          if (made.of) sounds?.steal(mine, !grown);
          else sounds?.bank(mine);
          if (!mine && made.of && made.of.id === this.of) this.drop(`${this.rival} took ${made.of.w}`);
        }
        if (mine && bad && bad.t !== old.bad?.t) {
          sounds?.refused();
          const { w, why } = bad;
          this.said = { bad: true, text: why === "word" ? `${w} isn’t a word here` : why === "end" ? "Mix it up: not only on the end" : why === "again" ? `${w} has been made already` : why === "short" ? `${T.least[this.level(now)]} letters or more` : "Those letters don’t make it" };
        }
        if (mine && late && late.t !== old.late?.t) {
          sounds?.late();
          this.said = { bad: true, text: `Just too late for ${late.w}` };
        }
      }
      if (now.letters !== was.letters) sounds?.letter();
    }
    this.settle(now);
    this.fly = this.fly.filter((f) => at - f.at < FLY_MS && now.words.some((w) => w.id === f.id));
    this.was = now;
    this.look = look;
    // What went from under this player's line: another of the same letter will do, or it is taken back.
    if (this.of && !now.words.some((w) => w.id === this.of)) this.drop("That word is gone");
    this.line = this.line.flatMap((p): Pick[] => {
      if (!("id" in p) || now.pool.some((l) => l.id === p.id)) return [p];
      const other = now.pool.find((l) => l.c === p.c && !this.line.some((q) => "id" in q && q.id === l.id));
      if (!other) this.said = { bad: true, text: `The ${p.c} is gone` };
      return other ? [{ c: p.c, id: other.id }] : [];
    });
  }
  private level(s: S): "easy" | "normal" | "hard" | "expert" {
    return (["easy", "normal", "hard", "expert"] as const)[s.level]!;
  }
  /** The word being taken went: its letters leave the line. */
  private drop(why: string): void {
    this.of = 0;
    this.line = this.line.filter((p) => "id" in p);
    this.said = { bad: true, text: why };
  }
  draw(c: CanvasRenderingContext2D, size: CanvasSize): void {
    paintBank(c, size);
    const look = this.look;
    if (!look) return;
    const { now: s, time, waiting, still } = look;
    const play = look.as === "player";
    const L = (this.layout = thiefLayout(size, play, Math.max(0, ...this.places.values())));
    const tile = L.tile;
    drawVault(c, L.vaults[0], THEM);
    drawVault(c, L.vaults[1], YOU);
    if (!waiting && !s.words.some((w) => w.by === 2)) write(c, look.as === "player" ? `${this.rival}’s words` : this.rival, L.vaults[0].x + L.vaults[0].w / 2, L.vaults[0].y + L.vaults[0].h / 2, 14, "#8fa3bd", "center");
    if (!waiting && !s.words.some((w) => w.by === 1)) write(c, look.as === "player" ? "Your words" : "No words yet", L.vaults[1].x + L.vaults[1].w / 2, L.vaults[1].y + L.vaults[1].h / 2, 14, "#8fa3bd", "center");
    for (const w of s.words) {
      if (this.fly.some((f) => f.id === w.id) && !still) continue;
      this.word(c, L, w, play && w.id === this.of ? "blue" : w.w.length === THIEF_LONGEST ? "gold" : "cream");
    }
    drawTray(c, L.tray);
    if (!waiting)
      for (const l of s.pool) {
        const p = thiefLetterAt(L, this.spots.get(l.id) ?? 0);
        const on = still || l.t === 0 ? 1 : clamp01((time - l.t) / 14);
        const used = play && this.line.some((q) => "id" in q && q.id === l.id);
        drawLetter(c, l.c, p.x + 2, p.y - (1 - easeOut(on)) * 16, L.letter - 4, L.letter - 4, used ? "blue" : "cream", on);
      }
    if (L.from && L.line && L.clear && L.enter) this.mine(c, L, s, time);
    for (const f of this.fly) {
      const k = easeOut(clamp01((this.at - f.at) / FLY_MS));
      const to = thiefWordAt(L, f.by === 1 ? 1 : 0, this.places.get(f.id) ?? 0);
      if (!still)
        [...f.w].forEach((ch, i) => {
          const a = f.from[i]!;
          const [x, y] = [to.x + i * tile.w, to.y];
          drawLetter(c, ch, a.x + (x - a.x) * k, a.y + (y - a.y) * k - Math.sin(k * Math.PI) * 18, a.w + (tile.w - a.w) * k, a.h + (tile.h - a.h) * k, f.by === 1 ? "you" : "them");
        });
    }
  }
  private word(c: CanvasRenderingContext2D, L: ThiefLayout, w: ThiefWordOn, tone: TileTone): void {
    const p = thiefWordAt(L, w.by === 1 ? 1 : 0, this.places.get(w.id) ?? 0);
    [...w.w].forEach((ch, i) => drawLetter(c, ch, p.x + i * L.tile.w, p.y, L.tile.w - 1, L.tile.h, tone));
    if (w.w.length < THIEF_LONGEST) write(c, String(THIEF_WORTH[w.w.length]), p.x + w.w.length * L.tile.w + 5, p.y + L.tile.h / 2 - 1, 12, "#c9d6e6");
  }
  /** This player's own end: the word being taken, the line, and the two buttons. */
  private mine(c: CanvasRenderingContext2D, L: ThiefLayout, s: S, time: number): void {
    const [from, line] = [L.from!, L.line!];
    const old = s.words.find((w) => w.id === this.of);
    if (old) {
      const x0 = from.x + (from.w - old.w.length * L.letter) / 2;
      [...old.w].forEach((ch, i) => drawLetter(c, ch, x0 + i * L.letter + 2, from.y, L.letter - 4, L.letter - 4, this.line.some((p) => "pos" in p && p.pos === i) ? "blue" : old.by === 1 ? "you" : "them"));
    } else if (!this.look?.waiting) write(c, s.words.length ? "Tap a word to steal it or grow it" : "Tap letters to make a word", from.x + from.w / 2, from.y + from.h / 2, 14, "#b9c8dc", "center");
    drawTray(c, line);
    // Before the start its clock is below 0.
    const locked = s.locked[0] ? s.locked[0] - time : 0;
    if (this.line.length) {
      const w = Math.min(L.letter, line.h);
      const x0 = line.x + 8;
      this.line.forEach((p, i) => drawLetter(c, p.c, x0 + i * w, line.y + (line.h - w) / 2 + 1, w - 3, w - 3, "blue"));
      const n = this.line.length;
      const worth = THIEF_WORTH[n] ?? 0;
      if (n < 7 && worth && (!old || n > old.w.length)) write(c, `+${worth - (old?.by === 1 ? THIEF_WORTH[old.w.length]! : 0)}`, line.x + line.w - 10, line.y + line.h / 2, 16, "#7fdcff", "right", 800);
    } else if (this.said) write(c, this.said.text, line.x + line.w / 2, line.y + line.h / 2, 15, this.said.bad ? "#ffb4a0" : "#dfe9f7", "center");
    drawButton(c, L.clear!, "Clear", "blue", this.line.length > 0 || this.of > 0);
    drawButton(c, L.enter!, "Enter", "gold", locked <= 0 && this.ready(s), locked / T.lock);
  }
  private ready(s: S): boolean {
    const old = s.words.find((w) => w.id === this.of);
    return this.line.length >= T.least[this.level(s)] && (!old || (this.line.length > old.w.length && this.line.filter((p) => "pos" in p).length === old.w.length));
  }
  private add(p: Pick): void {
    this.said = null;
    const at = this.line.findIndex((q) => ("id" in p && "id" in q ? p.id === q.id : "pos" in p && "pos" in q && p.pos === q.pos));
    if (at >= 0) this.line = this.line.filter((_, i) => i !== at);
    else if (this.line.length < THIEF_LONGEST) this.line = [...this.line, p];
  }
  private enter(s: S): VersusInput | null {
    if (s.locked[0] > s.tick || !this.line.length) return null;
    const old = s.words.find((w) => w.id === this.of);
    if (!this.ready(s)) {
      this.said = null;
      if (old) this.said = { bad: true, text: `Use all of ${old.w} and one more` };
      return null;
    }
    const word = this.line.map((p) => p.c).join("");
    this.clear();
    return [THIEF_LIVE_WORD, thiefInput(word, old?.id ?? 0)];
  }
  finger(kind: FingerKind, x: number, y: number): VersusInput | null {
    const [s, L] = [this.was, this.layout];
    if (kind !== "down" || !s || !L?.line || this.look?.waiting || this.look?.over) return null;
    if (inBox(L.enter, x, y, 6)) return this.enter(s);
    if (inBox(L.clear, x, y, 6)) this.clear();
    else if (inBox(L.line, x, y)) {
      const i = Math.floor((x - L.line.x - 8) / Math.min(L.letter, L.line.h));
      if (i >= 0 && i < this.line.length) this.line = this.line.filter((_, n) => n !== i);
    } else if (inBox(L.tray, x, y)) {
      const slot = Math.min(1, Math.max(0, Math.floor((y - L.tray.y - 6) / (L.letter + 2)))) * 7 + Math.min(6, Math.max(0, Math.floor((x - L.tray.x - 4) / L.letter)));
      const l = s.pool.find((p) => this.spots.get(p.id) === slot);
      if (l) this.add({ c: l.c, id: l.id });
    } else if (this.of && inBox(L.from, x, y)) {
      const old = s.words.find((w) => w.id === this.of)!;
      const pos = Math.floor((x - L.from.x - (L.from.w - old.w.length * L.letter) / 2) / L.letter);
      if (pos >= 0 && pos < old.w.length) this.add({ c: old.w[pos]!, pos });
    } else {
      for (const w of s.words) {
        const p = thiefWordAt(L, w.by === 1 ? 1 : 0, this.places.get(w.id) ?? 0);
        if (!inBox({ x: p.x, y: p.y, w: Math.max(4, w.w.length) * L.tile.w, h: L.tile.h }, x, y, 4)) continue;
        this.said = w.w.length === THIEF_LONGEST ? { bad: false, text: "Seven letters: that one is safe" } : null;
        this.line = this.line.filter((q) => "id" in q);
        this.of = this.of === w.id || w.w.length === THIEF_LONGEST ? 0 : w.id;
        break;
      }
    }
    return null;
  }
  key(kind: "down" | "up", key: string): VersusInput | boolean {
    const s = this.was;
    if (!s || !this.look || this.look.waiting || this.look.over) return false;
    const c = key.toUpperCase();
    if (!/^[A-Z]$/.test(c) && !["Enter", "Backspace", "Escape"].includes(key)) return false;
    if (kind === "up") return true;
    if (key === "Enter") return this.enter(s) ?? true;
    if (key === "Escape") this.clear();
    else if (key === "Backspace") this.line = this.line.slice(0, -1);
    else {
      const old = s.words.find((w) => w.id === this.of);
      const pos = old ? [...old.w].findIndex((x, i) => x === c && !this.line.some((p) => "pos" in p && p.pos === i)) : -1;
      const l = s.pool.find((x) => x.c === c && !this.line.some((p) => "id" in p && p.id === x.id));
      if (pos >= 0) this.add({ c, pos });
      else if (l) this.add({ c, id: l.id });
    }
    return true;
  }
  /** For a check's finger: where things are now. */
  whereabouts(): { layout: ThiefLayout; places: ReadonlyMap<number, number>; spots: ReadonlyMap<number, number> } | null {
    return this.layout && { layout: this.layout, places: this.places, spots: this.spots };
  }
}
