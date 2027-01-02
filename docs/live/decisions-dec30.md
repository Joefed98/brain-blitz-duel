# Live server: what only Joe can decide

30 December 2026. **Joe answered the same day: yes to 2 to 12.** Decision 1 changed: the test copy first. 13: yes too. **On 1 January 2027 he changed 1 again.**

## Now

| | Decision | Recommendation |
|---|---|---|
| 1 | When does the server go up? | **Changed by Joe, 1 January:** on joulz.uk, with live rounds only in rooms he hosts. There is no test address (`go-live.md`) |
| 2 | How much before an email? A hard stop too? | $50, and no hard stop: it would end every live match for the rest of the month |
| 3 | How long is the trial, and what is a pass? | A week, 200 matches, none wrong. One wrong match stops it until it is explained |
| 4 | What is the first thing players get? | The show channel: the TV updates at once instead of every 2 seconds. It needs no new screens, decides nothing, and the TV goes back to asking every 2 seconds if it fails |
| 5 | Which live game gets its screens first? | Rally. It is the simplest and the most tested. Its mockups ([PR 993](https://github.com/Joefed98/brain-blitz-duel/pull/993)) are passed as a first test, and its screens are built |
| 6 | Friendly or ranked first? | Friendly only, for at least a month of real matches |
| 7 | The older plan to judge ordinary Blockzone rounds as they are played (Wave 0): finish it? | Not now. Its door is closed. Look again when the live games run, and take it out if nothing needs it |

## Later, before the thing itself

| | Decision | Recommendation |
|---|---|---|
| 8 | Cheating in ranked live games | As the server plan's section 10: check stored matches and flag them, and ask for some friendly matches first. For Blockzone also send pieces only when they are due. Keep Cue Ball and Curl Champ out of ranked live |
| 9 | How slow a line is too slow? Does that player lose the choice of ranked? | Measure on your two phones first (step 5). Start by only warning them |
| 10 | Secret dice for Bluff: is the way of doing it right? (`server-plan.md` section 24) | Yes. Without it a changed phone could read every die |
| 11 | Bluff for a whole room: friendly only? | Yes. A big table is mostly luck |
| 12 | When are party rooms switched on? | When the first party game has its phone and TV screens. The switch alone shows players nothing |

## Answered: yes, 30 December

| | Decision | Recommendation |
|---|---|---|
| 13 | In a friendly room of two, is **every** Rally round a live match, or does the host choose? | Every one, when both phones and the server can. If either can't, the round is ordinary Rally, as today. No setting to explain. It is built that way, and off |

## New on 1 January

| | Decision | Recommendation |
|---|---|---|
| 14 | Which way of attacking? (`attack/`, a page to play) | **Answered: Trade, 2 January**, in Blockzone first, then The Storm |
| 15 | The live screens of Puck Rush, Cue Ball and Curl Champ (`next-live/`) | **Answered: yes to all seven picks, 2 January.** Judged by playing them |
| 16 | May a live Puck Rush round be dealt? | **Answered: yes, 2 January.** Its check lines are in part G |
| 17 | May the TV's files be on the list of those that touch the live code? (part E) | **Answered: yes, 2 January** |
| 18 | When a Party room loses its TV in the middle of a round, does the round carry on or pause? | **Answered: carry on, 2 January.** The phones still steer, and nobody waits on a TV somebody switched off. Look at it again when you have tried it |

**Built, 2 January:** all six games with their real screens: Rally, Puck Rush, Cue Ball, Curl Champ, Blockzone and The Storm. `live-games-room-check` plays each through a whole
room of two, from the lobby to the final results.

## Check lines

**A. Done.** `scripts/live-field-worker-check.ts`, one line, approved on 30 December and changed exactly so:

```ts
// old
await until(() => log.includes("the main app did not take a match"), 10_000);
// new
await until(() => log.includes("the main app has not taken a match"), 10_000);
```

**C. Done.** `scripts/live-field-check.ts`, one line, approved on 30 December and changed exactly so. It is the list of app files that may touch the
two-player code; the deal adds three, which only read the switch or the round's own stamp:

```ts
// old
const ALLOWED = ["lib/duel/duel.functions.ts: live/field/round", "lib/rated/rated.server.ts: live/field/round", "server.ts: config/liveFieldConfig", "server.ts: live/field/settle.server"];
// new
const ALLOWED = ["components/live/LiveRound.tsx: live/field/round", "lib/duel/duel.functions.ts: live/field/round", "lib/live/match/dealing.ts: config/liveFieldConfig", "lib/rated/rated.server.ts: live/field/round", "routes/duel.$code.tsx: config/liveFieldConfig", "server.ts: config/liveFieldConfig", "server.ts: live/field/settle.server"];
```

**B. Waits until live games open to everybody** (`go-live.md`, "Later"). Joe's own rooms don't need it: the switches stay off in the repo. Four lines say the app's two switches are off. Tried here with both switches on: only these four fail, and with
the new lines all four checks pass. Not changed yet.

```ts
// scripts/live-field-check.ts, old
check(LIVE_FIELD_ENABLED === false, "switch: the app's is off");
// new
check(LIVE_FIELD_ENABLED === true, "switch: the app's address for finished matches is there");

// scripts/live-blockzone-check.ts, old
check(BLOCKZONE_LIVE_ENABLED === false && LIVE_FIELD_ENABLED === false, "switch: its own and the framework's are off");
// new
check(BLOCKZONE_LIVE_ENABLED === false && LIVE_FIELD_ENABLED === true, "switch: its own is off, and the framework's is on");

// scripts/live-gate-check.ts, old
check(switches.length === 6 && switches.every((x) => x.endsWith("=false")), `everything is switched off in the app (${switches.join(", ")})`);
// new
check(switches.length === 6 && switches.filter((x) => !x.endsWith("=false")).join() === "LIVE_FIELD_ENABLED=true,LIVE_CROWD_ENABLED=true", `only the two addresses for finished matches are on in the app (${switches.join(", ")})`);

// scripts/live-show-app-check.ts, old
check((await ask(together.id, together.code)).body.crowd === null, "and without one while rooms' matches are off");
// new
check((await ask(together.id, together.code, { crowdOn: false })).body.crowd === null, "and without one while rooms' matches are off");
```

The checks that the server's own settings file says off stay as they are: `scripts/live-server.sh` sends the settings with the deploy.

**D. Replaced by G**, 2 January: Blockzone is dealt now too.

**E. Done.** Approved on 2 January and changed exactly so. `scripts/live-field-check.ts`, the same line as C: the list of app files that may touch the two-player code. The TV's view adds
the TV's own files. They read whether the round is live, ask for a ticket to watch, and draw. None of them can send a move. Nothing is taken off the list. With the new line the whole check passes.

```ts
// old
const ALLOWED = ["components/live/LiveRound.tsx: live/field/round", "lib/duel/duel.functions.ts: live/field/round", "lib/live/match/dealing.ts: config/liveFieldConfig", "lib/rated/rated.server.ts: live/field/round", "routes/duel.$code.tsx: config/liveFieldConfig", "server.ts: config/liveFieldConfig", "server.ts: live/field/settle.server"];
// new
const ALLOWED = ["components/live/LiveRound.tsx: live/field/round", "components/tv/versus/TvVersus.tsx: live/field/game", "components/tv/versus/TvVersus.tsx: live/field/games", "components/tv/versus/TvVersus.tsx: live/field/phone", "components/tv/versus/TvVersus.tsx: live/field/watch", "components/tv/versus/TvVersusResult.tsx: live/field/round", "components/tv/versus/TvVersusResult.tsx: live/games/rally/Story", "components/tv/versus/TvVersusResult.tsx: live/games/rally/match", "lib/duel/duel.functions.ts: live/field/round", "lib/live/match/dealing.ts: config/liveFieldConfig", "lib/rated/rated.server.ts: live/field/round", "lib/tv/tv.functions.ts: config/liveFieldConfig", "lib/tv/tv.functions.ts: live/field/ticket.server", "lib/tv/tv.server.ts: live/field/round", "lib/tv/tv.server.ts: live/field/ticket.server", "lib/tv/tv.server.ts: live/field/ticket.server", "routes/duel.$code.tsx: config/liveFieldConfig", "server.ts: config/liveFieldConfig", "server.ts: live/field/settle.server"];
```

**F. Done.** Approved on 2 January and changed exactly so. `scripts/live-field-check.ts`, the same list as C and E. The TV's result screen no longer reads Rally's files itself (each game now brings its
own line and chart), so two entries come off. Nothing is added. 

```ts
// taken off the list, nothing else changed
"components/tv/versus/TvVersusResult.tsx: live/games/rally/Story", "components/tv/versus/TvVersusResult.tsx: live/games/rally/match",
```

**G. Done.** Approved on 2 January and changed exactly so. Six checks say things that were true while only Rally could be dealt. Each new line was tried on a copy of its check, and the copy
passes. No limit changes. `live-gate-check` also keeps a record of how each game plays; the new games'
records are added to it and none that was there is changed.

`scripts/live-door-check.ts`. The build for your rooms now has six games in it, not Rally alone.

```ts
// old
check(same(Object.values(HOSTS_SWITCHES).sort(), ["LIVE_FIELD_ENABLED", "LIVE_RALLY_ENABLED"]), "a hosts build has two-player matches and live Rally on, and nothing else");
// new
check(same(Object.values(HOSTS_SWITCHES).sort(), ["BLOCKZONE_LIVE_ENABLED", "LIVE_CUE_BALL_ENABLED", "LIVE_CURL_CHAMP_ENABLED", "LIVE_FIELD_ENABLED", "LIVE_PUCK_RUSH_ENABLED", "LIVE_RALLY_ENABLED", "LIVE_STORM_ENABLED"]), "a hosts build has two-player matches and its six games on, and nothing else");
```

`scripts/live-deal-check.tsx`. Puck Rush and Blockzone are dealt now, each only when its own switch is on. The new lines hold both to that.

```ts
// old
check(plain([["puckrushlive@1"], ["puckrushlive@1"]], { ...ON, stages: ["puckrushlive@1"] }, { ...rally, type: "puckrush" } as PuzzleData), "Puck Rush and Blockzone versus, with their own switches, are dealt by nothing here");
// new
for (const [type, name] of [["puckrush", "puckrushlive@1"], ["blockfall", "blockzonelive@2"]] as const)
  check(plain([[name], [name]], ON, { ...rally, type } as PuzzleData) && !plain([[name], [name]], { ...ON, stages: [name] }, { ...rally, type } as PuzzleData), `${name}: dealt only where its own switch has put it on the list`);
```

`scripts/live-puck-rush-check.ts`. The app has Puck Rush's screens now, so it names the game. The new line allows those four files and no other.

```ts
// old
check(users.length === 0, `switch: nothing in the app imports Puck Rush live (${users.join(", ")})`);
// new
check(same([...users].sort(), ["lib/fx/gameSounds.ts", "lib/live/match/gate.ts", "lib/live/match/screens.ts", "lib/live/match/tvGames.ts"]), `switch: only the lists that read its switch or load its screens, and its sounds, name Puck Rush live (${users.join(", ")})`);
```

`scripts/live-blockzone-check.ts`. The same for Blockzone: five files and no other.

```ts
// old
check(users.length === 0, `switch: nothing in the app imports it (${users.join(", ")})`);
// new
check(same([...users].sort(), ["lib/live/match/deal.server.ts", "lib/live/match/gate.ts", "lib/live/match/screens.ts", "lib/live/match/tvGames.ts", "lib/live/match/words.ts"]), `switch: only the live lists name it (${users.join(", ")})`);
```

`scripts/live-gate-check.ts`. The first Curl Champ played the same at every level. The new one doesn't: its frost follows the level, as in Practice. The old one is still held to the old rule.

```ts
// old
check(id === "curlchamp" ? one && !claims : one === claims, `${name}: ${claims ? "plays the same at every level and says so" : "has levels, and keeps them"}`);
// new
check(name === "curlchamp@1" ? one && !claims : one === claims, `${name}: ${claims ? "plays the same at every level and says so" : "has levels, and keeps them"}`);
```

`scripts/live-next-room-check.ts`. It plays the newest Curl Champ, which is the one rooms are dealt, and the TV has a picture of both games now.

```ts
// old
{ key: "curlchamp@1", type: "curling", name: "Curl Champ", pick: "sports", bot: (seat, seed) => new CurlSimBot(seat, seed, CURL_SKILLS.club) as unknown as AnyBot },
// new
{ key: "curlchamp@2", type: "curling", name: "Curl Champ", pick: "sports", bot: (seat, seed) => new Curl2SimBot(seat, seed, CURL2_SKILLS.club) as unknown as AnyBot },
// old
import { CURL_SKILLS, CurlSimBot } from "./live-curlchamp-bots";
// new
import { Curl2SimBot, CURL2_SKILLS } from "./live-curlchamp-v2-bots";
// old
check(answer.ok && same(answer.versus, { game: mine!.type, rev: mine!.rev }) && !TV_GAMES[key], `${name}: a TV is told of it, and has no picture for it yet`);
// new
  check(answer.ok && same(answer.versus, { game: mine!.type, rev: mine!.rev }) && !!TV_GAMES[key], `${name}: a TV is told of it, and has its picture`);
```

**H. Done.** Approved on 2 January and changed exactly so. `scripts/live-bundle-check.ts` holds the live server under 100 files and 200 KiB zipped. This branch passes, at 78
files and 118 KiB. With the races added it is at 99 files and 197 KiB, so the new versus games and the party games will not fit. Both limits are
our own: Cloudflare's is 64 MiB, and the size costs nothing. The checks beside them, which stop a package, a screen or a timer getting in, stay as they are.

```ts
// old
check(files.length < 100, `${files.length} source files in its graph (budget 100)`);
// new
check(files.length < 250, `${files.length} source files in its graph (budget 250)`);
// old
check(bytes > 10_000 && gz < 200 * 1024, `the bundle is ${(bytes / 1024).toFixed(1)} KiB, ${(gz / 1024).toFixed(1)} KiB gzipped (budget 200 KiB gzipped)`);
// new
check(bytes > 10_000 && gz < 500 * 1024, `the bundle is ${(bytes / 1024).toFixed(1)} KiB, ${(gz / 1024).toFixed(1)} KiB gzipped (budget 500 KiB gzipped)`);
```

**I. Done, under your standing yes of 2 January** for lines that only add a game, a switch or a file to a list. Joining the six branches changed these. Nothing was taken off a list, and no
limit moved.

| Check | Old | New |
|---|---|---|
| `live-door-check.ts`, the switches a build for your rooms turns on | 7 names: two-player matches and six games | 30 names: those, plus whole-room matches, The Divide, Circuit Duel, Common Ground, Trio, Word Thief, the two room tables and the 15 party games (Bluff and Decoys came last). Still "and nothing else" |
| `live-games-room-check.ts`, the count of the same list | `Object.keys(HOSTS_SWITCHES).length === ALL.length + 1` | `Object.keys(HOSTS_SWITCHES).length === ALL.length + 1 + Object.keys(ROOM_GAMES).length + 1 + PARTY_TYPES.length` |
| `live-games-room-check.ts`, the games it plays | 6 | 11: `divide`, `circuit`, `commonground`, `trio`, `wordthief` added |
| `live-field-check.ts`, `ALLOWED`, the app's files that may touch the live code | 17 | 124: the races', tables', party games', TV's, watching's and Ranked's own files added |
| `live-rehearse-check.ts`, the games and rooms it rehearses | 6 games, races of 3, 8 and 16 | 11 games, the same races, and Common Ground and Trio at one table of 3, 8 and 16 |
| `live-gate-check.ts` and `live-golden.json`, how each game plays | 26 recordings, then 53 with the live versus games | 92. All 53 are as they were. A race is recorded on a course that was dealt. A game with secrets is given them from the tests' own key |
| `party-screens-check.ts`, the phone controls measured to fit | 6 | 8: Bluff's tray and bid added |
| `server-input-check.ts`, what each server call accepts | | `{ file: RA, name: "ratedStayFn", good: { roomId: P1 }, fields: { roomId: "text" } }` and `{ file: RA, name: "ratedQueuePollFn", good: {}, fields: {}, allowsNothing: true }` added, and for the TV show `{ file: DU, name: "lobbyReadyFn", good: { roomId: ROOM }, fields: { roomId: "text" } }` |
| `.github/ci/shards.ts`, how many parts the theme check is cut into (more screens; the most a part may hold stays 40) | `parts: 120` | `parts: 136` |
| `.github/ci/shards.ts`, how many parts the no-wrap check is cut into, for the TV show's second lap (the most a part may hold stays 40) | `parts: 153` | `parts: 171` |
| `.github/ci/shards.ts` and `full-suite.yml`, a job for the TV show's three browser checks | | `play34` added |
| `haptics-check.tsx`, how many times each buzz is asked for (follows from adding the games) | `error: 20, impact: 73` | `error: 23, impact: 77` |

**J. Two lines the live versus session changed**, recorded in its merge as approved by you on 2 January. They came in with its branch.

```ts
// scripts/design-lint.ts, old
const GAME_ART_DIRS = [/^src\/lib\/arcade\//, /^src\/integrations\//];
// new: the boards drawn on a canvas by the live games are game art too, as the arcade's are
const GAME_ART_DIRS = [/^src\/lib\/arcade\//, /^src\/integrations\//, /^src\/lib\/live\/games\/.*\.renderer\.ts$/];

// scripts/live-tv-match-check.ts, old
check(Object.keys(LIVE_STILLS).every((key) => key in TV_GAMES), "every live game with a screen has its picture on the TV");
// new: a room's table has its picture in a list of its own
check(Object.keys(LIVE_STILLS).every((key) => key in TV_GAMES || key in TV_ROOMS), "every live game with a screen has its picture on the TV");
```

**K. Yes, 2 January: done, those three only. Three recordings to take again.** The party games session gave Hot Potato, Dead Still and Deflect new rules after playing
all thirteen again (`docs/live/party-games/review-jan2.md` on its branch). They were recorded in `scripts/fixtures/live-golden.json` this morning, on the old
rules, so that a change by accident shows. No room has ever been dealt one, so nothing stored is played again differently. **Recommended: yes.** In the file,
`"hotpotato@1": "4830:xd82l2…"`, `"deadstill@1": "5250:kt3oz6…"` and `"deflect@1": "3631:2qo5j9…"` are taken again, and every other one stays as it was.
That branch's last work came in with them: these three games' new rules, and **Bluff and Decoys**, which are built with
the server's secrets. The two joined were tried together on 2 January: everything merges cleanly, and these three recordings are all that fails in `live-gate-check`.

**L. Yes, 2 January: done. A line of the batch's, not of the live games.** `scripts/room-16-check.ts` fails on the batch of 30 December: Ranked's opponent ghost
made Apex ask for its ghosts by a function, and the check still looks for the old name. What it guards, that only the nearest three are drawn, is unchanged. **Recommended: yes.**

```ts
// old
check(/for \(const g of nearestRacingGhosts\(ghosts, state\.s, state\.x\)\)/.test(src), "the renderer's draw doesn't walk nearestRacingGhosts");
// new
check(/for \(const g of nearestRacingGhosts\(racingGhostsNow\(\), state\.s, state\.x\)\)/.test(src), "the renderer's draw doesn't walk nearestRacingGhosts");
```

**M. Yes, 2 January: done, both lines.** `scripts/live-games-room-check.ts` plays a Blockzone match on a fresh deal each run and wants the winner's stored score to be the higher.
Two players level on points at the buzzer are separated by the lower stack (your rule), so the winner's score is then **equal**: 1 match in 50 between two scripted players (148 each),
and the check fails when it meets one. No game, score or rule changes. The line above it in the check still proves that each stored score is the server's own. **Recommended: yes.**

```ts
// old
check(rows.every((r) => r.score >= 0 && r.score <= 200) && (winner === null || own[winner]! > own[1 - winner]!), `${name}: no score over 200, and the winner's is the higher`);
// new
check(rows.every((r) => r.score >= 0 && r.score <= 200) && (winner === null || own[winner]! > own[1 - winner]! || (mine!.type === "blockzonelive" && own[winner] === own[1 - winner])), `${name}: no score over 200, and the winner's is the higher (Blockzone's may be level: the lower stack wins)`);
```

The same in `scripts/live-blockzone-screen-check.ts`, where two sharp scripted players play on the real screen: now and then points **and** stacks are level, the page rightly says
"A draw", and the check has no case for one. With the new line a draw must say so and have two equal scores. **Recommended: yes.**

```ts
// old
check(result.scores.every((s) => s > 0) && (full ? won === (full === "them") : true) && result.won === (won ? "yes" : "no") && result.text.includes(won ? "You win" : `${rival} wins`) && result.scores.every((s) => result.text.includes(String(s))) && result.text.includes("Rows sent"), `${at}: the result says who won and the stored scores (${result.scores.join(" and ")})`);
// new
check(result.scores.every((s) => s > 0) && (full ? won === (full === "them") : true) && (!full && result.won === "draw" ? result.scores[0] === result.scores[1] : result.won === (won ? "yes" : "no")) && result.text.includes(!full && result.won === "draw" ? "A draw" : won ? "You win" : `${rival} wins`) && result.scores.every((s) => result.text.includes(String(s))) && result.text.includes("Rows sent"), `${at}: the result says who won and the stored scores (${result.scores.join(" and ")})`);
```
