# Pull! `clayRev 15`: the check lines and the fixture row that changed

Approved 24 Dec 2026 (Joe has delegated check lines to his adviser) and made the same day. No limit moves and no assertion goes;
only the stamp and the body it is measured with.

## `scripts/clayshoot-agreed-check.ts`

| Line | Before | After |
| --- | --- | --- |
| 118 | `ok(p.clayRev === 14 && !s0.dp ...` | `ok(p.clayRev === 15 && !s0.dp ...` |
| 118, its label | `clayRev 14, no gold, streak or Overcharge` | `clayRev 15, no gold, streak or Overcharge` |
| 127 | `clayTallFlight(side[i]!, launchY[i]!, vx[i]!, vy[i]!)` | `clayTallFlight(side[i]!, launchY[i]!, vx[i]!, vy[i]!, s0.body)` |
| 197 | `... - Math.round(by)) <= 30)` | `... - Math.round(by)) <= s0.body!.r)` |
| 219 | `play({ type: "clayshoot", clayRev: 14, seed: ...` | `play({ type: "clayshoot", clayRev: 15, seed: ...` |

## `scripts/speed-demos-check.ts`

| Line | Before | After |
| --- | --- | --- |
| 11, comment | `(whackRev 8, tenRev 9, clayRev 14)` | `(whackRev 8, tenRev 9, clayRev 15)` |
| 25 | `import { CLAY_REV_AGREED } from` | `import { CLAY_REV_BODY } from` |
| 45 | `clayshoot: ["clayRev", CLAY_REV_AGREED]` | `clayshoot: ["clayRev", CLAY_REV_BODY]` |
| 99 | `p\.clayRev !== CLAY_REV_AGREED\) return null/.test(src), "Pull!'s demo plays only on clayRev 14 (older demos stop)"` | `p\.clayRev !== CLAY_REV_BODY\) return null/.test(src), "Pull!'s demo plays only on clayRev 15 (older demos stop)"` |
| 100 | `CLAY_REV_AGREED === 14, "the rules' stamps are 8, 9 and 14"` | `CLAY_REV_BODY === 15, "the rules' stamps are 8, 9 and 15"` |
| 114 | `whackRev 8, tenRev 9 and clayRev 14, each` | `whackRev 8, tenRev 9 and clayRev 15, each` |

With them, `src/lib/duel/introDemo.functions.ts:366` (and its import): `p.clayRev !== CLAY_REV_AGREED` is now
`p.clayRev !== CLAY_REV_BODY`. The demo saved in the app today is on clayRev 14, so Pull!'s intro shows its still picture until
the new row is saved ("Save intro demos", run by hand).

## `scripts/deal-identity-lib.ts` and `scripts/deal-identity-check.ts`

| Line | Before | After |
| --- | --- | --- |
| lib 157, the end of `POST_RECORDING_PINS` | `"poolPreCue", "sportsPreControls"];` | `"poolPreCue", "sportsPreControls", "clayPreBody"];` |
| check 184 | `ok(names.size === 215, ...215 era switches` | `ok(names.size === 216, ...216 era switches` |

The new pin is newer than the check's recording, like the others in that list, and it makes one more era switch (changed under
Joe's rule of 24 Dec for a count). The check then fails only the lines its base branch fails.

## `scripts/fixtures/speed-demos.json`, Pull!'s row only

| | Before | After |
| --- | --- | --- |
| `puzzle.clayRev` | 14 | 15 |
| `input_log.run` | `2107625504\|199\|90:11:312:329:0:0,318:11:268:336...` | `2107625504\|199\|90:11:314:329:0:0,318:11:270:336...` |
| `proof.clayshoot` | 199, elite | 199, elite |

Only Pull!'s run was recorded and put in place of its old row, because the check asks for one row a game; every other byte of the
file is as it was.
