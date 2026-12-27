/**
 * "Something was paid out" (coins or an item), said by code that must not know who shows it: the pass's own rules may not
 * reach the identity code, which leads to the ranking (economy-neutral-check). identityApi.ts listens once it is loaded;
 * before that no balance is on the screen, and the first one is read fresh.
 */
let listener: (() => void) | null = null;

export function onPaidOut(fn: () => void): void {
  listener = fn;
}

export function notePaidOut(): void {
  listener?.();
}
