/**
 * Signing the live Worker's calls to the main app (Wave 0 PR 2; docs/wave-0/plan.md 1.7): HMAC-SHA-256 of the exact body
 * with `LIVE_HMAC_KEY`, base64url, in the `x-live-signature` header. The body carries its own server time (`at`), so the
 * main app can refuse a replayed call. WebCrypto only. It lives here, not in workers/live/, because both sides use it.
 */
const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function key(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
}

export const LIVE_SIGNATURE_HEADER = "x-live-signature";

export async function signBody(body: string, secret: string): Promise<string> {
  return toBase64Url(new Uint8Array(await crypto.subtle.sign("HMAC", await key(secret), encoder.encode(body))));
}

/** Constant-time check of a body's signature (the main app and the checks). */
export async function bodySigned(body: string, signature: string, secret: string): Promise<boolean> {
  const expected = await signBody(body, secret);
  if (expected.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  return diff === 0;
}
