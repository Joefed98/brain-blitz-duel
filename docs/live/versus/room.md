# A whole room at one table (3 to 16)

The rules Common Ground and Trio share when a room plays them live. What is on the table, and what counts as an answer, is on each
game's own page: [common-room.md](common-room.md) and [trio-room.md](trio-room.md). The rules are one file,
`src/lib/live/games/party/party.ts`.

## The idea: one each

A race to claim things from one table has one fault with many people: the quickest eye takes everything and the rest watch. So a
match is a run of short **deals**, and **in a deal each player can take one answer and no more**. The quickest person in the room has
theirs in two seconds and is done. What is left is a race among everybody else, then among those who are left after that. It is
musical chairs: the last chair is the exciting one, and the strong player is never in it.

There are always **fewer answers than players**: half the room and one more, eight at the most.

| Players | 3 | 4 | 5 | 6 | 8 | 10 | 12 | 14 to 16 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Answers in a deal | 2 | 3 | 3 | 4 | 5 | 6 | 7 | 8 |

## Points

- **The first to take an answer in a deal has 3, the second 2, everybody after them 1.**
- **The last deals count double, and the very last triple.** With a first worth 9 at the end, last place is still playing for a
  good finish, and the leader can't stop trying.
- **A wrong claim costs points** (one at Trio, two at Common Ground, and double or triple in the deals that count so; never below
  nought) and three seconds. **A second wrong claim in the same deal** puts you out of
  that deal. Guessing is worse than looking (the figures are below).
- **A claim on something just taken costs nothing.** You were late, not wrong, and you still have your one to take.
- A deal ends when its answers are gone, when everybody still playing has one or is out, or when its clock runs out.

## Fair for everybody

- Everybody sees the same table in the same places. No rule looks at a seat number.
- A claim counts at the moment it was made, for up to 0.3 s of a slow line. Claims on one answer in the same sixtieth of a second
  are a **dead heat**: all of them have it, at the same points. Two different answers taken in the same sixtieth share the place too.
- Somebody whose line drops keeps their points and is out of it until they are back; the deal doesn't wait for them, and they don't
  take up one of its answers from the next deal on. Nobody new comes in after the half-way point.

## Reading it with sixteen at once

- **The room's faces stand in a strip over the table**, in the order of the match, points under each. The order changes only between
  deals, so nobody moves while you look.
- When somebody takes an answer, two things happen and no more: **their face lights with what they won, and it lands on the thing they
  took.** You are cyan, everybody else orange. No other movement, no list of events to read.
- One line says where the deal stands: how many are left, or that you have yours.
- A deal never has more than eight takes, and the first two are the only ones worth more than a point, so the pace never reaches
  sixteen things at once however many play.
- Once you have yours, the table stays in view: you watch who gets the last one.

## The header

You, your place and points on the left; the deal's clock in the middle; the leader on the right, or the player behind you when you lead.

## The round's score, out of 200

Two halves. **100 × points ÷ a good match's points** (20 for Common Ground, 12 for Trio; no more than 100), and **100 × the share of
the room you finished ahead of** (level counts a half; nothing for nought points). The app works this out from the stored record. The
winner always has the most, as more points is never a lower score, and the scores follow the finishing order as in Hundred Metres.

## Level at the end

Level players share the place and the score. Nothing is played off: with up to sixteen people there is nearly always somebody level
with somebody.

## On the TV

The table is wide, with the faces in two columns beside it, eight a side, and the same lights and landings. The line at the bottom says
who was first and what the next deal is worth. It runs 0.4 s behind the phones, so nothing it shows is taken back.

## What was tried

Every number here is a trial value. Scripted rooms of 3, 8 and 16, from quick to slow, 30 to 60 matches each:

- With a table anybody may clear, the best of sixteen takes most of it. With one each, the best of sixteen has about 14 of
  Common Ground's points and the slowest 3 to 4; hardly anybody has nothing (3 in 100).
- Among equally good players, whoever is last at half time ends in the top half in a third to a half of matches.
- A player who only taps at random, as fast as the rules let them, loses to everybody in a room of three. At Trio they lose to about 95% of
  a room of eight and 80% of one of sixteen. At Common Ground, where one tap in four is right by luck at the start of a deal, a wrong
  tap at one point was not enough (they came in the middle of a room of eight), so it costs two: they now have under half the points of an honest
  player, and lose to about 70% of eight and 85% of sixteen.
