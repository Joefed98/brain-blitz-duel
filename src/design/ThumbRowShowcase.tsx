import { useState } from "react";

import { ThumbRow, ThumbRowContext, ThumbRowHost } from "@/components/frame/ThumbRow";
import { Button } from "@/design/components";
import "./thumb-row-showcase.css";

/**
 * The thumb row (/dev-design, development only; stage 2a PR 3): the frame's row at the foot of a game's column, drawn here with sample
 * buttons moved in through `<ThumbRow>`, and the same row with nothing in it, which is not drawn at all (what every game
 * is today until it moves its buttons in).
 */
function Mock({ withButtons }: { withButtons: boolean }) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  return (
    <div data-thumb-mock={withButtons ? "filled" : "empty"} className="thumb-mock">
      <div className="thumb-mock-board" aria-hidden="true" />
      <ThumbRowContext.Provider value={host}>
        {withButtons ? (
          <ThumbRow>
            <Button variant="secondary" size={44}>Undo</Button>
            <Button variant="secondary" size={44}>Reset</Button>
            <Button variant="gold" size={44}>Hint</Button>
          </ThumbRow>
        ) : null}
      </ThumbRowContext.Provider>
      <ThumbRowHost setNode={setHost} />
    </div>
  );
}

export function ThumbRowShowcase() {
  return (
    <section data-thumb-row-showcase className="flex flex-col gap-4">
      <h2 className="jz-title">Thumb row</h2>
      <p className="jz-gallery-label">
        The frame’s row for a game that has on-screen buttons: one centred row at the foot of the column, every button a 44 px target. Empty
        (no game has moved its buttons in yet) it is not drawn and takes no room.
      </p>
      <Mock withButtons />
      <Mock withButtons={false} />
    </section>
  );
}
