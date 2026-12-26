/**
 * Loads the first-time welcome's screens (welcomeParts.ts): their own chunk, so nobody but a brand new player's first open
 * fetches them. The app's root asks for them while the opening is up (routes/__root.tsx); Practice draws them once here.
 */
type Parts = typeof import("./welcomeParts");

let parts: Parts | null = null;
let loading: Promise<Parts> | null = null;

export function loadWelcome(): Promise<Parts> {
  if (parts) return Promise.resolve(parts);
  loading ??= import("./welcomeParts").then(
    (m) => (parts = m),
    (error: unknown) => {
      loading = null;
      throw error;
    },
  );
  return loading;
}

/** The loaded screens, or null while they are still coming. */
export function loadedWelcome(): Parts | null {
  return parts;
}
