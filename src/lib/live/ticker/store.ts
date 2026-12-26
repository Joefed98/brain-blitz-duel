/**
 * Between the room's live feeds and the event ticker: a packet the race feed kept, Apex's own positions and a recorded
 * ranked rival's shown score go to the ticker on screen, if there is one; how this phone's own run ended goes the other way,
 * into its packet. Imports only types, so a feed that calls it reaches no screen.
 */
import type { LivePacket } from "../packet";

/** The score block's own answer about a recorded rival (RatedFrameScore.tsx), already hidden when the rules hide it. */
export interface RivalAnswer {
  round: number;
  score: number | null;
  finished: boolean;
  hidden: boolean;
}

export interface TickerSink {
  packet(p: LivePacket, nowMs: number): void;
  place(seat: string, s: number): void;
  rival(a: RivalAnswer): void;
}

let sink: TickerSink | null = null;
let out = false;

export function setTickerSink(next: TickerSink | null): void {
  sink = next;
}
export function tickerHear(p: LivePacket, nowMs: number): void {
  sink?.packet(p, nowMs);
}
export function tickerPlace(seat: string, s: number): void {
  sink?.place(seat, s);
}
export function tickerRival(a: RivalAnswer): void {
  sink?.rival(a);
}
/** Set from this phone's own stored result for the live round, cleared with the round. */
export function setTickerOut(next: boolean): void {
  out = next;
}
export function readTickerOut(): boolean {
  return out;
}
