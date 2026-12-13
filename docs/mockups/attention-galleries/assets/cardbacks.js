/*
 * Matchmaker card backs (round 2): four mixes of today's back (a dusty pink card, a lighter pink diamond lattice, a pink ring at the
 * centre) with the Joulz bolt. CARDBACKS.defs() puts the shared gradients and patterns in the page once; back(v) is the
 * back face's inner markup: a pattern layer that fills any card shape and a centred emblem that keeps its proportions.
 *   A  Lattice bolt: today's pink lattice card, lacquered, a gold bolt inside the pink ring (the pick)
 *   B  Neon bolt: plum, a pink neon frame and a large pink neon bolt
 *   C  Quilted: lit pink quilting, a gold medallion with a dark bolt
 *   D  Split: lattice above a gold bolt-shaped seam, glossy pink below
 */
(function () {
  const BOLT = "M14 1 2 19h8l-3 14L22 13h-8l4-12z"; // the bolt in a 24 × 34 box
  function defs() {
    if (document.getElementById("cb-defs")) return;
    const d = document.createElement("div");
    d.innerHTML = `<svg id="cb-defs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
      <linearGradient id="cb-plum" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4A1C4A"/><stop offset=".55" stop-color="#2C0F2E"/><stop offset="1" stop-color="#1A0820"/></linearGradient>
      <linearGradient id="cb-rose" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#D266AE"/><stop offset=".5" stop-color="#A33E85"/><stop offset="1" stop-color="#6A1D55"/></linearGradient>
      <pattern id="cb-lattice-rose" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <path d="M0 0H14M0 0V14" stroke="#FFC4EC" stroke-opacity=".5" stroke-width="1.3"/><path d="M0 1.2H14M1.2 0V14" stroke="#4A1038" stroke-opacity=".35" stroke-width="1"/></pattern>
      <radialGradient id="cb-sheen" cx="28%" cy="12%" r="85%"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <pattern id="cb-lattice" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <path d="M0 0H14M0 0V14" stroke="#FF6BD6" stroke-opacity=".55" stroke-width="1.3"/><path d="M0 1H14" stroke="#fff" stroke-opacity=".08" stroke-width=".8"/></pattern>
      <pattern id="cb-quilt" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="16" height="16" fill="#C23E9C"/><rect x="1" y="1" width="14" height="14" rx="3" fill="url(#cb-pad)"/></pattern>
      <linearGradient id="cb-pad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF9BE3"/><stop offset=".55" stop-color="#E055B8"/><stop offset="1" stop-color="#8E2272"/></linearGradient>
      <linearGradient id="cb-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FBEDC4"/><stop offset=".5" stop-color="#E6C67E"/><stop offset="1" stop-color="#9C7634"/></linearGradient>
      <linearGradient id="cb-pink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF8ADF"/><stop offset=".5" stop-color="#E8459F"/><stop offset="1" stop-color="#9C1F6E"/></linearGradient>
      <filter id="cb-neon" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs></svg>`;
    document.body.prepend(d.firstElementChild);
  }
  // the pattern layer: a 100 × 140 card, sliced to fill whatever shape the grid gives
  const fill = (inner) => `<svg class="cb-fill" viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${inner}</svg>`;
  const emblem = (inner, size = 46) => `<svg class="cb-emblem" style="width:${size}%" viewBox="0 0 60 60" aria-hidden="true">${inner}</svg>`;
  const bolt = (x, y, s, paint, extra = "") => `<path transform="translate(${x} ${y}) scale(${s})" d="${BOLT}" fill="${paint}" ${extra}/>`;
  const BACKS = {
    A: () => fill(`<rect width="100" height="140" fill="url(#cb-rose)"/><rect width="100" height="140" fill="url(#cb-lattice-rose)"/>
        <rect x="5" y="5" width="90" height="130" rx="6" fill="none" stroke="#FFC4EC" stroke-opacity=".7" stroke-width="1.5"/>
        <rect width="100" height="140" fill="url(#cb-sheen)"/>`)
      + emblem(`<circle cx="30" cy="30" r="23" fill="#1A0820" stroke="#FF6BD6" stroke-width="3"/><circle cx="30" cy="30" r="18" fill="none" stroke="#FF6BD6" stroke-opacity=".35" stroke-width="1"/>
        ${bolt(20, 13, 0.85, "url(#cb-gold)", 'stroke="#5A3A10" stroke-width="0.6"')}`),
    B: () => fill(`<rect width="100" height="140" fill="url(#cb-plum)"/>
        <rect x="7" y="7" width="86" height="126" rx="8" fill="none" stroke="#FF6BD6" stroke-width="2.2" filter="url(#cb-neon)"/>
        <rect width="100" height="140" fill="url(#cb-sheen)"/>`)
      + emblem(`${bolt(15, 6, 1.4, "none", 'stroke="#FF8ADF" stroke-width="1.6" stroke-linejoin="round" filter="url(#cb-neon)"')}`, 62),
    C: () => fill(`<rect width="100" height="140" fill="url(#cb-quilt)"/><rect width="100" height="140" fill="url(#cb-sheen)"/>
        <rect x="4" y="4" width="92" height="132" rx="6" fill="none" stroke="#5A1048" stroke-width="2"/>`)
      + emblem(`<circle cx="30" cy="32" r="23" fill="#000" opacity=".35"/><circle cx="30" cy="30" r="23" fill="url(#cb-gold)"/><circle cx="30" cy="30" r="19" fill="none" stroke="#9C7634" stroke-width="1.2"/>
        ${bolt(20, 13, 0.85, "#2C0F2E")}`),
    D: () => fill(`<rect width="100" height="140" fill="#2C0F2E"/>
        <clipPath id="cb-top"><path d="M0 0H100V58L62 74 70 62 0 88Z"/></clipPath>
        <g clip-path="url(#cb-top)"><rect width="100" height="140" fill="url(#cb-rose)"/><rect width="100" height="140" fill="url(#cb-lattice-rose)"/></g>
        <path d="M0 88 70 62 62 74 100 58" fill="none" stroke="url(#cb-gold)" stroke-width="4" stroke-linejoin="round"/>
        <rect width="100" height="140" fill="url(#cb-sheen)"/>`),
  };
  window.CARDBACKS = { defs, back: (v) => BACKS[v](), NAMES: { A: "Lattice bolt", B: "Neon bolt", C: "Quilted", D: "Split" } };
})();
