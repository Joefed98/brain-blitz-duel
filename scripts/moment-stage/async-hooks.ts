/** The page has no server: the start framework's storage, for a browser that only draws. */
export class AsyncLocalStorage {
  getStore() {
    return undefined;
  }
  run<T>(_: unknown, fn: () => T): T {
    return fn();
  }
}
