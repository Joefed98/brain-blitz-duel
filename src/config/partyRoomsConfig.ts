/**
 * Party rooms (24 Dec 2026; docs/live/server-plan.md section 15): a room of 3 to 16 around one TV.
 *
 * false (today): the server refuses a party room's settings, so no room is one and every room plays as before. Their
 * screens are the kind of room (2 Jan 2027, docs/rooms-tv-jan2.md): a build asked to has them (scripts/room-features/plugin.ts), and even
 * then only for rooms hosted by an account the database lets in (src/lib/roomFeatures/door.server.ts).
 */
export const PARTY_ROOMS_ON: boolean = false;
