// The five events and the five things a thumb does, drawn by hand on a 24 grid.
const s = (d, x = "") => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${x}>${d}</svg>`;
export const EV = {
  sprint: s('<path d="M4 6l5 6-5 6M10 6l5 6-5 6M16 6l5 6-5 6"/>'),
  jump: s('<path d="M2 19h6"/><path d="M8 17C10 6 17 6 20 15" stroke-dasharray="2.2 3"/><path d="M13 20c2-2 7-2 9 0"/>'),
  high: s('<path d="M4 21V9M20 21V9M4 12h16"/><path d="M7 8.500C9 3 14 3 17 8"/>'),
  hammer: s('<circle cx="17" cy="17" r="4.200" fill="currentColor" stroke="none"/><path d="M14 14L7.500 7.500M4 9.500L9.500 4z"/>'),
  vault: s('<path d="M5 21C9 17 9 11 6 5"/><path d="M12 4h10M21 4v17"/><circle cx="8.500" cy="4" r="1.700" fill="currentColor" stroke="none"/>'),
};
const thumb = (x, y, r = 3.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;
export const TH = {
  sprint: s(thumb(12, 12) + '<path d="M12 4.500a7.500 7.500 0 0 1 7.500 7.500M12 19.500A7.500 7.500 0 0 1 4.500 12"/>'),
  jump: s(thumb(12, 12) + '<circle cx="12" cy="12" r="8" stroke-opacity=".35"/><path d="M12 4a8 8 0 0 1 6.900 12"/>'),
  high: s('<path d="M19 21C19 13 15 7 6 5" stroke-opacity=".6"/><path d="M9 2.500L5 5l3 4"/>' + thumb(18, 14.500)),
  hammer: s('<path d="M19.500 9A8 8 0 1 0 20 13"/><path d="M20.500 4.500V9.500H15.500"/>' + thumb(12, 20, 3)),
  vault: s(thumb(12, 6) + '<path d="M12 11v10M8 17l4 4 4-4"/>'),
};
export const NAME = { sprint: "Sprint", jump: "Long jump", high: "High jump", hammer: "Hammer", vault: "Pole vault" };
export const ORDER = ["sprint", "jump", "high", "hammer", "vault"];
export const VERB = { sprint: "Tap", jump: "Hold", high: "Slide", hammer: "Circle", vault: "Pull" };
// The game's own sign: five bars, the middle one a bolt's height above the rest
export const MOTIF = '<svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor"><path d="M2 14.500h3V22H2zM6.600 10h3v12h-3zM11.100 3.500h3V22h-3zM15.700 8h3v14h-3zM20.200 12.500h2.300V22h-2.300z"/></svg>';
