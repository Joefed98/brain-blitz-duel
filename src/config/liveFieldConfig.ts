/**
 * The switch for live games (24 Dec 2026; docs/live/server-plan.md). Off: no screen, room, practice or rated game offers or
 * deals one, no ticket is given out and the settle address isn't there (src/server.ts). The live Worker (workers/live/) has
 * its own switch, `LIVE_FIELD`, also off, and has never been deployed. Both are Joe's to turn on.
 */
export const LIVE_FIELD_ENABLED: boolean = false;

/**
 * The same for a whole room's match on one field (docs/live/server-plan.md section 12): no ticket and no settle address while
 * it is off. The Worker's own switch is `LIVE_CROWD`.
 */
export const LIVE_CROWD_ENABLED: boolean = false;

/**
 * The show channel (docs/live/server-plan.md section 13): one connection that pushes the room to its TV. Off: the TV asks every
 * 2 seconds as it always has, no phone opens a line, and the app's address for it isn't there. The Worker's is `LIVE_SHOW`.
 */
export const SHOW_CHANNEL_ENABLED: boolean = false;
