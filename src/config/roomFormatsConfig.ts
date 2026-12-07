/**
 * Room formats (stage 9, docs/stage9-rooms-tournaments/README.md): knockout rooms and the extras (veto, the
 * underdog's pick, the Mystery round, the 1v1 draft).
 *
 * false (today): the room settings sheet shows no Format or Extras, and the server refuses any format token, so every
 * room plays exactly as before. The flows arrive in stage 9's PRs 2–5; Joe switches this on once they are all on main.
 * Checks and screenshots stand it in with `window.__DUELZ_ROOM_FORMATS__` (checkOverride.ts; never in production).
 */
export const ROOM_FORMATS_ON = false;
