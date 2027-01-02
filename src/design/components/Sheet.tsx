import { useEffect, useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { Drawer } from "vaul";

import { effectNow, effectStartedSince, playCueSlot } from "@/lib/sound";

import { Button } from "./Button";
import { Icon } from "./Icon";
import { playSheetExit } from "./sheetExit";

/**
 * A bottom sheet (DESIGN.md section 5) on vaul: it follows the finger and a drag down past the
 * threshold dismisses it; a tap on the scrim, the ✕ or Escape closes it too. One shadow
 * (--jz-shadow-sheet), 20 px top corners, the grab handle on top.
 *
 * `skin` marks the sheet's own page skin (data-skin, theme.css / room-screens.css); `data` carries the
 * sheet's markers for checks (data-settings-sheet…), set on the dialog element itself.
 */
export function Sheet({
  open = true,
  onClose,
  title,
  closeLabel,
  skin,
  data,
  className,
  style,
  children,
  footer,
  header,
  repositionInputs,
  onKeyDown,
  ownLayers,
  quiet,
}: {
  open?: boolean;
  onClose: () => void;
  /** The visible heading (also the dialog's name). */
  title: string;
  /** The ✕'s accessible name, e.g. "Close settings". */
  closeLabel?: string;
  skin?: string;
  data?: Record<`data-${string}`, string>;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
  /** Pinned under the scrolling body (a Save button). */
  footer?: ReactNode;
  /** A sheet's own header in place of the title and ✕ (the chat's expand toggle); the title stays the dialog's name. */
  header?: ReactNode;
  /** vaul's keyboard handling; off where the sheet places itself over the keyboard (the chat). */
  repositionInputs?: boolean;
  onKeyDown?: (event: KeyboardEvent<HTMLDivElement>) => void;
  /**
   * A selector for layers drawn outside the sheet that belong to it (the chat's message menu). A modal sheet turns
   * pointer events off outside itself and closes on a tap outside; such a layer sets `pointer-events: auto`, and a
   * tap inside it doesn't close the sheet.
   */
  ownLayers?: string;
  /** No open / close sound: a sheet whose moment has a sound of its own (the room settings, the save-progress prompt). */
  quiet?: boolean;
}) {
  // N106 (Lane D, group 3): one sound as a sheet opens and one as it closes (any way: ✕, Cancel, the scrim, a drag, Escape,
  // or the caller unmounting it). A close that another effect just sounded for (a purchase, a save) stays quiet.
  useEffect(() => {
    if (quiet || !open) return;
    playCueSlot("moment.ui.sheet");
    return () => {
      if (!effectStartedSince(effectNow() - 350)) playCueSlot("moment.ui.sheet", 0.7);
    };
  }, [quiet, open]);
  // M1 (motion audit, Dec 2026): a caller that unmounts the sheet instead of passing open={false} still gets its
  // designed exit: a closing copy of the scrim and the sheet plays out and removes itself (sheetExit.ts).
  const overlayRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const openRef = useRef(open);
  openRef.current = open;
  useLayoutEffect(
    () => () => {
      if (openRef.current) playSheetExit(overlayRef.current, contentRef.current);
    },
    [],
  );
  const keepOpen = (event: { target: EventTarget | null; preventDefault: () => void }) => {
    if (ownLayers && event.target instanceof Element && event.target.closest(ownLayers)) event.preventDefault();
  };
  return (
    <Drawer.Root open={open} onOpenChange={(next) => (next ? undefined : onClose())} repositionInputs={repositionInputs ?? true}>
      <Drawer.Portal>
        <Drawer.Overlay ref={overlayRef} data-skin={skin ?? "room"} className="jz-sheet-scrim" />
        <Drawer.Content
          ref={contentRef}
          aria-label={title}
          aria-describedby={undefined}
          data-jz="sheet"
          data-skin={skin ?? "room"}
          {...data}
          className={`jz-sheet${className ? ` ${className}` : ""}`}
          style={style}
          onKeyDown={onKeyDown}
          {...(ownLayers ? { onPointerDownOutside: keepOpen, onInteractOutside: keepOpen } : {})}
        >
          <div aria-hidden="true" className="jz-sheet-grab" />
          {header ? (
            <>
              <Drawer.Title className="jz-sr-only sr-only">{title}</Drawer.Title>
              {header}
            </>
          ) : (
            <div className="jz-sheet-head">
              <Drawer.Title asChild>
                <h2>{title}</h2>
              </Drawer.Title>
              <Button variant="icon" onClick={onClose} aria-label={closeLabel ?? `Close ${title.toLowerCase()}`}>
                <Icon name="close" size={20} />
              </Button>
            </div>
          )}
          {children}
          {footer}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
