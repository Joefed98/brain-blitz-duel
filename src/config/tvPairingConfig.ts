/**
 * Connect a TV (2 Jan 2027, docs/rooms-tv-jan2.md): the TV shows a code and a QR of its own, and a phone in the room claims it.
 *
 * false (today): joulz.uk/tv and the lobby's "Show on a TV" are exactly as they were, and the server refuses every pairing. A
 * build asked to has it (scripts/room-features/plugin.ts), and even then only for rooms hosted by an account the database lets in.
 */
export const TV_PAIRING_ENABLED: boolean = false;
