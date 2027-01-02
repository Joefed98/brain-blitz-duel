# Bans and picks in rooms (2 Jan 2027)

Before a room plays, its players ban games they don't want and pick games they do. The host turns it on ("Draft" in the room's settings); a room without it is exactly as before. Joe's signed draft (13 Dec 2026, Wave 2 gallery, PR 705, `r2-draft` and `02-draft-a-tv`) is the room of two; three or more is new.

**Switch:** `ROOM_DRAFT_ON` in `src/config/roomDraftConfig.ts`, off as shipped and independent of `ROOM_FORMATS_ON` (checks stand it in with `__DUELZ_ROOM_DRAFT__`). **Era:** `roomPreDraft` in `DEAL_PINS`; drafts dealt since carry `rev: 2`. **Migration:** `20270102100000_room_bans_and_picks.sql`, to be applied before the switch is turned on.

## One system

It is the 1v1 draft built in stage 9 PR 5, taken further: the same stored token (`extra:draft`), the same public state (`duels.format_state.draft`), the same phases (`draft`, `draft_reveal`), the same private choices table as the veto (`room_choices`) and the veto's own tie rule (`vetoOutcome`). A draft takes the place of the veto, the underdog's pick and the Mystery round; it goes with Classic or Knockout.

## Two players: the signed draft

- Seven games. Ban, ban, pick, pick: one each, in turn. The seed chooses who goes first.
- 10 seconds a turn. A turn that runs out is the room's: the seed takes one of the open games.
- The decider is drawn by the seed from the three left, and shown at the end with a light that runs over them.
- Best of three, ranked by games won, over as soon as one player has two.
- Worst case, every turn run out: about 48 seconds.

## Three to sixteen

1. **Everyone bans at once (10 s)** from the same twelve games. Changeable until locked in. The three most-banned go; a game nobody banned never goes. Equal on bans at the cut: the seed settles it, shown as a light over the tied games.
2. **The bans are in** (about 3 s): the counts, then the strikes. Counts only. Who banned what is never shown, and deleted when the draft ends.
3. **Everyone picks at once (10 s)** from the games left. The most-picked play, up to six rounds; ties by the seed.
4. **The line-up** (up to 6 s), a card at a time with who picked each: fewest picks first, **the room's favourite last**.

A step ends as soon as everyone has locked in. Somebody who does nothing has no ban and no pick, and holds nobody up; rounds nobody picked are filled by the seed. Somebody who leaves takes their choices with them. Worst case: under 40 seconds.

A room of more than six rounds drafts six; the room draws the others itself, and they play first. There's no Joulz final round in a draft room: the players choose the last game.

## Scouting

The reason to know each other's strengths. Each player's average over their last ten scores in a game, in finished rooms of the last 90 days and at this room's level. From three scores up, never a single score. Worked out once when the room starts and stored with the draft, so every phone and the TV show the same figures. Two players: "Your edge" and "Theirs", with both averages on every row. More: the player to beat under each game, and "Watch: Priya at Coral Pop 188. Your best: Box Six 182." A failure or a slow read (1.5 s) leaves it out; the draft goes on.

## The rule that holds

- The shown games come from the room's seed at the start, and every shown game is built and held on the server (`duel_secrets`) then.
- Choices are stored once by `cast_room_draft`, in the window, for a game in the draft, by a player in the room.
- The server moves each step on (`room_draft_next`, `close_room_lineup`), compare-and-set, so any number of phones asking does it once.
- The rounds are a pure function of the seed and the stored choices (`rules.ts`: `draftGames`, `groupBans`, `groupLineup`). Phones only display it; the tie's light and the decider's are drawn from what is already decided.

## Where it is

| What | Where |
|---|---|
| Rules, ties, line-up | `src/lib/duel/roomFormats/rules.ts` |
| Two players: state, turns, timings | `roomFormats/draft.ts`, `draft.server.ts` |
| Three or more: state, steps, timings | `roomFormats/groupDraft.ts`, `groupDraft.server.ts` |
| Scouting | `roomFormats/draftScout.ts`, `room_draft_scout` (SQL) |
| Words the phone and the TV share | `roomFormats/draftView.ts` |
| Phone screens | `src/components/duel/formats/DuelDraft.tsx`, `GroupDraft.tsx`, `src/polish-layout/room-draft.css` |
| TV | `src/components/tv/TvDraft.tsx`, the `tvd-` rules in `tv.css` |
| Checks | `room-draft-check` (rules, the era, old deals), `room-draft-flow-check` (the server on PostgreSQL) |
| Old deals | `scripts/fixtures/room-draft-old-deals.json`, recorded on the commit before this (`scripts/room-draft-old-deals.ts`) |
| Pictures | `bun scripts/shots/room-draft-shots.ts` |

## Against the signed pictures

- 10 seconds a turn, not 15, so four missed turns still fit under a minute.
- Averages (0 to 200) where the picture had Ranked ratings: rooms have none.
- "The draft · Best of 3" and the room's picks where it said "Ranked".
- Phone: each player's colour is a ring and an underline, and the words stay white, because a player may choose a colour that can't be read as text. A name too long for its column reads "Them" there, and is whole at the top.
- Phone: chat and the room's menu, which every room screen has.
- Phone: "Match starts in 3" where it said "Game 1 · Meteor starts in 3": Prepare to Duel comes next.
- Phone and TV: a game the room took for somebody says "time ran out".
- TV: the title is in sentence case and white, with the player's colour as a bar under it. Small words are 28 px, the TV's minimum.
- TV: each player's line says their best game where it had their tier.
- Game pictures are today's.
