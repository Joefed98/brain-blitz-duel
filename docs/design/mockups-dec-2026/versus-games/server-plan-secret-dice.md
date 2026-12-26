# For the live server plan: secrets

Joe agreed on 26 December 2026 that secret dice go into the server plan. The plan (`docs/live/server-plan.md`) lives on
`claude/live-consolidation-dec26`, which belongs to another session, so this is the text to add there. **Nothing here is built.**

It is option C of section 10 ("Keep the seed on the server"), narrowed to what Bluff needs first.

---

## 18. Secrets: what one player may know and another may not

Agreed by Joe, 26 December 2026. Not built. Bluff is the first game that needs it, for two players and for a whole room. Any later
game with hidden cards or tiles needs the same.

### The problem

Every phone is given the match's seed, and every phone runs the same game. So every phone could work out every hidden die. The
checksum has the same fault: it covers the whole state, so a phone that doesn't know the dice can't match it.

### The rules

1. **A second seed that never leaves the server.** The ticket carries the seed for what everyone may see. The secret seed is made
   when the match is, kept in the match object, and stored in the record when the match is over. It is never in a ticket, a frame, a log line
   or an error.
2. **Two parts to a state: public and private.** The game says which is which. `step` runs in full on the server. A phone runs it on
   the public part and its own private part only.
3. **Private things are dealt when they are due.** At the start of a hand each phone gets one small message with its own dice. In a room
   the shared frame stays public and is still written once and sent to everybody, so it costs no more. The private message goes
   once a hand to each seat, not ten times a second.
4. **The checksum covers the public part**, the same for everyone. A phone's own dice are checked apart, against its own message.
5. **Nothing about a secret shows in the timing.** The server sends the private messages for a hand together, and answers a call after
   the same pause whatever the dice are.
6. **A reveal is news.** When cups come off, the dice go into the record as an event on a tick. The replay reads them from there, and
   the app checks at the end that the stored secret seed gives the same dice.
7. **Coming back.** A phone that returns gets the public state and its own dice again. A TV gets the public state only, and never
   has a die before the reveal.
8. **Sealed answers.** Opening bids for two, and backing a side in a room, are held by the server until the moment closes. The frame
   says who has answered, not what.

### Also needed for Bluff in a room

`CrowdGame` hears every seat all the time. Bluff needs one seat on the spot with a clock (four seconds), a moment when every other
seat answers in secret (three seconds), and a seat that leaves to be passed over at once.

### An optional proof for players

At the start the server sends a hash of the secret seed, and at the end the seed. Anyone could then check that the dice were
settled before the first bid. Small to build. Not needed for a first version.

### How it is proved

- Play full matches and search every message sent to a phone for a die that isn't its own before the reveal. There must be none.
- Change another player's dice and nothing else: every message to this phone up to the reveal must be the same, byte for byte.
- Drop and return each seat, and a TV, in every part of a hand. Restart the server in each part too.
- Replay the stored match to the same result, with the secret seed and from the reveals alone.

### What it doesn't stop

Two people in one room can still tell each other their dice. A phone can still be helped by a program that works out the odds.

### Blockzone

The same rule would hide its next pieces, which section 10 calls a real advantage today. It is a separate decision: pieces come
all the time, not once a hand, so a slow line would see one late.
