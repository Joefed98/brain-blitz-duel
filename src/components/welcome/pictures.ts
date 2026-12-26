/** The longest a screen waits for its pictures; one that hasn't come by then arrives in its place. */
const PICTURES_MS = 2_500;

/** Resolves once every picture in `root` is decoded, or has failed, or PICTURES_MS have gone. */
export function drawnPictures(root: ParentNode | null): Promise<void> {
  const images = [...(root?.querySelectorAll("img") ?? [])];
  const all = Promise.all(images.map((img) => img.decode().catch(() => undefined)));
  return Promise.race([all, new Promise((done) => setTimeout(done, PICTURES_MS))]).then(() => undefined);
}

/** Fetches pictures a later step draws, so they are there when it opens. */
export function fetchPictures(urls: readonly string[]): void {
  for (const url of urls) new Image().src = url;
}
