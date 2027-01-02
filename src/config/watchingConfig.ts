/**
 * Watching a match (2 Jan 2027, docs/rooms-tv-jan2.md): the signed design D for a player who has finished, and for a friend.
 *
 * false (today): following in a room is as it was (src/components/live/FollowView.tsx), no friend may look on, and no phone sends
 * anything new. A build asked to has it (scripts/room-features/plugin.ts), and even then only in rooms whose host the database lets in.
 */
export const WATCHING_ENABLED: boolean = false;
