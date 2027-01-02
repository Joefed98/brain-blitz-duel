/**
 * Curl Champ live: every number still on trial, in one place for Joe's tuning (docs/live/games/curl-champ.md). Plain data.
 * The ice, the stones, the delivery and the brushing are Curl Champ's own (src/lib/arcade/curling.ts), not copied here. Once
 * a room deals the game, a change needs the next curlChampLiveRev.
 */
export interface CurlChampLiveTuning {
  /** Stones each in an end, and the ends: after each the ice is cleared and the other player throws first. So with two, each has the last stone once. */
  stones: number;
  ends: number;
  /** The shot clock, seconds: from the ice at rest to the finger lifting off the stone. */
  shotSeconds: number;
  /** The clock shows 0 this many ticks before it really runs out, so a stone let go at 0 still reaches the server in time. */
  graceTicks: number;
  /** The opening stone: how long to throw it, and how often a tie is thrown again. */
  openerSeconds: number;
  openerRetakes: number;
  /** How long its winner has to choose the order. */
  chooseSeconds: number;
  /** How long an opener's result stays up, seconds: before a retake, or before the first turn. The first extra stone too, before it is lifted. */
  showSeconds: number;
  /** How long a finished end stays on the ice with its count, seconds, before the ice is cleared for the next. No shot clock runs. */
  countSeconds: number;
  /** A counting stone's points in the match's 0 to 200 score. */
  stoneScore: number;
  /** A level match: how many times one more stone each is thrown each on clear ice of their own, nearest the centre wins, before the draw stands. */
  extras: number;
  /** The same in a room's last round with the room level, where a draw settles nothing: how many pairs before even that stands. */
  deciderExtras: number;
  /** Ticks at the start of a turn that the shot clock doesn't count: the camera comes back to the thrower. */
  readTicks: number;
}

export const CURL_CHAMP_LIVE_TUNING: CurlChampLiveTuning = {
  stones: 3,
  ends: 2,
  shotSeconds: 10,
  graceTicks: 30,
  openerSeconds: 10,
  openerRetakes: 1,
  chooseSeconds: 6,
  showSeconds: 2,
  countSeconds: 3,
  stoneScore: 40,
  extras: 2,
  deciderExtras: 2,
  readTicks: 0,
};

/** curlchamp@2 (2 Jan 2027): the same match, a second more to read the ice, and a last round that is played on until somebody is nearer. */
export const CURL_CHAMP_LIVE_TUNING_V2: CurlChampLiveTuning = { ...CURL_CHAMP_LIVE_TUNING, deciderExtras: 4, readTicks: 60 };
