/**
 * When Practice last sent an answer to the server, on this device's clock: where that run's Joules start (the finish's
 * Joules line). Kept from the send, not from when the finish opened, so a long finish still counts it and the run
 * before never does.
 */
let sentAtMs: number | null = null;

export function notePracticeSent(): void {
  sentAtMs = Date.now();
}

export function practiceSentAt(): number | null {
  return sentAtMs;
}
