"""Game motif mock-ups: 12 games x 2 styles on a 24 px grid. `python3 build.py` writes svg/A and svg/B.
Style A (line): 2 px stroke, round joins and caps, no fill (the Joulz icon set's rule, docs/icons/README.md).
Style B (solid): filled shapes, no outline (Ascend's corners and Pipeline's tube and Minefield's spikes use a thick round stroke).
Colour is currentColor; build.py bakes in the family's --category-* colour as the `color` attribute."""
FAMILIES = {  # src/design/tokens.css
  "word": "#4D8CFF", "number": "#3DDC84", "speed": "#FF8A3D",
  "attention": "#FF6BD6", "pattern": "#B26BFF", "logic": "#2ED3B7",
}
HEX = "M12 2.5 20.2 7.25v9.5L12 21.5 3.8 16.75v-9.5Z"
RING = "M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3ZM7 5.6h10A1.4 1.4 0 0 1 18.4 7v10a1.4 1.4 0 0 1-1.4 1.4H7A1.4 1.4 0 0 1 5.6 17V7A1.4 1.4 0 0 1 7 5.6Z"
ICONS = [
 dict(id="wordsmith", name="Nucleus", family="word", kind="puzzle",
  A=f'<path d="{HEX}"/><circle cx="12" cy="12" r="3.2"/>',
  B=f'<path fill-rule="evenodd" d="{HEX}M12 7.6a4.4 4.4 0 1 0 0 8.8 4.4 4.4 0 0 0 0-8.8Z"/><circle cx="12" cy="12" r="1.9"/>'),
 dict(id="tilegrid", name="Interlock", family="word", kind="puzzle",
  A='<path d="M8.5 3h7v5.5H21v7h-5.5V21h-7v-5.5H3v-7h5.5Z"/><path d="M8.5 8.5h7v7h-7Z"/>',
  B='<path d="M9 3h6v5.5H9Zm0 12.5h6V21H9ZM3 9h5.5v6H3Zm12.5 0H21v6h-5.5ZM9.5 9.5h5v5h-5Z"/>'),
 dict(id="target", name="Exact", family="number", kind="puzzle",
  A='<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".4"/>',
  B='<path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 3.6a6.4 6.4 0 1 1 0 12.8 6.4 6.4 0 0 1 0-12.8Z"/><circle cx="12" cy="12" r="3.4"/>'),
 dict(id="numline", name="Ballpark", family="number", kind="puzzle",
  A='<path d="M3 18h18M3 15v6M7.5 16v4M12 15v6M16.5 16v4M21 15v6"/><circle cx="14.2" cy="7.5" r="3.2"/>',
  B='<path d="M3 16.9h18v2.2H3Z"/><path d="M1.9 14.2h2.2v7.6H1.9Zm9.9 0h2.2v7.6h-2.2Zm8.1 0h2.2v7.6h-2.2ZM6.4 15.4h2.2v5.2H6.4Zm9 0h2.2v5.2h-2.2Z"/><circle cx="14.2" cy="7.5" r="4"/>'),
 dict(id="numhunt", name="Ascend", family="speed", kind="puzzle",
  A='<path d="M3 20v-5h5v-5h5V5h8v15Z"/>',
  B='<path d="M3 20v-5h5v-5h5V5h8v15Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>'),
 dict(id="clayshoot", name="Pull!", family="speed", kind="arcade",
  A='<ellipse cx="14.5" cy="9.5" rx="7.2" ry="3.8" transform="rotate(-24 14.5 9.5)"/><ellipse cx="14.5" cy="9.5" rx="2.8" ry="1.3" transform="rotate(-24 14.5 9.5)"/><path d="M3 16.5h5M5.5 20.5h5.5"/>',
  B='<path fill-rule="evenodd" d="M14.5 5.2a8 4.5 0 1 0 .001 0ZM14.5 8.1a3.4 1.8 0 1 1-.001 0Z" transform="rotate(-24 14.5 9.5)"/><path d="M3 15.4h5.6v2.2H3Zm2.5 4h6v2.2h-6Z"/>'),
 dict(id="symscan", name="Eagle Eye", family="attention", kind="puzzle",
  A='<path d="M2 12c2.7-4.8 6-7 10-7s7.3 2.2 10 7c-2.7 4.8-6 7-10 7s-7.3-2.2-10-7Z"/><circle cx="12" cy="12" r="3.2"/>',
  B='<path fill-rule="evenodd" d="M1.6 12C4.5 6.9 8 4.5 12 4.5s7.5 2.4 10.4 7.5c-2.9 5.1-6.4 7.5-10.4 7.5S4.5 17.1 1.6 12Zm10-3.4a3.4 3.4 0 1 0 .001 0Z"/><circle cx="12" cy="12" r="1.7"/>'),
 dict(id="stroop", name="Mixed Signals", family="attention", kind="arcade",
  A='<path d="M3 7h17M15.5 3 20 7l-4.5 4"/><path d="M21 17H4M8.5 13 4 17l4.5 4"/>',
  B='<path d="M3 5.8h11.5V3L21 7l-6.5 4V8.2H3Zm18 10H9.5V13L3 17l6.5 4v-2.8H21Z"/>'),
 dict(id="pipes", name="Pipeline", family="pattern", kind="puzzle",
  A='<path d="M4 17.5h5.5a2.5 2.5 0 0 0 2.5-2.5V9a2.5 2.5 0 0 1 2.5-2.5H20"/><path d="M4 14.5v6M20 3.5v6"/>',
  B='<path d="M4 17.5h5.5a2.5 2.5 0 0 0 2.5-2.5V9a2.5 2.5 0 0 1 2.5-2.5H19" fill="none" stroke="currentColor" stroke-width="4.4" stroke-linejoin="round"/><path d="M2.5 13.5H5v8H2.5Zm16.5-11h2.5v8H19Z"/>'),
 dict(id="unblock", name="Gridlock", family="pattern", kind="puzzle",
  A='<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7.5 9h6.5M16 12v6.5"/>',
  B=f'<path fill-rule="evenodd" d="{RING}"/><rect x="7.8" y="8.2" width="5.6" height="3" rx=".8"/><rect x="14.2" y="12.6" width="2.6" height="4" rx=".8"/>'),
 dict(id="sudoku", name="Box Six", family="logic", kind="puzzle",
  A='<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16M15 4v16M3 12h18"/>',
  B='<path d="M5 4h4a1 1 0 0 1 1 1v6.2H3V6a2 2 0 0 1 2-2Zm5.5 1a1 1 0 0 1 1 1v5.2h-1.5ZM9.5 4h5v7.2h-5Zm6 0H19a2 2 0 0 1 2 2v5.2h-5.5ZM3 12.8h6.5V20H5a2 2 0 0 1-2-2Zm7.5 0h3.8V20h-3.8Zm5 0H21V18a2 2 0 0 1-2 2h-3.5Z"/>'),
 dict(id="minesweeper", name="Minefield", family="logic", kind="arcade",
  A='<circle cx="12" cy="12" r="5"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
  B='<path fill-rule="evenodd" d="M12 6.2a5.8 5.8 0 1 0 .001 0ZM9.6 8.6a1.4 1.4 0 1 1-.001 0Z"/><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4M5.3 5.3l2.8 2.8M15.9 15.9l2.8 2.8M18.7 5.3l-2.8 2.8M8.1 15.9l-2.8 2.8" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/>'),
]
