/**
 * Live Blockzone's own switch (trade.ts; docs/live/games/blockzone.md). Off: no phone says it can play it and no round is dealt
 * live (match/gate.ts), on top of the framework's own switch (src/config/liveFieldConfig.ts) and the database's door. A build
 * for the rooms Joe hosts turns it on as it is made (scripts/live-hosts/plugin.ts); the line here stays off.
 */
export const BLOCKZONE_LIVE_ENABLED: boolean = false;
