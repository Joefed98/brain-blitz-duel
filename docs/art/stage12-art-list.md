# Stage 12 art pass: what Joe has approved and what each later PR carries

The art session's running list beside the plan (`docs/stage12-game-identity/plan.md` rows A1–A4, on the planning
branch). Each line is Joe's word; a later PR does what its section says, and ticks it off here.

## A1 (#582), approved by Joe on 4 Dec 2026

- The look: the near-black glossy suit, the warm yellow-gold, the glowing cyan visor and chest bolt, the satin plinth
  top, the electric-blue strike and rim, the gold-rimmed blue-black Neon Captain disc. Glow only on the visor, the
  chest bolt and a lightning strike.
- `render_all.py --check`'s average limit 0.25 → 0.5 (the denoiser's own noise); the worst-block limit stays 10.
- Confetti Pop, Fireworks, Gold Rush and Power Surge: switched back off on 4 Dec 2026 (Joe, option (a)). The seven
  redraws drew Captain Joulz in the winner's place; the flat ones draw the winner's own avatar
  (cosmetics-art-check's "a celebration draws the player's own avatar and place").
- Live now: the Neon Captain Joulz special edition on the rig (`se4.neon-captain`, its switch on), with the two
  approved lines in `cosmetic-redraws-check.ts` and one in `cosmetics-art-check.ts` (the disc may be the redraw's image).

## A2 (#584), Joe's notes of 4 Dec 2026

- Shapes and metals approved, the Top 500 redraw included; Founding Supporter rendered only (its catalogue row and rule
  in A4's migration).
- The colour pass: each frame's own colours pop (more saturated and brighter), its enamels, gems and neon lit from
  within with a soft glow a few px from the frame. This replaces "no frame glows" for the coloured parts only; still
  no sparkles, stars or rainbow, the metal stays metal, the gold mirror-bright, the card's name and number contrast
  unchanged (`frame_build.py`'s `pop()`).

## After A2, before A3: the celebrations again

- Redraw all seven celebrations with the winner's own avatar disc on the plinth; Captain Joulz may cheer beside it
  where it fits. They switch on again only once Joe has seen them.
- Done (4 Dec 2026, branch `claude/stage12-celebrations-avatar`): the winner's avatar on a gold medallion mount on
  the drum (`avatar_mount()` in `celebrations.py`, solved from each scene's camera to the app's avatar box x 102,
  y 56, 36 x 36), Captain Joulz beside it on the floor, cheering (Gold Rush: the crown in his hands). All seven switches
  stay off until Joe has seen them; with the four live ones switched on, cosmetics-art-check passes 575 of 575.
- Approved by Joe (4 Dec 2026): all seven switches on. A switch changes only the drawing: Spotlight, Shockwave and
  Circuit Overload stay withdrawn (never sold or given) until A4's `economy.restore_item` lines.
- The run sheet (`public/identity/captain-rig/run.webp`) goes to N3 (Roofbound's runner).

## A4 carries, in addition to its plan row

- **Spotlight, Shockwave and Circuit Overload come back:** turn their switches on (`"celebration.spotlight"`,
  `"celebration.shockwave"`, `"celebration.circuit-overload"`) and put their lines in the restore migration:
  `SELECT economy.restore_item('celebration.spotlight', '<note>');` and the same for the other two.
- **The four award icons redrawn** (Close, Comeback, Fastest, Perfect; `public/identity/awards/`): today they are line
  icons on a dark disc, the flattest of the identity art. Redraw them on the studio to the badges' standard.
