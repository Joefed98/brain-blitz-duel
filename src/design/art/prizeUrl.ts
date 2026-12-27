import { PRIZES } from "./prizes.data";

/** A prize picture's address. On its own, so the economy's code can use it without reaching the tournament rules (economy-neutral-check). */
export function prizeUrl(name: string): string | null {
  const hash = PRIZES[name];
  return hash ? `/identity/prizes/${name}.webp?v=${hash}` : null;
}
