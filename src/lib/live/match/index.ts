/**
 * The live match server's pure core (Wave 0 PR 1, docs/wave-0/plan.md): the message format, the games it judges, the
 * per-seat judge, the room, the ticket and the log rebuild. No React, no Supabase, no Cloudflare: the phone (PR 4) and the
 * live Worker (PR 2) both import it.
 */
export * from "./protocol";
export * from "./games";
export * from "./replay";
export * from "./seatJudge";
export * from "./ticket";
export * from "./room";
