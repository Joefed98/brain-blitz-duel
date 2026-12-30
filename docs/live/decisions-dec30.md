# Live server: what only Joe can decide

30 December 2026. Nothing here is started without your yes.

## Now

| | Decision | Recommendation |
|---|---|---|
| 1 | When does the server go up? | After the December update has been live for a week without trouble. Never both on one day |
| 2 | How much before an email? A hard stop too? | $50, and no hard stop: it would end every live match for the rest of the month |
| 3 | How long is the trial, and what is a pass? | A week, 200 matches, none wrong. One wrong match stops it until it is explained |
| 4 | What is the first thing players get? | The show channel: the TV updates at once instead of every 2 seconds. It needs no new screens, decides nothing, and the TV goes back to asking every 2 seconds if it fails |
| 5 | Which live game gets its screens first? | Rally. It is the simplest and the most tested. Its mockups ([PR 993](https://github.com/Joefed98/brain-blitz-duel/pull/993)) need your yes first |
| 6 | Friendly or ranked first? | Friendly only, for at least a month of real matches |
| 7 | The older plan to judge ordinary Blockzone rounds as they are played (Wave 0): finish it? | Not now. Its door is closed. Look again when the live games run, and take it out if nothing needs it |

## Later, before the thing itself

| | Decision | Recommendation |
|---|---|---|
| 8 | Cheating in ranked live games | As the server plan's section 10: check stored matches and flag them, and ask for some friendly matches first. For Blockzone also send pieces only when they are due. Keep Cue Ball and Curl Champ out of ranked live |
| 9 | How slow a line is too slow? Does that player lose the choice of ranked? | Measure on your two phones first (step 12). Start by only warning them |
| 10 | Secret dice for Bluff: is the way of doing it right? (`secret-dice-proposal.md`) | Yes. Without it a changed phone could read every die |
| 11 | Bluff for a whole room: friendly only? | Yes. A big table is mostly luck |
| 12 | When are party rooms switched on? | When the first party game has its phone and TV screens. The switch alone shows players nothing |

## Check lines that need your yes

**A. Now.** `scripts/live-field-worker-check.ts`, one line. The server's message was reworded on 26 December, so this line waits its full
10 seconds for words that never come. The check passes either way. I have not changed it.

```ts
// old
await until(() => log.includes("the main app did not take a match"), 10_000);
// new
await until(() => log.includes("the main app has not taken a match"), 10_000);
```

**B. For step 8 of `go-live.md`.** Four lines say the app's two switches are off. Tried here with both switches on: only these four fail, and with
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
