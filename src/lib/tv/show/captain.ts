/**
 * The Captain as the host (docs/live/tv-show.md): his written lines, in the one place where his facts stand, for a few seconds
 * each. The lines are those of the signed script (host.md, "One round, line by line") and the app's own commentary that is not
 * said to one player (sound/commentaryLines.ts); they never say a name or a number. None comes back in a room until the others
 * for its moment have been used. Captions only.
 */
import { COMMENTARY_LINES, type CommentaryMoment } from "@/lib/sound/commentaryLines";
import { standingsMoment } from "@/lib/sound/commentary";
import { LANE_COUNT_MS } from "@/lib/duel/raceLanes";
import { LAST_MS, LANES_FROM_MS, LINEUP_SHOW, STAND, winnerPlan, type Now, type ShowView } from "./model";

/** As the commentary on the phones: never two within `apart`, and no more than five in a round. A moment gone by isn't spoken of. */
export const LINE = { shown: 3_000, apart: 20_000, most: 5, late: 1_500 } as const;
/** When the title's own fact has been read. */
const TITLE_FROM = 1_200;
/** Only the words that suit anybody in the room: the rest speak to the player whose phone it is. */
const YOURS: ReadonlySet<string> = new Set(["voice.cm.standingsClimb.2", "voice.cm.standingsSlip.1", "voice.cm.standingsSlip.2"]);

const ours = (moment: CommentaryMoment): string[] => COMMENTARY_LINES.filter((l) => l.moment === moment && !YOURS.has(l.id)).map((l) => l.text.replace(/'/g, "’"));
const SCRIPT = {
  again: ["We’ve been here before."],
  title_vertigo: ["Don’t look down."],
  title_final: ["No pressure. Everyone’s watching."],
  sixty: ["We have movement."],
  lead: ["New name on top."],
  climb: ["Where did that come from?"],
  reveal_vertigo: ["That, my friends, was a ball on a wall."],
  closing: ["I’ve had closer shaves, but not many."],
} as const;
export type Pool = keyof typeof SCRIPT | CommentaryMoment;
export function linesFor(pool: Pool): readonly string[] {
  if (pool in SCRIPT) return SCRIPT[pool as keyof typeof SCRIPT];
  const said = ours(pool as CommentaryMoment);
  return pool === "standingsFinal" ? [...SCRIPT.closing, ...said] : said;
}

/** What there is to say a line about now: the moment's own name, so it is asked about once, and its pool. */
export function lineAsk(view: ShowView, now: Now, left: number | null, seen: { moved: boolean; leads: number; climbed: boolean; cut: boolean }): { key: string; pool: Pool } | null {
  const { beat, since } = now;
  const r = view.round;
  const just = (from: number) => since >= from && since < from + LINE.late;
  switch (beat) {
    case "lineup":
      return (view.show.games ?? 0) >= 2 && just(view.show.again ? LINEUP_SHOW.short : LINEUP_SHOW.line) ? { key: "again", pool: "again" } : null;
    case "intro":
      if (!just(TITLE_FROM)) return null;
      if (view.game?.type === "vertigo") return { key: `title:${r}`, pool: "title_vertigo" };
      return r >= view.roundCount && r > 1 ? { key: `title:${r}`, pool: "title_final" } : null;
    case "live":
      // The clock has the last ten, and a close look has its own fact.
      if (view.show.dark || seen.cut || (left !== null && left <= LAST_MS + LINE.shown)) return null;
      if (seen.climbed) return { key: `climb:${r}`, pool: "climb" };
      if (seen.leads) return { key: `lead:${r}:${seen.leads}`, pool: "lead" };
      return seen.moved ? { key: `sixty:${r}`, pool: "sixty" } : null;
    case "lanes":
      return view.game?.type === "vertigo" && just(LANES_FROM_MS + LANE_COUNT_MS) ? { key: `reveal:${r}`, pool: "reveal_vertigo" } : null;
    case "standings": {
      if (!just(STAND.line)) return null;
      const rows = view.standings.map((s) => {
        const before = view.previousStandings.find((p) => p.slot === s.slot);
        return { slot: s.slot, position: s.position, previousPosition: before?.position ?? null, total: s.total, ...(view.placings ? { points: s.total } : { roundScore: s.total - (before?.total ?? 0) }) };
      });
      const pool = standingsMoment(rows, 0, r, view.roundCount) ?? (rows.length > 2 && r > 1 && rows.some((s) => s.previousPosition !== null && s.previousPosition - s.position >= 2) ? "standingsClimb" : null);
      return pool ? { key: `standings:${r}`, pool } : null;
    }
    case "winner":
      return view.show.story && just(winnerPlan(view).secondName + 2_500) ? { key: "story", pool: view.show.story } : null;
    default:
      return null;
  }
}

/** Which of `pool` comes next: the same on every TV of the room that has heard the same. */
function pick(lines: readonly string[], seed: string): string {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return lines[(h >>> 0) % lines.length]!;
}

/** Where the lines a room has heard are kept, so that a TV opened again still knows them. */
export interface LineStore {
  read(): string[];
  write(said: readonly string[]): void;
}

export class CaptainLines {
  private readonly asked = new Set<string>();
  private said: string[];
  private on: { text: string; at: number; beat: string } | null = null;
  private round = -1;
  private count = 0;

  constructor(private readonly room: string, private readonly store: LineStore) {
    this.said = store.read();
  }

  /** What he says now, if anything; `ask` is what there is to say something about. */
  line(ask: { key: string; pool: Pool } | null, beat: string, round: number, now: number): string | null {
    // The room plays again: its moments are new, its lines are not.
    if (round < this.round) this.asked.clear();
    if (round !== this.round) this.count = 0;
    this.round = round;
    if (ask && !this.asked.has(ask.key)) {
      this.asked.add(ask.key);
      const all = linesFor(ask.pool);
      if (all.length && this.count < LINE.most && (!this.on || now - this.on.at >= LINE.apart)) {
        const fresh = all.filter((l) => !this.said.includes(l));
        if (!fresh.length) this.said = this.said.filter((l) => !all.includes(l));
        const text = pick(fresh.length ? fresh : all, `${this.room}:${ask.key}`);
        this.said = [...this.said, text];
        this.store.write(this.said);
        this.on = { text, at: now, beat };
        this.count++;
      }
    }
    return this.on && this.on.beat === beat && now - this.on.at < LINE.shown && now >= this.on.at ? this.on.text : null;
  }
}

/** The TV's own tab remembers, by room. */
export const tabLines = (room: string): LineStore => {
  const key = `joulz-captain:${room}`;
  return {
    read() {
      try {
        const kept: unknown = JSON.parse(sessionStorage.getItem(key) ?? "[]");
        return Array.isArray(kept) ? kept.filter((l): l is string => typeof l === "string") : [];
      } catch {
        return [];
      }
    },
    write(said) {
      try {
        sessionStorage.setItem(key, JSON.stringify(said));
      } catch {
        // A TV that keeps nothing may say a line again after a reload.
      }
    },
  };
};
