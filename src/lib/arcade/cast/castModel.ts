/** The cast's colours for the Captain's 3D model (scripts/three-art/cast/suit3d.py): three bytes a corner, his surfaces in name order. Display only. */
import type { CharacterId } from "./cast";
import { CAST_MODEL_URL } from "./castSuits.data";

const suits = new Map<CharacterId, Promise<void> | Uint8Array | null>();

/** A character's colours, or null until they are here (asking fetches them once). */
export function modelColours(who: CharacterId): Uint8Array | null {
  let s = suits.get(who);
  if (s === undefined) {
    s = fetch(CAST_MODEL_URL[who])
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((b) => void suits.set(who, new Uint8Array(b)))
      .catch(() => void suits.set(who, null));
    suits.set(who, s);
  }
  return s instanceof Uint8Array ? s : null;
}

/** Settles when a character's colours are here, or never will be. */
export async function loadModelColours(who: CharacterId | null): Promise<void> {
  if (who && !modelColours(who)) await suits.get(who);
}
