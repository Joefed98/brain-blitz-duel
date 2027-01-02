/**
 * The picture that was there (display only): a still copy of a guide's play screen, canvases and all, laid exactly over it.
 * The next clip opens underneath and the copy melts away over it, so one step becomes the next and never cuts to it.
 */

/** Every animation in `root`, by the element it runs on, the pseudo-element and its name. */
function animationsOf(root: HTMLElement): Map<string, Animation> {
  const order = new Map<Element, number>([...root.querySelectorAll("*")].map((el, i) => [el, i]));
  const out = new Map<string, Animation>();
  for (const a of root.getAnimations?.({ subtree: true }) ?? []) {
    const effect = a.effect as KeyframeEffect | null;
    const i = effect?.target ? order.get(effect.target) : undefined;
    if (i !== undefined) out.set(`${i}|${effect!.pseudoElement ?? ""}|${(a as CSSAnimation).animationName ?? a.id}`, a);
  }
  return out;
}

/** Copies `shell` as it stands now and puts the copy in front of it. */
export function ghostOf(shell: HTMLElement): HTMLElement {
  const copy = shell.cloneNode(true) as HTMLElement;
  const drawn = [...shell.querySelectorAll("canvas")];
  for (const [i, canvas] of [...copy.querySelectorAll("canvas")].entries()) {
    const from = drawn[i]!;
    if (from.width && from.height) canvas.getContext("2d")?.drawImage(from, 0, 0);
  }
  for (const img of copy.querySelectorAll("img")) img.decoding = "sync";
  copy.setAttribute("data-guide-ghost", "");
  shell.after(copy);
  // A copied element starts its CSS animations again: each stands where the real one is.
  const real = animationsOf(shell);
  for (const [key, a] of animationsOf(copy)) {
    try {
      a.pause();
      const at = real.get(key)?.currentTime;
      if (at !== undefined && at !== null) a.currentTime = at;
      else a.finish();
    } catch {
      // One that never ends stays paused where it is.
    }
  }
  return copy;
}
