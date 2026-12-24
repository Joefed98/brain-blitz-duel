/** Top Bins' two plates on the pitch: how the next kick is taken (signed look, December 2026). */
import "./freekickPlates.css";

import { PlayActions, PlayButton } from "@/components/frame/Placement";
import { useRoundEnd } from "@/lib/roundEnd/moment";

const KICKS = [
  { id: "direct", label: "Direct" },
  { id: "pass", label: "Short pass" },
] as const;

export function FreekickPlates({ mode, onPick }: { mode: "direct" | "pass"; onPick: (mode: "direct" | "pass") => void }) {
  const end = useRoundEnd("freekick");
  const lost = end?.outcome.result === "loss";
  return (
    <div className="fk-plates" role="radiogroup" aria-label="Kick" data-end={lost ? "lost" : undefined}>
      <PlayActions>
        {KICKS.map((k) => (
          <PlayButton key={k.id} tone="blue" role="radio" aria-checked={mode === k.id} data-mode={k.id} className="fk-plate" onClick={() => onPick(k.id)}>
            <span>{k.label}</span>
          </PlayButton>
        ))}
      </PlayActions>
    </div>
  );
}
