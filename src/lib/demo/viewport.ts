/**
 * A demo's own viewport (24 Dec 2026, display only). A staged demo lays the real play screen out at the size it was
 * recorded at and scales the whole of it to fit the intro's box. The stages measure themselves on screen
 * (getBoundingClientRect) to size their canvases and to read a finger, so inside a scaled copy they would size twice and
 * read every distance short. While a demo is mounted, elements inside it measure as if it stood unscaled with its corner
 * at the page's: a stage then runs exactly as it did when it was recorded. Every element outside the demo is untouched.
 */
let root: HTMLElement | null = null;
let undo: (() => void) | null = null;

const inside = (el: Node): boolean => root !== null && root.contains(el);

function frame(): { left: number; top: number; k: number } {
  const r = realRect.call(root!);
  return { left: r.left, top: r.top, k: root!.offsetWidth > 0 ? r.width / root!.offsetWidth || 1 : 1 };
}

let realRect: (this: Element) => DOMRect = function () {
  return new DOMRect();
};

/** Where a point of the demo's own viewport is on the page. */
export function demoToPage(x: number, y: number): { x: number; y: number } {
  const f = frame();
  return { x: f.left + x * f.k, y: f.top + y * f.k };
}

export function openDemoViewport(el: HTMLElement): () => void {
  undo?.();
  const elem = Element.prototype;
  const svg = SVGGraphicsElement.prototype;
  const rect = elem.getBoundingClientRect;
  const rects = elem.getClientRects;
  const ctm = svg.getScreenCTM;
  realRect = rect;
  root = el;
  const own = (r: DOMRect) => {
    const f = frame();
    return new DOMRect((r.left - f.left) / f.k, (r.top - f.top) / f.k, r.width / f.k, r.height / f.k);
  };
  elem.getBoundingClientRect = function (this: Element) {
    const r = rect.call(this);
    return inside(this) ? own(r) : r;
  };
  elem.getClientRects = function (this: Element) {
    const list = rects.call(this);
    return inside(this) ? ([...list].map(own) as unknown as DOMRectList) : list;
  };
  svg.getScreenCTM = function (this: SVGGraphicsElement) {
    const m = ctm.call(this);
    if (!m || !inside(this)) return m;
    const f = frame();
    return new DOMMatrix([1 / f.k, 0, 0, 1 / f.k, -f.left / f.k, -f.top / f.k]).multiply(m) as unknown as DOMMatrix;
  };
  undo = () => {
    elem.getBoundingClientRect = rect;
    elem.getClientRects = rects;
    svg.getScreenCTM = ctm;
    root = null;
    undo = null;
  };
  const close = undo;
  return () => {
    if (undo === close) close();
  };
}

/**
 * Runs `fire` with the page's hit test reading the demo's own viewport too: a stage that looks for what is under a
 * dragged finger (elementFromPoint with the event's own point) finds it. Only for the time of the call.
 */
export function withDemoHits<T>(fire: () => T): T {
  const doc = Document.prototype;
  const one = doc.elementFromPoint;
  const all = doc.elementsFromPoint;
  // Only the demo's own: the intro's still picture may lie over it until it is ready.
  const own = (page: Document, x: number, y: number) => {
    const p = demoToPage(x, y);
    return all.call(page, p.x, p.y).filter(inside);
  };
  doc.elementFromPoint = function (this: Document, x: number, y: number) {
    return own(this, x, y)[0] ?? null;
  };
  doc.elementsFromPoint = function (this: Document, x: number, y: number) {
    return own(this, x, y);
  };
  try {
    return fire();
  } finally {
    doc.elementFromPoint = one;
    doc.elementsFromPoint = all;
  }
}
