/**
 * The runs of a round the TV may show being played, kept on the server until each piece can help nobody (pictured.ts;
 * docs/live/tv-show.md "Live pictures"). A piece goes to the TV once everyone still playing has reported that tick and, on a
 * course, has been as far along it. Nothing goes earlier "marked don't show yet": what isn't here yet can't be seen.
 *
 * So one player who says nothing, or is far behind, holds the pictures back, and the TV goes without. In memory for the round
 * alone; if the object forgets, the round has no more pictures. Pure.
 */
import type { PictureKind } from "./pictured";
import type { ShowPiece } from "./protocol";

type Piece = Omit<ShowPiece, "at">;
interface Run {
  /** Inputs held, in an unbroken line from the first. */
  n: number;
  /** As far as the player has said they are, in ticks and along the course. */
  tk: number;
  at: number;
  sent: Piece[];
  waiting: { piece: Piece; at: number }[];
  /** Characters kept; past the most, nothing more of this run is. */
  size: number;
}

/** About three times the longest run there is. */
export const RUN_CHARS_MOST = 400_000;
const count = ({ e, p }: Piece): number => {
  const text = e ?? p ?? "";
  return text ? text.split(",").length : 0;
};

export class HeldRuns {
  private readonly runs = new Map<number, Run>();

  clear(): void {
    this.runs.clear();
  }

  /** One player's piece. One that leaves a gap after what is here still says how far they are. */
  take(slot: number, { at, ...piece }: ShowPiece): void {
    const run = this.runs.get(slot) ?? { n: 0, tk: 0, at: 0, sent: [], waiting: [], size: 0 };
    this.runs.set(slot, run);
    const newer = piece.tk > run.tk;
    run.tk = Math.max(run.tk, piece.tk);
    run.at = Math.max(run.at, at ?? 0);
    const end = piece.n + count(piece);
    const size = (piece.e ?? piece.p ?? "").length + 24;
    if (piece.n > run.n || (end <= run.n && !newer) || run.size + size > RUN_CHARS_MOST) return;
    // The phone began again (its page was loaded anew): another run, so there is no picture of this player any more.
    if (piece.n === 0 && run.n > 0) {
      Object.assign(run, { size: Infinity, sent: [], waiting: [] });
      return;
    }
    run.n = Math.max(run.n, end);
    run.size += size;
    // A course's piece that doesn't say where it is waits for ever, and so does all that follows it.
    run.waiting.push({ piece, at: at ?? Infinity });
  }

  /**
   * What may go now, to a TV that has had the rest. `running`: everybody still playing, each of whom holds the others back;
   * a player who is home, or away and saying nothing, holds back nobody, and has no picture either.
   */
  released(kind: PictureKind, running: readonly { slot: number; away: boolean }[]): [number, Piece][] {
    const out: [number, Piece][] = [];
    const mine = running.flatMap(({ slot, away }): { slot: number; run: Run | null }[] => {
      const run = this.runs.get(slot);
      return run ? [{ slot, run }] : away ? [] : [{ slot, run: null }];
    });
    if (!mine.length || mine.some(({ run }) => !run)) return out;
    const tk = Math.min(...mine.map(({ run }) => run!.tk));
    const at = kind === "place" ? Math.min(...mine.map(({ run }) => run!.at)) : Infinity;
    for (const { slot, run } of mine) {
      while (run!.waiting.length && run!.waiting[0]!.piece.tk <= tk && (kind === "clock" || run!.waiting[0]!.at <= at)) {
        const { piece } = run!.waiting.shift()!;
        run!.sent.push(piece);
        out.push([slot, piece]);
      }
    }
    return out;
  }

  /** For a TV that has just come: all that has gone already, by player. */
  gone(running: readonly { slot: number }[]): [number, Piece][][] {
    return running.map(({ slot }) => (this.runs.get(slot)?.sent ?? []).map((piece): [number, Piece] => [slot, piece])).filter((s) => s.length);
  }
}
