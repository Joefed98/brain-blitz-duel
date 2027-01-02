/**
 * Bans and picks in rooms (2 Jan 2027; docs/stage9-rooms-tournaments/draft.md): before a room plays, its players ban games
 * they don't want and pick games they do. A room of two plays Joe's signed draft; a bigger room bans together, then picks
 * together. The host turns it on in the room settings.
 *
 * Its own switch, apart from ROOM_FORMATS_ON (knockout and the other extras).
 *
 * false (today): the sheet offers no draft, the server refuses one and every room plays exactly as before.
 * Checks and screenshots stand it in with `window.__DUELZ_ROOM_DRAFT__` (checkOverride.ts; never in production).
 */
export const ROOM_DRAFT_ON = false;
