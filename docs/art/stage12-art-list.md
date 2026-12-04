# Stage 12 art pass: what Joe has approved and what each later PR carries

The art session's running list beside the plan (`docs/stage12-game-identity/plan.md` rows A1–A4, on the planning
branch). Each line is Joe's word; a later PR does what its section says, and ticks it off here.

## A1 (#582), approved by Joe on 4 Dec 2026

- The look: the near-black glossy suit, the warm yellow-gold, the glowing cyan visor and chest bolt, the satin plinth
  top, the electric-blue strike and rim, the gold-rimmed blue-black Neon Captain disc. Glow only on the visor, the
  chest bolt and a lightning strike.
- `render_all.py --check`'s average limit 0.25 → 0.5 (the denoiser's own noise); the worst-block limit stays 10.
- Live now: the redraws of Confetti Pop, Fireworks, Gold Rush and Power Surge (their switches on).
- Live now: the Neon Captain Joulz special edition on the rig (`se4.neon-captain`, its switch on), with the two
  approved lines in `cosmetic-redraws-check.ts`.
- The run sheet (`public/identity/captain-rig/run.webp`) goes to N3 (Roofbound's runner).

## A4 carries, in addition to its plan row

- **Spotlight, Shockwave and Circuit Overload come back:** turn their switches on (`"celebration.spotlight"`,
  `"celebration.shockwave"`, `"celebration.circuit-overload"`) and put their lines in the restore migration:
  `SELECT economy.restore_item('celebration.spotlight', '<note>');` and the same for the other two.
- **The four award icons redrawn** (Close, Comeback, Fastest, Perfect; `public/identity/awards/`): today they are line
  icons on a dark disc, the flattest of the identity art. Redraw them on the studio to the badges' standard.
