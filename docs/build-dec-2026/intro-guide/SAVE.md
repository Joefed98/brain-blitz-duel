# Saving the staged intro demos

The demos in `scripts/fixtures/staged-demos/` reach players only when they are saved into the live project. The GitHub
Action that used to do it is locked, so Joe saves them from his laptop. Nothing has been saved yet.

## Before you start

1. The batch with this branch in it is merged to `main` **and deployed** (`docs/local-deploy.md`). Never save before
   the deploy: the version live until then doesn't know this kind of demo.
2. Your demos secrets file is outside the repo and readable by you alone. It holds these four names, one `NAME=value` on
   each line: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `INTRO_DEMO_KEY`. It is the same
   file as for earlier demo saves. The commands below call it `~/joulz-demos.env`; use your own path.
3. bun 1.4.2 and node 22, as for a deploy.

## The commands

Run each from inside the `brain-blitz-duel` folder.

Get the latest `main`:

```bash
git checkout main && git pull --ff-only
```

Try it first. This saves nothing; it compares every demo with what the live server deals:

```bash
bash scripts/save-demos-local.sh ~/joulz-demos.env staged
```

It should end with `All scripts passed (dry run)`. Then save them. It asks you to type `SAVE` first:

```bash
bash scripts/save-demos-local.sh ~/joulz-demos.env --save staged
```

Each game is saved, read back through the app's own rule and compared. It should end with `All scripts passed (save)`.

**Keep the word `staged` in both commands.** Without it the script also runs the older one-take demo savers. They can't
replace a staged demo (the server refuses), so they would only print failures.

## If a game fails

- **"recorded on …, but the game deals …"** or **"the server's intro example … is not the one it was recorded on"**: the
  game changed after its demo was recorded. The other games are still saved. Send Claude the line; that demo needs
  recording again.
- **"Forbidden"**: `INTRO_DEMO_KEY` in the file is not the live one.
- **Anything else**: run the same command again. Saving a demo twice does no harm.

## Undoing it

Each save replaces that game's one row in `intro_demos`; the row before it is not kept. To take one game's staged demo
away, delete its row in the Supabase dashboard (table `intro_demos`, column `game_type`): the intro then shows the demo
bundled with the app, or its still picture.
