import { useEffect, useMemo, useState } from "react";

import { Button, Segmented, Sheet, Skeleton } from "@/design/components";
import type { ShareCardKind } from "@/lib/share/cards";

/**
 * The share sheet (stage 8 PR 6; Joe's plan v5): tapping Share raises it with the card itself as the preview (it fades
 * up, its parts uncovered top to bottom; reduced motion: a fade), then the format choice and Share. Card sends the
 * image with the text and link; Link sends the text and link alone. Story video joins the choice once a game's clip
 * exists (PR 9 draws its end card); until then it isn't offered. The share itself is the system sheet, opened straight
 * from this Share tap (iOS needs a tap).
 */
export type ShareFormat = "card" | "link";

export function ShareSheet({
  open,
  onClose,
  image,
  kind,
  busyLabel,
  onShare,
}: {
  open: boolean;
  onClose: () => void;
  /** The drawn card (null while it draws, or where it can't be drawn). */
  image: File | null;
  kind: ShareCardKind;
  /** The Share button's word after the clipboard fallback ("Copied"), else null. */
  busyLabel: string | null;
  onShare: (format: ShareFormat) => void;
}) {
  const [format, setFormat] = useState<ShareFormat>("card");
  const url = useMemo(() => (image && typeof URL !== "undefined" && URL.createObjectURL ? URL.createObjectURL(image) : null), [image]);
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);
  const chosen: ShareFormat = image ? format : "link";
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Share"
      closeLabel="Close share"
      skin="room"
      data={{ "data-share-sheet": kind }}
      footer={
        <div className="jz-share-sheet-foot">
          <Segmented<ShareFormat>
            label="Share as"
            radio
            value={chosen}
            onChange={setFormat}
            options={[
              { value: "card", label: "Card", disabled: !image, data: { "data-share-format": "card" } },
              { value: "link", label: "Link", data: { "data-share-format": "link" } },
            ]}
          />
          <Button variant="gold" block data-share-sheet-share={chosen} onClick={() => onShare(chosen)}>
            <span aria-live="polite">{busyLabel ?? "Share"}</span>
          </Button>
        </div>
      }
    >
      <div className="jz-share-sheet-body">
        {url ? (
          <img className="jz-share-card" data-share-preview src={url} alt="Your share card" width={1080} height={1350} />
        ) : (
          <Skeleton kind="card" className="jz-share-card" />
        )}
      </div>
    </Sheet>
  );
}
