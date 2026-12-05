/**
 * The on/off knob drawn at the right of a switch row (the row itself is the role="switch" button, so
 * the whole row toggles). Decorative: hidden from screen readers. `disabled` greys the knob itself when its row
 * can't be switched (the row carries the real `disabled`).
 */
export function SwitchKnob({ on, disabled = false }: { on: boolean; disabled?: boolean }) {
  return (
    <span
      aria-hidden="true"
      data-jz="switch"
      className="jz-switch"
      data-on={on ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
    >
      <span />
    </span>
  );
}
