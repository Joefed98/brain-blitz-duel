/**
 * How far a reveal's content runs past the box it scrolls in (CSS px), at the pictures' own size. The reveal's fit
 * (AnswerReveal's useRevealFit) scales a picture and gives it a margin that takes the freed room back; a game that sizes
 * its own picture from the room left must measure without them, or it reads that margin as free room, draws too large and
 * is scaled down again, its labels with it.
 */
export function revealOverflow(scroller: HTMLElement): number {
  const fitted = Array.from(scroller.querySelectorAll<HTMLElement>("canvas")).filter((el) => el.style.transform || el.style.marginBottom);
  const was = fitted.map((el) => ({ el, transform: el.style.transform, margin: el.style.marginBottom }));
  for (const { el } of was) {
    el.style.transform = "";
    el.style.marginBottom = "";
  }
  const over = scroller.scrollHeight - scroller.clientHeight;
  for (const { el, transform, margin } of was) {
    el.style.transform = transform;
    el.style.marginBottom = margin;
  }
  return over;
}
