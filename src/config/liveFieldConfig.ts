/**
 * The switch for shared-field live games (live server stage 1, 24 Dec 2026; docs/live/server-plan.md). Off: no screen,
 * room, practice or rated game offers one, and nothing in the app imports src/lib/live/field/ (live-field-check). The
 * Worker (workers/live-field/) has its own switch, also off, and has never been deployed. Both are Joe's to turn on.
 */
export const LIVE_FIELD_ENABLED: boolean = false;
