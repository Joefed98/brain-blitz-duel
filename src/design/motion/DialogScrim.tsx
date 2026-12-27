import type { ComponentProps } from "react";

import { useDialogMotion } from "./useDialogMotion";

/**
 * A dialog's scrim, as an element: draw it only while the dialog is open, with the panel inside it, and it rises and sinks as
 * the sheets do (useDialogMotion). For a dialog drawn part-way down a larger component, where a hook has nowhere to go.
 */
export function DialogScrim({
  motion = "rise",
  ...props
}: Omit<ComponentProps<"div">, "ref"> & { motion?: Parameters<typeof useDialogMotion>[0] }) {
  return <div {...props} {...useDialogMotion(motion)} />;
}
