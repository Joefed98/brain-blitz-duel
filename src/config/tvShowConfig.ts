/**
 * The TV game show (signed 25 Dec 2026; docs/live/tv-show.md): a room's television in the signed design, moved by the show
 * channel. Off: every TV and every phone is as it was, and the database isn't asked anything more. On, it is still only for
 * the rooms the database's door lets in (src/lib/tv/show/door.server.ts), and it starts shut. A build gets it with
 * `JOULZ_TV_SHOW=1` in front of the deploy (scripts/tv-show/plugin.ts). The live Worker's own switch for the channel is `LIVE_SHOW`.
 */
export const TV_SHOW_ENABLED: boolean = false;
