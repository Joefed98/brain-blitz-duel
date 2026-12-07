import { useCallback, useRef, type ReactNode, type Ref, type RefObject } from "react";

import { useFitName } from "./fitName";

type DataAttrs = { [key: `data-${string}`]: string | undefined };

/**
 * A player's name drawn whole, never cut with "…" (Joe's rule, 4 Dec 2026): `useFitName` on a box and its text, so the
 * name shrinks to fit (down to 10 px) and only past that takes two lines. `text` is what is fitted (and the key that
 * re-measures it); `children` replaces it in the markup when the line has parts of its own (the Daily's "Ann and 2
 * others"). `drop` is put away first (a tier emblem beside the name). `boxRef` hands the box to a caller that measures
 * it too. Display only.
 */
export function FitName({
  text,
  className,
  children,
  drop,
  boxRef,
  ...attrs
}: {
  text: string;
  className?: string;
  children?: ReactNode;
  drop?: RefObject<HTMLElement | null>;
  boxRef?: Ref<HTMLSpanElement>;
} & DataAttrs) {
  const box = useRef<HTMLSpanElement | null>(null);
  const inner = useRef<HTMLSpanElement>(null);
  const setBox = useCallback(
    (el: HTMLSpanElement | null) => {
      box.current = el;
      if (typeof boxRef === "function") boxRef(el);
      else if (boxRef) (boxRef as { current: HTMLSpanElement | null }).current = el;
    },
    [boxRef],
  );
  useFitName(box, inner, text, drop);
  return (
    <span ref={setBox} className={className} data-fit-name="" {...attrs}>
      <span ref={inner} data-fit-text="">
        {children ?? text}
      </span>
    </span>
  );
}
