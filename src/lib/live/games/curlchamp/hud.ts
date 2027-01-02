/**
 * What live Curl Champ's screen says at a moment (docs/live/next-live, sheets k-01 to k-24): the header's ends, stones and shot clock, and the
 * words on the card. What every live game says is the kit's (../kit/hud.ts), but this game has a card, so the kit's words go on it
 * rather than over the ice. Pure but for its memory of when things changed: a check can drive it.
 */
import type { CurlGuide } from "@/lib/arcade/curlingGuide";
import type { MatchLineState } from "../../match/line";
import type { TurnsView } from "../turnsView";
import { FIELD_AWAY_MS } from "../../field/protocol";
import { LiveHud, QUIET_AFTER_MS, type StageHud } from "../kit/hud";
import type { CurlOpener } from "./opener";
import type { CurlTable } from "./game";
import { countedOf, type CurlLook } from "./look";
import { CURL_CHAMP_LIVE_TUNING_V2 as T } from "./tuning";

export type CurlView = TurnsView<CurlOpener, CurlTable>;
export type CurlCard = Pick<CurlGuide, "say" | "sub" | "tone">;
export interface Hud extends StageHud {
  /** This player's points and the rival's, a finished end's once it is counted. */
  points: readonly [number, number];
  /** "End 1", "of 2". */
  where: readonly [string, string];
  /** The stones each still has to throw, of how many, and who has the end's last one. */
  stones: readonly [number, number];
  of: number;
  last: "me" | "them" | null;
  /** Whose stone it is, and the whole seconds left to throw it. */
  on: "me" | "them" | null;
  clock: number | null;
  card: CurlCard | null;
  /** The opening stone's winner picks the order here. */
  pick: boolean;
  flash: "me" | "them" | null;
}

/** What a turn opens with (the stake, the other's lost stone) stays this long, ticks; then the card helps with the throw. */
const OPENS_TICKS = 240;
const LOST_TICKS = 130;
const BACK_MS = 2_500;
const COUNTS = ["No", "One", "Two", "Three", "Four"];
const seconds = (n: number): string => `${n} ${n === 1 ? "second" : "seconds"}`;

/** What `seat`, with the last stone of the last end, needs to win: how many must lie nearest. Null when its stone can't win it. */
export function winsWith(table: CurlTable, seat: number): number | null {
  const { left, banked, ends, extras, owner, sheet } = table;
  if (extras || ends < T.ends - 1 || left[seat] !== 1 || left[1 - seat] !== 0) return null;
  const need = Math.max(1, banked[1 - seat]! - banked[seat]! + 1);
  return need <= 1 + owner.filter((who, i) => who === seat && sheet.live[i]).length ? need : null;
}

export class CurlChampHud extends LiveHud<CurlView["state"]> {
  private quietBefore = false;
  private lostBefore = false;
  private awaySince: number | null = null;
  private back: { mine: boolean; at: number } | null = null;

  /** `guide`: what the guide says of this player's stone. `ghost`: the rival's aim is on the ice. */
  read(state: MatchLineState, v: CurlView | null, look: CurlLook | null, now: number, { guide = null, ghost = false }: { guide?: CurlGuide | null; ghost?: boolean } = {}): Hud {
    const base = this.stage(state, v && v.count, now);
    const me = Math.max(0, this.phone.seat);
    // The first stones are thrown unseen: no news of the other player's is no silence. Only the server saying they are away is.
    if (v && base.mode === "play" && !this.phone.settled?.openedAt) {
      this.awaySince = v.away ? (this.awaySince ?? now) : null;
      base.quiet = this.awaySince === null || now - this.awaySince < QUIET_AFTER_MS ? null : Math.max(0, Math.ceil((FIELD_AWAY_MS - (now - this.awaySince)) / 1000));
    }
    const hud: Hud = { ...base, points: [0, 0], where: ["First", "stone"], stones: [T.stones, T.stones], of: T.stones, last: null, on: null, clock: null, card: null, pick: false, flash: null };
    if (base.mode === "lost") this.lostBefore = true;
    else if (v && this.lostBefore && base.mode !== "elsewhere") {
      this.lostBefore = false;
      this.back = { mine: true, at: now };
    }
    if (this.quietBefore && base.quiet === null && base.mode === "play") this.back = { mine: false, at: now };
    this.quietBefore = base.quiet !== null;
    if (!v || !look) return hud;

    const { state: s, turn } = v;
    const { opener: o, play: { table, since, tick } } = s;
    const counted = s.openedAt ? countedOf(s) : null;
    const mine = look.seat === me;
    if (s.openedAt && look.kind !== "picked") {
      const closing = counted?.what === "end";
      const shown = counted && (closing || table.over) ? table.points : table.banked;
      hud.points = [shown[me]!, shown[1 - me]!];
      const extra = table.extras > 0 && !(closing && table.extras === 1);
      hud.where = extra ? ["Extra", "stone"] : [`End ${Math.min(T.ends, table.ends + (closing && !table.over ? 0 : 1))}`, `of ${T.ends}`];
      hud.of = extra ? 1 : T.stones;
      hud.stones = closing ? [0, 0] : [table.left[me]!, table.left[1 - me]!];
      const first = closing ? turn : table.began < 0 ? turn : table.began;
      hud.last = extra || closing ? null : first === me ? "them" : "me";
      if (closing) hud.flash = counted.gain[me] ? "me" : counted.gain[1 - me] ? "them" : null;
      else if (counted?.what === "pair") hud.flash = counted.near === null ? null : counted.near === me ? "me" : "them";
    }
    if (base.mode === "count" || base.mode === "resume" || base.mode === "wait") return hud;
    const running = look.s.phase !== 0;
    if (look.kind === "throw") {
      hud.on = mine ? "me" : "them";
      if (!running && v.clock !== null) hud.clock = Math.min(T.shotSeconds, v.clock);
    } else if (look.kind === "first" && !running) hud.clock = Math.max(0, Math.min(T.openerSeconds, Math.ceil(T.openerSeconds - (o.tick - o.since) / 60)));
    hud.pick = look.kind === "picked" && o.winner === me && o.first === null && base.mode === "play";
    hud.card = this.card(v, look, hud, { guide, ghost, me, counted, age: tick - since, now });
    return hud;
  }

  private card({ state: s, turn }: CurlView, { kind, seat }: CurlLook, hud: Hud, { guide, ghost, me, counted, age, now }: { guide: CurlGuide | null; ghost: boolean; me: number; counted: ReturnType<typeof countedOf>; age: number; now: number }): CurlCard | null {
    const { rival } = this;
    const { opener: o, play: { table } } = s;
    const say = (tone: CurlCard["tone"], text: string, sub = ""): CurlCard => ({ say: text, sub, tone });
    const aimed = (of: string): CurlCard | null => guide && { say: guide.say, sub: guide.sub.replace(/^Stone \d of \d\. /, of), tone: guide.tone };
    const running = hud.clock === null;
    const back = this.back && now - this.back.at < BACK_MS ? this.back : null;

    if (kind === "first") {
      if (hud.clock !== null && hud.clock <= 3 && !guide?.push) return say("red", seconds(hud.clock), "Throw, or you lose this stone");
      if (!running && o.tick - o.since < OPENS_TICKS && !guide?.push) return o.retakes ? say("gold", "Level. Throw again", "Nearest picks the order") : say("gold", "Nearest picks the order", "You both throw one, hidden till they stop");
      return aimed("");
    }
    if (kind === "waiting") return say("plain", o.sheets[me]!.live[0] ? "Yours has stopped" : "Yours is out of play", `Waiting for ${rival}’s`);
    if (kind === "picked") {
      const won = o.winner === me;
      if (o.first !== null) return o.first === me ? say("gold", "You throw first", `${rival} has the last stone`) : say("red", `${rival} throws first`, "The last stone is yours");
      const left = Math.max(0, Math.ceil(T.chooseSeconds - (o.tick - o.wonAt) / 60));
      const near = o.last && o.last[0] === o.last[1] ? (won ? "Level. The toss is yours" : `Level. ${rival} wins the toss`) : won ? "Yours is nearer" : `${rival} is nearer`;
      return won ? say("gold", near, `You choose. ${seconds(left)}`) : say("red", near, "They choose who throws first");
    }
    if (kind === "count") {
      if (!counted) return null;
      const next = turn === me ? `you first, ${rival} last` : `${rival} first, you last`;
      if (counted.what === "end") {
        const [a, b] = [counted.gain[me]!, counted.gain[1 - me]!];
        const sub = table.over ? "" : table.extras ? "Level. One more stone each" : `Next end: ${next}`;
        return a ? say("good", `You score ${a}`, sub) : b ? say("red", `${rival} scores ${b}`, sub) : say("plain", "Nobody scores", sub);
      }
      if (counted.what === "first") {
        const theirs = turn === me;
        if (!table.mark) return theirs ? say("good", `${rival}’s is out of play`, "Any stone in play wins it") : say("warn", "Yours is out of play", `${rival}’s stone is next`);
        return theirs ? say("red", "Nearer than this wins", "Your stone is next") : say("gold", `${rival} has to get nearer`, "Their stone is next");
      }
      return counted.near === null ? say("plain", "Level again", table.over ? "It’s a draw" : "One more stone each") : counted.near === me ? say("good", "Yours is nearer", "You win") : say("red", `${rival}’s is nearer`, `${rival} wins`);
    }
    const wins = seat === null ? null : winsWith(table, seat);
    const lost = table.call?.what === "timeout" && age < LOST_TICKS ? table.call.seat : null;
    if (seat === me) {
      if (guide?.push) return aimed("");
      if (hud.clock !== null && hud.clock <= 3) return say("red", seconds(hud.clock), "Throw, or you lose this stone");
      if (back?.mine) return say("good", "You’re back", "Your stone");
      if (!running && lost !== null && lost !== me) return say("gold", `${rival} ran out of time`, "Your stone");
      if (!running && age < OPENS_TICKS) {
        if (wins !== null) return say("gold", "For the match", `Your last stone. ${wins === 1 ? "Nearest" : `${COUNTS[wins]} nearest`} wins it`);
        if (table.extras) return say("gold", "Level. One stone each", "Nearest the middle wins");
      }
      return aimed(table.extras ? "" : `Stone ${T.stones - table.left[me]! + 1} of ${T.stones}. `);
    }
    if (hud.quiet !== null) return say("plain", `${rival}’s gone quiet`, "Their shot clock keeps running");
    if (back) return back.mine ? say("good", "You’re back", `${rival}’s stone`) : say("red", `${rival}’s back`, "Still their stone");
    if (lost === me) return say("warn", "Out of time", `${rival}’s stone`);
    if (running) return say("red", `${rival}’s stone`, "Watch where it stops");
    if (wins !== null && age < 2 * OPENS_TICKS) return say("red", "For the match", `${rival}’s last stone`);
    if (table.extras) return say("red", `${rival}’s extra stone`, "Nearest the middle wins");
    return say("red", `${rival}’s stone`, ghost ? "The red ring is where they’re aiming" : "They’re taking aim");
  }
}

