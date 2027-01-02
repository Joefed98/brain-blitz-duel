# Hit Me

| Type id | Category in the record | Stamps dealt |
|---|---|---|
| `hitme` | Arcade · Cards & Board | `hitRev=1` |

Read with [Platform rules](../platform-rules.md). **Trial**: built 27 December 2026 from the pitch Joe chose; every line below waits for
Joe's play. **Agreed** and **Trial** are explained in the [README](../README.md). The proof and the scripted players' scores are in
[docs/arcade-standard/hitme.md](../../arcade-standard/hitme.md).

> **Changed 2 Jan 2027** (the difficulty pass, `hitRev` 3): Ships 70, Twenty-ones 110, Unhurt 20. Twenty-ones pay after the first 11, 15, 14
> and 16 ships they take (Easy to Expert) and are full at 21, 30, 31 and 32. Easy's and Normal's ships come slower, Hard's and Expert's
> faster. **Trial.** Where it differs from the record below, this is what rooms deal. [The page](../../arcade-standard/hitme.md) has the
> proofs.

## The run

- **75 seconds at most**; every ship is down the table before then, so the round ends when the table is clear or the lives are gone.
- **Flick the card in hand to one of four guns.** Each gun holds a hand. **21 fires it by itself** and goes through every ship in its lane,
  shields too. **Over 21 jams the gun for 5 seconds** and the hand is lost. A jammed gun takes no card and the card is kept.
- **Tap a gun to fire early**: 12 to 16 is one hit, 17 to 19 two, 20 three, on the nearest ships. Eleven or less cannot fire.
- **21 with two cards fires all four guns**: its own lane as any 21, one hit up each of the others, which also takes a shield off.
- Ships take one (red), two (orange) or three hits (purple). One that lands costs a life; there are three.
- **Two whole packs of 52, one after the other**, so what has gone says what is left. The counter by the deck says how many are left in this
  one and whether another follows. After the last card nothing more is dealt: the loaded guns can still fire, and when none can, the ships
  left come down at once.
- Nothing is random but the deal, and the deal is the same for everyone.

## Score

| Part | Max | How |
|---|---|---|
| Ships (core) | 90 | an even share for each ship shot down |
| Twenty-ones | 90 | an even share for each ship a 21 shoots down, up to the level's goal (a two-card 21's other guns count) |
| Unhurt | 20 | the lives left once every ship is dealt with |

A 21 through five ships pays five times one through one, and a 21 up an empty lane earns nothing: the skill is having the hand ready where
the ships are.

## Levels: each asks for one more skill

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| New | build 21 or fire early | ships that take more hits, no warning | shields: only a 21 breaks one | ships that swing into the next lane |
| Ships | 24 | 34 | 36 | 38 |
| Cards seen ahead | 2, and a tray turns red when the card would jam it | 1 | 1 | 1 |
| Ships by a 21 for 90 | 19 | 26 | 28 | 29 |
