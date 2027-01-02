import { Suspense, type ComponentType } from "react";

/** Independent loads so an optional picture or replay never holds the page.
 * Draw synchronously when warm. A failed prefetch can be tried again on demand. */
export function revealGroup<M extends object>(fetchModule: () => Promise<M>) {
  let parts: M | null = null;
  let loading: Promise<M> | null = null;
  function load() {
    loading ??= fetchModule().then(
      (m) => (parts = m),
      (error: unknown) => {
        loading = null;
        throw error;
      },
    );
    return loading;
  }

  function part<K extends keyof M & string>(key: K): M[K] {
    const Now = (props: object) => {
      if (!parts) throw load();
      const Real = parts[key] as unknown as ComponentType<object>;
      return <Real {...props} />;
    };
    const Late = (props: object) => (
      <Suspense fallback={null}>
        <Now {...props} />
      </Suspense>
    );
    Late.displayName = `Reveal(${key})`;
    return Late as unknown as M[K];
  }
  return { load, part };
}
