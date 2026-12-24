# Rooms and lobby (24 Dec 2026)

Joe's picks from `docs/design/mockups-dec-2026/rooms-lobby/` (branch `codex/rooms-lobby-dec23`, PR 845), as built.
Presentation only: joining, seats, the host's powers, settings, reconnecting and the server are unchanged.

| Screen | Pick | Where |
|---|---|---|
| Create or join | A, a stronger picture | `src/routes/rooms.tsx`, `public/rooms/captain-seats.webp` |
| Lobby, up to 10 players | C's seat ring, a little bigger, with the code inside; A's order below | `LobbyParts.tsx`, `RoomLobby.tsx` |
| Lobby, 11 to 16 players | A's code-first header and the 16-part strip | the same |
| Match found | A, lit brighter | `RatedMatchScreens.tsx` `VsScreen` |
| Finished early | A, the roll call | `LiveStandings.tsx` |
| Connection lost | A, over the game | `ConnectionLost.tsx` |
| TV | today's, on the new background | `TvScreen.tsx`, `src/routes/tv.tsx` |

Styles: `src/polish-layout/rooms-lobby.css`. Background: `.jz-results-bg` (`PhoneShell results`), the results screens' own.
Pictures: `bun scripts/shots/rooms-lobby-shots.ts <out dir> [name filter…] [--at=375x667,390x844] [--light] [--scale=2]`.

## The picture on the Rooms page

`hero/` draws it: the final Captain (`src/lib/three/captain3d.ts`, on `claude/looks-foundations-dec24` until that merges)
on a stage ringed by sixteen balls in the players' colours. On a branch that has him:

    bun docs/design/rooms-lobby/hero/bake.ts <out prefix> ease:0.0 0 1.5

then crop the picture to its edges and save it as WebP, quality 86.
