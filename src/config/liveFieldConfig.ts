/**
 * The switch for live games (24 Dec 2026; docs/live/server-plan.md). Off: no screen, room, practice or rated game offers or
 * deals one, no ticket is given out and the settle address isn't there (src/server.ts). The live Worker (workers/live/) has
 * its own switch, `LIVE_FIELD`, also off, and has never been deployed. Both are Joe's to turn on.
 */
export const LIVE_FIELD_ENABLED: boolean = false;
