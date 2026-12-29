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
