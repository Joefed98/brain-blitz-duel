/**
 * The phone's record of play, sent while the round runs (fairRule.ts; only a puzzle that carries `fairRev`). The first draft
 * goes at once, then at most one every few seconds and faster in the round's last ten, always ending on the newest: so if
 * the round's own answer doesn't get through, the server already has what was played. Fire and forget: nothing on screen
 * waits for it, and one that fails goes again with the next.
 *
 * Pure (the caller passes the clock and the timer), so fair-commits-check drives it.
 */

export const COMMIT_EVERY_MS = 2_500;
/** In the round's last COMMIT_LAST_MS a lost answer costs the most. */
export const COMMIT_LAST_MS = 10_000;
export const COMMIT_LAST_EVERY_MS = 500;
/** An arcade run's log is long and only the newest is kept. */
export const COMMIT_RUN_EVERY_MS = 8_000;

export interface PlayRound {
  key: string;
  duelId: string;
  roundNumber: number;
  /** An arcade run: only its newest log is kept. */
  run: boolean;
  startedAt: number;
  /** When the phone's time-out sends the round's answer (server clock). */
  endsAt: number;
}

export interface CommitPayload {
  duelId: string;
  roundNumber: number;
  seq: number;
  answer: string;
  latestOnly: boolean;
}

export function commitGapMs(round: Pick<PlayRound, "run" | "endsAt">, now: number): number {
  if (round.run) return COMMIT_RUN_EVERY_MS;
  return round.endsAt - now <= COMMIT_LAST_MS ? COMMIT_LAST_EVERY_MS : COMMIT_EVERY_MS;
}

export function createPlayCommits(
  transport: (payload: CommitPayload) => Promise<unknown>,
  now: () => number,
  later: (run: () => void, ms: number) => unknown = (run, ms) => setTimeout(run, ms),
) {
  let current: { round: PlayRound; answer: string; sent: string | null; sentAt: number; seq: number; waiting: boolean; closed: boolean } | null = null;

  const send = () => {
    const c = current;
    if (!c || c.closed || c.answer === c.sent) return;
    const at = now();
    // Past the time-out the round's own answer is on its way.
    if (at >= c.round.endsAt) return;
    c.sentAt = at;
    // Hundredths of a second into the round, so the order holds across a reload.
    c.seq = Math.max(c.seq + 1, Math.floor(Math.max(0, at - c.round.startedAt) / 10));
    const answer = (c.sent = c.answer);
    transport({ duelId: c.round.duelId, roundNumber: c.round.roundNumber, seq: c.seq, answer, latestOnly: c.round.run }).catch(() => {
      if (current !== c || c.sent !== answer) return;
      c.sent = null;
      plan(c);
    });
  };

  const plan = (c: NonNullable<typeof current>) => {
    if (c.waiting || c.closed) return;
    const at = now();
    // A wait begun before the last ten seconds ends when they begin. (The first draft of a round goes at once.)
    const due = c.sentAt + commitGapMs(c.round, at);
    const fast = c.round.run ? due : Math.max(c.round.endsAt - COMMIT_LAST_MS, c.sentAt + COMMIT_LAST_EVERY_MS);
    const wait = Math.max(0, Math.min(due, fast) - at);
    if (wait <= 0) return send();
    c.waiting = true;
    later(() => {
      c.waiting = false;
      if (current === c) send();
    }, wait);
  };

  return {
    push(round: PlayRound, answer: string): void {
      if (!answer) return;
      if (current?.round.key !== round.key) current = { round, answer, sent: null, sentAt: -Infinity, seq: -1, waiting: false, closed: false };
      current.answer = answer;
      plan(current);
    },
    /** The round's own answer is going: nothing more to keep. */
    close(key: string): void {
      if (current?.round.key === key) current.closed = true;
    },
  };
}
