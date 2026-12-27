# Secret dice: a proposal for the live server plan

**For the live server session, to take into `docs/live/server-plan.md` after the deploy.** Written 27 December 2026 beside the Bluff mockups.
Nothing here is built, and this file changes nothing by itself.

**What Joe agreed (26 December 2026):** secret dice go into the server plan. **What he hasn't seen yet:** the way of doing it below. The
Bluff room rules it serves are on the second pass of the mockups, and are waiting for his view.

It was written against the plan as it stood on 26 December (sections 1 to 17) and the live code at `832248738`. File names below are from
there. Check them again before building.

## How to take it in

| Where in the plan | What to change |
|---|---|
| A new section, 18 if it is still free | Paste "The section" below |
| Section 10, the options | Option C: "Agreed for hidden dice, section 18. Blockzone's pieces are a separate decision" |
| Section 10, "Knowing what is coming" | Add Bluff: without section 18, every die on the table |
| Section 9, step 2 | "Anything one player may know and another may not never comes from the seed: section 18" |
| Section 12, the rules | A room's game may have secrets, and a moment when everybody answers at once: section 18 |

Then delete this file, so that there is one place to read.

---

## The section

### 18. Secrets: what one player knows and the others must not

Agreed by Joe on 26 December 2026. Not built. Bluff needs it first, for two players and for a whole room. Any later game with hidden
cards or tiles needs the same.

#### Why today's server can't do it

- **The seed goes to every phone**, in the ticket and in `start`. Every phone runs the same game, so it could work out every die.
- **A room sends its state whole** in `start`, to every phone that comes back and to a TV.
- **A second seed of the same size would not be enough.** A seed is 32 bits, about four billion values. A phone that knows its own dice
  could try them all, keep the one that fits after a few hands, and then read everybody's dice for the rest of the match.

#### The idea

**The game never holds a secret.** Its state says "seat 3 has three dice, unseen". The server alone can work out what they are. It
tells seat 3 privately, and tells everybody when the cups come off. That reveal goes into the match like a player's move.

So the state is the same on the server, on every phone, on a TV and in the replay. The checksum, the room's one shared frame,
`start` and coming back all stay as they are.

#### The rules

1. **The match key.** Both Workers already hold `LIVE_HMAC_KEY`. The match key is an HMAC-SHA-256 with it, over a fixed label of its own
   (`joulz-live-secret-1`) and the match's own terms: room, game index, round, game, rev and seed. It is 256 bits. Nothing new is stored, and the app can
   work it out again when it checks the match.
2. **One die at a time.** A die is an HMAC with the match key over the hand, the seat and the die's number, turned into a face without favouring any
   (draw again when the byte is 252 or more, then take the remainder by six). One die says nothing about another.
3. **The game asks, the server answers.** A game with secrets says from its state alone what is hidden now, whose it is, and when it opens. The
   server does the drawing.
4. **Dealt privately.** At the start of a hand each phone gets one small message with its own dice and nothing else. The shared frame
   still goes to everybody as it is.
5. **A reveal is part of the match.** When a call is settled, the server puts the dice into the next open tick as an event, and it is
   stored before anybody hears of it. The game counts from that event. Until it comes, a phone shows the call and waits: it can't guess.
6. **Never sent or written down:** the match key, and any die that hasn't been opened or isn't that phone's own. Not in a ticket, a
   frame, a log line, an error or the stored record.
7. **A TV and anyone watching** get no private message, ever. They see dice when the cups come off.
8. **Coming back.** A phone gets what it gets today, then its own dice for this hand again. After a restart the server works them out
   again, so nothing extra has to be saved.
9. **The same pause every time.** The reveal comes a fixed time after the call, whatever the dice are, so the wait says nothing.
10. **Older matches are untouched.** A game that declares no secrets sends, stores and replays exactly what it does now.

#### Answering in secret

Bluff has two moments when players answer at once and nobody may see the others' answers.

| Moment | Who | What exists |
|---|---|---|
| The opening bid, every hand | Two players | `sealed(state)` in the two-player contract does this. `openedTurnsGame` covers only the start of a match, so Bluff is a `FieldGame` of its own |
| Backing True or Lie! | Everybody but the bidder and the caller, in a room | Nothing. `CrowdGame` has no sealed moment |

For a room, the simplest way is to **hold the answers at the server and play them all on the tick the moment closes**. Nobody's copy has
to stand still, and the frame stays the same for everybody. It may say who has answered, never what. A later answer than the
close doesn't count.

#### Turns in a room

`CrowdGame` hears every seat all the time. Bluff at three or more needs three things there:

- **One seat on the spot**, with a clock (four seconds, a trial). Other seats' bids are dropped before the game and the record see them, as
  `counts` does for two players.
- **A clock that decides.** Out of time is a call.
- **A seat that has gone is passed over at once.** Its dice for this hand still count, because they were dealt. After ten seconds the
  seat leaves, and the next hand is dealt for those still there.

A whole match must be stored for a room, not each seat's own log, as section 12 already says for games where players affect each other.

#### Checking a finished match

The record holds the players' inputs and the reveals. A replay needs nothing else, so it works in a browser and long after. When the match
is stored, the app also works out every opened die from the key and holds the match back if one differs. It does this once:
after a change of `LIVE_HMAC_KEY` an old match still replays from its reveals.

#### How it is proved

- Play whole matches and read every message to every phone and TV. No unopened die that isn't that phone's own may be in any of them.
- Change another seat's dice and nothing else. Every message to this phone until the reveal must be the same, byte for byte.
- Drop and bring back each seat, a TV, and the server itself, in every part of a hand.
- Try to find the dice the way a cheat would: from the seed, the ticket and this phone's own dice.
- Each face comes up as often as the others, over a million dice.
- Matches of every game without secrets give the same records and the same frames as before.

#### What it doesn't stop

Two people in one room can tell each other their dice. A program can still work out the odds and suggest a bid.

#### Left out for now

- **Proof for players**: sending a fingerprint of the key at the start and the key at the end, so that anybody could check the dice were
  settled before the first bid. It can be added later.
- **Blockzone's pieces.** The same idea would hide them, but pieces come all the time, not once a hand, so a slow line would see some
  late. That is Joe's to decide on its own.

---

## The order to build it

1. Secrets for two players: the match key, the draw, the private message, the reveal event, the check when a match is stored. With a toy
   game in `scripts/live-field-toys.ts` and the proofs above.
2. Bluff for two on it, in friendly rooms.
3. Secrets, the sealed moment and turns in the room-sized match, with a toy game in `scripts/live-crowd-toy.ts`.
4. Bluff for a room.

Steps 3 and 4 wait for Joe's view of Bluff's room rules.

## For Joe, when it is taken in

- Is the method above right? He has agreed to secret dice, not yet to this way of doing it.
- Is a room's Bluff friendly only, with the game for two rated? That is the suggestion in the mockups, because a big table is mostly luck.
