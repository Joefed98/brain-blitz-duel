/**
 * Rally live's own switch (30 Dec 2026; docs/live/server-plan.md section 19). Off: no room is dealt a live Rally, whatever else is
 * on, so the live server can be put up and tried on joulz.uk without a player seeing it. On at the test address
 * (scripts/test-address/config.ts). It needs LIVE_FIELD_ENABLED and the live server's own switch as well. Joe's to turn on.
 */
export const LIVE_RALLY_ENABLED: boolean = false;
