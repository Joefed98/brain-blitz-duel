/**
 * Puck Rush live's own switch (24 Dec 2026; docs/live/puck-rush.md). Off: no room is dealt it, and no phone says it can
 * play it (lib/live/match/gate.ts, screens.ts). It needs the live server's own switches on as well, which are off too. A joulz.uk
 * build made for the rooms Joe hosts turns it on in passing (scripts/live-hosts/plugin.ts), and never here. Joe's to turn on.
 */
export const LIVE_PUCK_RUSH_ENABLED: boolean = false;
