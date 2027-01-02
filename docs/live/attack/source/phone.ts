/** One phone of a match, drawn: Blockzone's own well, the signed 52 px header, and what an attack adds to them. Reads the match, writes nothing. */
import { BF_H, BF_HIDDEN, BF_W, bfStackHeight } from "@/lib/arcade/blockfall";
import { blockzoneLayout, drawBlockzoneNeon, type BlockzoneLayout } from "@/lib/arcade/blockzoneNeon.renderer";
import { glow, neon, starburst } from "@/lib/arcade/retroGlow.renderer";
import { bellLead, KIT, places, targetOf, waitingOf, type Ev, type Match } from "./sim";

export interface Who { name: string; face: string }
export const YOU = "#22E4FF", THEM = "#FF8657", HIGH = "#FF4A4F", GONE = "#66708C";
const HEAD = 52, FLY = 26;
const plural = (n: number): string => `${n} ${n === 1 ? "row" : "rows"}`;
const nth = (n: number): string => `${n}${["st", "nd", "rd"][n - 1] ?? "th"}`;
const el = (tag: string, cls: string, parent: HTMLElement): HTMLElement => { const e = document.createElement(tag); e.className = cls; parent.append(e); return e; };
const set = (e: HTMLElement, html: string): void => { const q = e as HTMLElement & { was?: string }; if (q.was !== html) { q.was = html; e.innerHTML = html; } };

const tube = (n: number, more: number, ink: string, moreInk: string, out: boolean, W = 15, H = 42): string => {
  const k = (H - 4) / 20, top = Math.min(20, n + more), high = !out && top >= 15;
  const bars = Array.from({ length: top }, (_, i) => `<rect x="3" width="${W - 6}" y="${(H - 2 - (i + 1) * k).toFixed(2)}" height="${(k - 0.45).toFixed(2)}" fill="${i < more ? moreInk : out ? GONE : n >= 15 ? HIGH : ink}"/>`).join("");
  return `<svg width="${W}" height="${H}" class="tube"${high ? " data-high" : ""}><rect x=".75" y=".75" width="${W - 1.5}" height="${H - 1.5}" rx="3.5" fill="#04060F" stroke="${high ? HIGH : "#5A6890"}" stroke-width="1.5"/>${bars}</svg>`;
};
const lights = (n: number): string => `<span class="lights"${n >= KIT.charge ? " data-full" : ""}>${Array.from({ length: KIT.charge }, (_, i) => `<i${i < n ? " data-on" : ""}></i>`).join("")}</span>`;

interface Fx { at: number; ev: Ev; rows?: number[] }

export class Phone {
  readonly root: HTMLElement;
  readonly L: BlockzoneLayout;
  readonly throwKey: HTMLButtonElement;
  private readonly head: HTMLElement;
  private readonly well: HTMLCanvasElement;
  private readonly over: HTMLCanvasElement;
  private readonly words: HTMLElement;
  private readonly full: HTMLElement;
  private fx: Fx[] = [];
  /** The gap beside the next pieces is narrow when this page's bar takes its height: then it says less. */
  private tight = false;
  private said: { at: number; tone: string; b: string; s: string } | null = null;
  private seen = -1;
  constructor(parent: HTMLElement, readonly W: number, readonly H: number, readonly me: number, readonly cast: Who[], readonly ratio: number) {
    this.root = el("section", "phone", parent);
    this.root.style.cssText = `width:${W}px;height:${H}px`;
    this.L = blockzoneLayout(W, H - HEAD);
    const canvas = (cls: string, h: number): HTMLCanvasElement => { const c = el("canvas", cls, this.root) as HTMLCanvasElement; c.width = W * ratio; c.height = h * ratio; c.style.width = `${W}px`; c.style.height = `${h}px`; return c; };
    this.well = canvas("well", H - HEAD);
    this.over = canvas("over", H);
    this.head = el("header", "hd", this.root);
    const L = this.L, right = L.x + L.s * BF_W, box = L.top
      ? { left: L.back.x + 13 * L.u, width: right - 174 * L.u - L.back.x - 13 * L.u, top: HEAD + 1, height: L.y - 2 }
      : { left: right + 3, width: W - right - 4, top: HEAD + L.y + 186 * L.u, height: L.s * BF_H - 300 * L.u };
    const at = (e: HTMLElement): void => { e.style.cssText = `left:${box.left}px;width:${box.width}px;top:${box.top}px;height:${box.height}px`; if (!L.top) e.dataset["side"] = ""; };
    this.tight = box.width < 88;
    this.words = el("div", "words", this.root); at(this.words);
    this.throwKey = el("button", "throw", this.root) as HTMLButtonElement; at(this.throwKey); this.throwKey.type = "button"; if (!L.top) { this.throwKey.style.top = `${box.top + box.height - 96}px`; this.throwKey.style.height = "92px"; } this.throwKey.hidden = true;
    this.full = el("div", "full", this.root); this.full.hidden = true;
  }

  private name(i: number): string { const n = this.cast[i]!.name; return n === "You" ? "you" : n; }

  /** Once a tick, with the match that tick made. */
  hear(m: Match): void {
    const { me } = this, say = (tone: string, b: string, s: string): void => { this.said = { at: m.tick, tone, b, s }; };
    for (const ev of m.ev) {
      if (ev.k === "send" && (ev.to === me || ev.from === me)) {
        this.fx.push({ at: m.tick, ev, rows: m.seats[me]!.well.cleared.map((r) => r - BF_HIDDEN) });
        if (ev.from === me && m.option !== "bell") say("you", plural(ev.rows), `to ${this.name(ev.to)}`);
      } else if (ev.k === "cancel" && ev.seat === me) { this.fx.push({ at: m.tick, ev }); say("you", this.tight ? `${ev.rows} off` : `${ev.rows} cancelled`, ev.left ? (this.tight ? `${ev.left} to come` : `${ev.left} still coming`) : "All clear"); }
      else if (ev.k === "land" && ev.seat === me) { this.fx.push({ at: m.tick, ev }); say("them", plural(ev.rows), `from ${this.name(ev.from)}`); }
      else if (ev.k === "bell") { this.fx.push({ at: m.tick, ev }); const mine = m.ev.find((e) => e.k === "send" && e.to === me) as { rows: number } | undefined, out = m.ev.filter((e) => e.k === "send"); if (mine) say("them", "Bell", `${plural(mine.rows)} to you`); else if (out.length) say("you", "Bell", out.length === 1 ? `${plural((out[0] as { rows: number }).rows)} to ${this.name((out[0] as { to: number }).to)}` : `${out.length} players hit`); else say("plain", "Bell", "All level"); }
      else if (ev.k === "out" && ev.seat !== me) say("you", "Full", ev.seat ? `${this.name(ev.seat)}’s well` : "Your well");
    }
  }

  draw(m: Match): void {
    if (m.tick < this.seen) { this.fx = []; this.said = null; }
    this.seen = m.tick;
    this.fx = this.fx.filter((f) => m.tick - f.at < 90);
    this.header(m);
    this.speak(m);
    const s = m.seats[this.me]!, { ratio, W, H } = this, c = this.well.getContext("2d")!, hit = this.fx.find((f) => f.ev.k === "land" && m.tick - f.at < 14);
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawBlockzoneNeon(c, { ...s.well, ended: 0 }, { width: W, height: H - HEAD });
    const k = hit ? 1 - (m.tick - hit.at) / 14 : 0;
    this.well.style.transform = k ? `translateY(${(Math.sin(k * 12) * -5 * k).toFixed(1)}px)` : "";
    this.overlay(m);
    this.full.hidden = !s.out;
    if (s.out) set(this.full, `<b>Your well is full</b>`);
  }

  /** The middle of a rival's face, or the player's own. */
  private face(i: number): { x: number; y: number } {
    const d = this.head.querySelector<HTMLElement>(`[data-face="${i}"]`);
    if (!d) return { x: this.W / 2, y: 26 };
    let x = d.offsetWidth / 2, y = d.offsetHeight / 2;
    for (let e: HTMLElement | null = d; e && e !== this.root; e = e.offsetParent as HTMLElement | null) { x += e.offsetLeft; y += e.offsetTop; }
    return { x, y };
  }

  private overlay(m: Match): void {
    const c = this.over.getContext("2d")!, { L, W, H, me } = this, s = m.seats[me]!, foot = HEAD + L.y + L.s * BF_H, w = Math.max(5, L.s * 0.2), left = Math.max(w / 2 + 1, L.x - 2), right = L.x + L.s * BF_W + 2;
    c.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    c.clearRect(0, 0, W, H);
    const wall = (y0: number, y1: number, col: string, wide: number): void => { c.fillStyle = col; for (const x of [left, right]) c.fillRect(x - wide / 2, y1, wide, y0 - y1); };
    // The walls show what is coming, a square a row from the floor, draining as its warning runs out.
    let y = foot;
    for (const lump of s.waiting) {
      const h = lump.rows * L.s, wait = Math.max(0, lump.at - m.tick), fresh = m.tick - (lump.at - KIT.warn) < FLY;
      if (!fresh) {
        const due = wait === 0 && Math.floor(m.tick / 6) % 2 === 0, on = wait === 0 ? h : h * (wait / (KIT.warn - FLY)), ink = due ? "#FFFFFF" : wait < 60 ? HIGH : THEM;
        wall(y, y - h, "#7A331A", w);
        for (const x of [left, right]) { neon(c, (p) => { p.moveTo(x, y); p.lineTo(x, y - Math.min(h, on)); }, ink, w * 0.9, { core: null, cap: "butt" }); }
        wall(y, y - Math.min(h, on), ink, w);
        c.fillStyle = "#12060C";
        for (let i = 1; i < lump.rows; i++) for (const x of [left, right]) c.fillRect(x - w, y - i * L.s - 1, w * 2, 2);
        c.fillStyle = "#FFE3D6";
        for (const x of [left, right]) c.fillRect(x - w * 0.9, y - h - 1.2, w * 1.8, 2.4);
      }
      y -= h;
    }
    // The bell: what would be coming if it rang now, as an outline only.
    if (m.option === "bell" && !s.out && !m.over) {
      const n = Math.min(KIT.bellMost, -bellLead(m, me));
      if (n > 0) { c.strokeStyle = THEM; c.lineWidth = 2; c.setLineDash([5, 3]); for (const x of [left, right]) { c.fillStyle = "#2A120C"; c.fillRect(x - w * 0.75, y - n * L.s, w * 1.5, n * L.s); c.strokeRect(x - w * 0.75, y - n * L.s, w * 1.5, n * L.s); } c.setLineDash([]); }
    }
    const block = (x: number, yy: number, q: number, ink: string, a: number): void => { glow(c, x, yy, q * 1.9, ink, 0.55 * a); c.globalAlpha = a; c.fillStyle = ink; c.fillRect(x - q / 2, yy - q / 2, q, q); c.fillStyle = "rgba(255,255,255,.85)"; c.fillRect(x - q * 0.24, yy - q * 0.24, q * 0.48, q * 0.48); c.globalAlpha = 1; };
    for (const f of this.fx) {
      const age = m.tick - f.at;
      if (f.ev.k === "send") {
        const { from, to, rows, big } = f.ev, mine = from === me, ink = mine ? YOU : THEM, face = this.face(mine ? to : from), n = Math.min(8, rows);
        for (let i = 0; i < n; i++) for (const side of mine ? [0] : [-1, 1]) {
          const t = (age - i * 1.5) / FLY;
          if (t < 0 || t > 1) continue;
          const e = mine ? t * t : 1 - (1 - t) ** 2, sx = mine ? L.x + L.s * (1 + ((i * 3.7) % 8)) : face.x, sy = mine ? HEAD + L.y + L.s * ((f.rows?.[i % Math.max(1, f.rows.length)] ?? 16) + 0.5) : face.y;
          const ex = mine ? face.x : side < 0 ? left : right, ey = mine ? face.y : foot - (i + 0.5) * L.s, bend = Math.sin(t * Math.PI) * (mine ? 30 : side * 24);
          block(sx + (ex - sx) * e + bend, sy + (ey - sy) * e, (big ? 1.25 : 1) * L.s * (mine ? 0.62 - 0.34 * e : 0.3 + 0.2 * e), ink, 1);
        }
        const hit = (age - FLY) / 16;
        if (mine && hit > 0 && hit < 1) starburst(c, face.x, face.y, 30 * (big ? 1.5 : 1), 1 - hit, YOU);
      } else if (f.ev.k === "cancel" && age < 24) {
        const k = age / 24, base = foot - f.ev.left * L.s;
        for (let i = 0; i < f.ev.rows; i++) for (const [x, d] of [[left, 1], [right, -1]] as const) { const yy = base - (i + 0.5) * L.s; glow(c, x, yy, L.s * 1.6, YOU, 1 - k); block(x + d * k * 46, yy - k * 34 - i * 4, L.s * 0.42 * (1 - k * 0.6), YOU, 1 - k); }
      } else if (f.ev.k === "land" && age < 22) {
        const k = age / 22, h = f.ev.rows * L.s;
        c.fillStyle = THEM; c.globalAlpha = 0.55 * (1 - k); c.fillRect(L.x, foot - h, L.s * BF_W, h); c.globalAlpha = 1;
        neon(c, (p) => { p.moveTo(L.x, foot - h); p.lineTo(L.x + L.s * BF_W, foot - h); }, THEM, 4, { a: 1 - k });
      } else if (f.ev.k === "bell" && age < 30) {
        const k = age / 30;
        neon(c, (p) => { p.moveTo(left, HEAD + L.y); p.lineTo(left, foot); p.lineTo(right, foot); p.lineTo(right, HEAD + L.y); }, "#FFFFFF", 6, { a: 1 - k });
      }
    }
  }

  private header(m: Match): void {
    const { me, cast } = this, s = m.seats[me]!, left = Math.max(0, Math.ceil(KIT.seconds - m.tick / 60)), duel = m.seats.length === 2, tg = targetOf(m, me), place = places(m);
    const flash = (i: number): boolean => this.fx.some((f) => m.tick - f.at < 20 && f.ev.k === "land" && f.ev.seat === me && f.ev.from === i), mineFlash = this.fx.some((f) => m.tick - f.at < 20 && f.ev.k === "send" && f.ev.from === me);
    const face = (i: number, size: number, ring: string): string => `<span class="face" data-face="${i}" style="width:${size}px;height:${size}px;box-shadow:0 0 0 2px ${ring}"><img alt="" src="${cast[i]!.face}"></span>`;
    const stack = (i: number): [number, number] => [bfStackHeight(m.seats[i]!.well.board), waitingOf(m.seats[i]!)];
    const clock = `<div class="mid"><b${left <= 10 ? " data-last" : ""}>${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}</b>${m.option === "bell" && left > 15 ? `<small>Bell ${Math.ceil((KIT.bell - (m.tick % KIT.bell)) / 60)}</small>` : ""}</div>`;
    const lit = (i: number): string => (m.option === "throw" ? lights(m.seats[i]!.charge) : "");
    const mine = `<div class="sd me"${mineFlash ? " data-flash" : ""}>${face(me, 34, YOU)}<span class="nm"><i>${duel ? cast[me]!.name : `You, ${nth(place[me]!)}`}</i><b>${s.score}</b>${lit(me)}</span>${tube(...stack(me), YOU, THEM, !!s.out)}</div>`;
    if (duel) {
      const o = 1 - me, r = m.seats[o]!;
      set(this.head, `${mine}${clock}<div class="sd riv"${flash(o) ? " data-flash" : ""}>${tube(...stack(o), THEM, YOU, !!r.out)}<span class="nm"><i>${cast[o]!.name}</i><b>${r.score}</b>${lit(o)}</span>${face(o, 34, r.out ? GONE : THEM)}</div>`);
    } else {
      this.head.dataset["room"] = "";
      const minis = m.seats.map((r, i) => (i === me ? "" : `<span class="mn"${r.out ? " data-out" : ""}${i === tg && !s.out && m.option !== "bell" ? " data-next" : ""}${flash(i) || s.waiting.some((l) => l.from === i) ? " data-flash" : ""}>${face(i, 24, r.out ? GONE : i === tg && m.option !== "bell" ? YOU : "#5A6890")}${r.out ? `<em>${nth(place[i]!)}</em>` : tube(...stack(i), THEM, YOU, false, 11, 36)}${m.option === "throw" && !r.out ? `<u data-n="${r.charge}"></u>` : ""}</span>`)).join("");
      set(this.head, `${mine}${clock}<div class="room">${minis}</div>`);
    }
  }

  private speak(m: Match): void {
    const { me } = this, s = m.seats[me]!, tg = targetOf(m, me), duel = m.seats.length === 2, next = s.waiting[0], rows = waitingOf(s), fresh = this.said && m.tick - this.said.at < 66 ? this.said : null;
    const wait = next ? Math.ceil(Math.max(0, next.at - m.tick) / 60) : 0;
    let tone = "plain", b = "", sub = "";
    if (s.out || m.over) { /* nothing to say */ }
    else if (fresh) [tone, b, sub] = [fresh.tone, fresh.b, fresh.s];
    else if (next) [tone, b, sub] = ["them", this.tight ? plural(rows) : `${plural(rows)} ${wait ? `in ${wait}` : "now"}`, this.tight ? (wait ? `in ${wait} s` : "landing now") : m.option === "throw" ? "Clear to cancel" : "Clear 2 to cancel"];
    else if (m.option === "bell" && m.tick < (KIT.seconds - 15) * 60) { const lead = bellLead(m, me); [tone, b, sub] = lead > 0 ? ["you", `${lead} ahead`, "at the bell"] : lead < 0 ? ["them", `${-lead} behind`, "at the bell"] : ["plain", "Level", "at the bell"]; }
    else if (m.option === "trade" && s.streak > 0) [tone, b, sub] = ["you", "Streak", this.tight ? "next +1" : "Clear again: +1"];
    else if (!duel && tg >= 0 && m.option !== "bell") [tone, b, sub] = ["plain", this.name(tg), this.tight ? "is next" : "gets your next hit"];
    const key = this.throwKey, throwing = m.option === "throw" && !s.out && !m.over;
    key.hidden = !throwing;
    if (throwing) {
      const n = s.charge >= KIT.charge ? KIT.full : s.charge, side = key.dataset["side"] !== undefined;
      key.dataset["on"] = n ? (s.charge >= KIT.charge ? "full" : "on") : "off";
      set(key, `<b>${n ? `Throw ${n}` : "Throw"}</b>${side ? `<small>${n ? (duel ? "Swipe up" : `to ${this.name(tg)}`) : "Clear to light"}</small>` : `<small data-tone="${b ? tone : "plain"}">${b ? b : n ? (duel ? "or swipe up" : `to ${this.name(tg)}`) : "Clear to light"}</small>`}`);
      if (!side) b = "";
    }
    this.words.dataset["tone"] = tone;
    this.words.dataset["lift"] = throwing ? "1" : "0";
    set(this.words, b ? `<b>${b}</b><small>${sub}</small>` : "");
  }
}
