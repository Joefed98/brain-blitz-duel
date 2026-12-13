# Cards & Board redesign gallery (mockups only, Dec 2026)

Open `index.html` in a browser (add `?size=375x667` or `?size=390x844`). Each game page shows today's live screen
beside the redesign, then an in-world win and loss finish, each before RUN BANKED. Nothing under `src/` or
`supabase/` changed.

- Art in `assets/` is copied from `public/cards-board/` (the green felt is the real baize, recoloured by a CSS filter);
  the font is Archivo from `public/fonts/` (OFL). Nothing loads from the network.
- Today's frames (`assets/today/`) are practice rounds at Normal from the live app on the local server-fn harness.
- The pages are built from `source/` (`python3 docs/mockups/cards-board-gallery/source/build.py`; CSS and JS inline).
- `bun scripts/shots/cards-board-redesign-gallery.mjs [pages…] [--no-shots]` loads every page in headless Chromium at
  both sizes, fails on any error, network request, text under 10 px, "…" or cut text, and writes the frames to
  `screenshots/cards-board-gallery/`.
