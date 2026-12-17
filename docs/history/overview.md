# History: Overview, stack and counts

> Moved word for word out of `CLAUDE.md` on 17 Dec 2026 (main a099c357). The old CLAUDE.md preamble, "What this is" (game counts, retirements, hosting) and "Stack", plus the two structure bullets (`src/lib/duel/`, `src/components/duel/`). Counts are frozen at 14 Dec 2026; take current ones from `gameNames.ts`, `catalogue.ts` and `registry.ts`.
> Dates and wording are the originals; nothing here has been updated since. Current rules live in `CLAUDE.md`.

# CLAUDE.md — Duelz

Guide for Claude Code sessions. Read `docs/` first (master plan, game bank, scoring
reference) and **`DESIGN.md` (repo root) for every screen's look**: the `--jz-*` tokens in
`src/design/tokens.css`, the gold rule, one font (Archivo), type roles, cuts and radii, motion, components
and `scripts/design-lint.ts`; follow it for any screen change (it replaced `docs/design-system.md` on 6 Nov
2026), then the `AGENTS.md` files (root, `scripts/`, `src/lib/arcade/`,
`src/lib/duel/`, `src/puzzles/`). Those hold Lovable's per-area design rules and
override anything general here.

## What this is

Duelz: a multiplayer skill-game app. Up to 16 players (`MAX_PLAYERS`, 10 until 31 Oct 2026) join a room with a
short code and play the same timed rounds; 92 active games across Word, Number, Speed, Attention,
Pattern, Logic and Arcade (Word 9, Number 9 (Kakuro since 1 Nov 2026), Speed 6, Attention 4 (Bomb Defusal moved from Logic on 3 Nov 2026; Eagle Eye and Tally retired on 14 Dec 2026), Pattern 10, Logic 14 (Trail moved from Number on 27 Oct 2026; Loopline, Regions and Island Link since 1 Nov 2026, shown as Fences, Fillomino and Bridges until 3 Nov 2026),
Arcade 37 with Pinball (Jaywalk shown as Spacewalk and Orbit in Action since 3 Nov 2026), since 1 Nov 2026 Blockfall (Retro; shown as Blockzone since 3 Nov 2026, `blockfallRev` 2), Alley Roll (Sports; shown as Ringer since 3 Nov 2026), Ricochet back as the ninja wall-climb (`ricoRev` 2, Action; shown as Moon Climb since 3 Nov 2026, `ricoRev` 3) and Iron Wall (id `bastion`, shown as Bastion until 3 Nov 2026) back as the tank-defence shooter (`bastionRev 2`; `bastionRev 3` since 3 Nov 2026, Action), and, since 30 Oct 2026, the Cards & Board group's Minefield (shown as Minesweeper until 31 Oct 2026), Mahjong Solitaire, Free Cell and Summit (shown as FreeCell and TriPeaks until 31 Oct 2026), since 31 Oct 2026 Five Hands, since 1 Nov 2026 Pyramid (shown as Thirteen since 3 Nov 2026), and the Sports group's Home Run, Top Bins, Apex (shown as Home Run Derby, Free Kick and Racing until 31 Oct 2026), Crazy Golf, Cue Ball and Curl Champ (shown as Minigolf, Speed Pool and Curling until 31 Oct 2026) dealt in rooms; 12 retired to practice: Swerve, Steady, Dual,
Rooftop Run, Junction, Dig, Hot Floor, since 20 Oct 2026 Letterfall and, since 27 Oct 2026
(Joe's decision), Scrumper (`snip`: out of room draws and the Practice list's main shelves, in its
Retired section; stored rounds replay and grade as before; icon and name kept; category-pool-check pins
the counts) and, since 1 Nov 2026 (Joe's decision), Full House (`pokersquares`, retired the same way: out of room draws,
the Cards & Board room pool and presets; practice bests and stored replays stay), and Muggins (`muggins`, practice only from
launch, Joe's decision of 2 Nov 2026: its medians did not rise with skill; retired the same way) and, since 3 Nov 2026,
Golf Solitaire (`golfsol`, the Cards & Board batch, retired the same way)). Every category the lobby offers keeps at
least 6 active games (`category-pool-check`). On 14 Oct 2026, 19 retired games and the Memory
category were deleted; old rooms' rounds of them show only the name and stored score
(`src/lib/duel/removedGames.ts`, proved by `removed-games-check`). Built in Lovable, synced to this repo.
Since the Supabase move (9 Nov 2026, `docs/supabase-move/`) https://joulz.uk (the primary domain since 31 Oct 2026; playjoulz.com and the
old https://brain-blitz-duel.lovable.app redirect to it) runs on Cloudflare Workers (the Worker `joulz`, deployed from `main` by
`.github/workflows/deploy-cloudflare.yml`) with Joe's own Supabase project in London; Lovable no longer hosts it, and Lovable
Cloud is not the live database. Every link the app hands out and every absolute URL in the page head
is built on `APP_URL` (`src/config/appUrl.ts`), never the page's own origin; `docs/domain-move-oct-2026.md` lists the settings
outside the repo.

## Stack

- TanStack Start (React 19, TanStack Router file routes in `src/routes/`, server
  functions via `createServerFn` in `src/lib/duel/*.functions.ts`), Vite 8, Tailwind 4,
  Radix/shadcn UI (`src/components/ui/`).
- Supabase (Joe's own project, London) for Postgres, realtime and RLS (`src/integrations/supabase/`,
  `supabase/migrations/`, applied automatically on merge to `main`: `docs/supabase-move/migrations-ci.md`).
- Hosting: Cloudflare Workers (nitro's `cloudflare-module` build; `docs/supabase-move/cloudflare-deploy.md`).
- Bun is the package manager and script runner (`bun.lock`, `bunfig.toml` with a 24 h
  minimum-release-age guard; don't add exclusions without asking Joe).


## Where things live

- `src/lib/duel/` — room flow, generators (`*.server.ts`, server-only), banks
  (`*Bank.server.ts`, built by `scripts/*-bank.ts`), shared rules (`<game>.ts`, imported
  by both phone and server), grading (`grade.ts`), scoring (`scoring.ts`,
  `stagedRounds.ts`, `speedPar.ts`), display names (`gameNames.ts`), dictionary
  (`dictionary.server.ts`, server-only SCOWL British list; Letterfall alone ships an exact
  packed copy to the phone, `public/wordfall/words-<hash>.txt`, identical to the server's
  `arcade/wordfallWords.data.ts`; both rebuilt by `scripts/wordfall-dict.ts`).
- `src/components/duel/` — room/round screens (PhoneShell, RoundIntro, TimerBar,
  AnswerReveal, ArcadeReveal, WinnerReveal…); `src/components/puzzles/` — shared puzzle
  widgets; `src/lib/fx/` — sound and visual feedback (presentation only).
