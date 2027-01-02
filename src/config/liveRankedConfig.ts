/**
 * Live rounds in Ranked (2 Jan 2027; docs/rated/live-ranked.md). Off: a ranked match is dealt, played and rated exactly as it
 * was, no phone says or asks anything, and no table of it is read. On, it is still only for two accounts that are both on the
 * list, while the door is open (src/lib/live/match/ranked.server.ts). It needs LIVE_FIELD_ENABLED and the game's own switch as
 * well. Joe's to turn on: `JOULZ_LIVE_RANKED=1` in front of a deploy turns it on in that build alone (scripts/live-hosts/ranked.ts).
 */
export const LIVE_RANKED_ENABLED: boolean = false;
