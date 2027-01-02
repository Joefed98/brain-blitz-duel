/**
 * Drawing a match's secrets (docs/live/server-plan.md section 24): the live server, and the main app once when it stores the
 * match. Never in a phone's bundle, and nothing here is ever sent, logged or stored.
 *
 * The match key is an HMAC-SHA-256 with the secret both Workers hold, over a label of its own and the match's terms. Each
 * number is an HMAC with that key over its own hand, seat and place, so one says nothing about another, and knowing the
 * seed, the ticket and one's own numbers says nothing at all.
 *
 * SHA-256 is written out because the host runs on one tick and WebCrypto only answers later; live-secrets-check holds it
 * against the runtime's own.
 */
import type { Opening, Revealed, SecretAsk } from "./secrets";

const K = Uint32Array.from({ length: 64 }, (_, i) => fractionBits(prime(i), 1 / 3));
const H0 = Uint32Array.from({ length: 8 }, (_, i) => fractionBits(prime(i), 1 / 2));

function prime(index: number): number {
  let n = 1;
  for (let left = index; left >= 0; ) {
    n++;
    let whole = true;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) whole = false;
    if (whole) left--;
  }
  return n;
}

/** The first 32 bits after the point of `n` to the power `p` (1/2 or 1/3), found in whole numbers. */
function fractionBits(n: number, p: number): number {
  const power = Math.round(1 / p);
  const target = BigInt(n) << BigInt(32 * power);
  let low = 0n;
  let high = 1n << 40n;
  while (high - low > 1n) {
    const mid = (low + high) >> 1n;
    if (mid ** BigInt(power) <= target) low = mid;
    else high = mid;
  }
  return Number(low & 0xffffffffn);
}

const turn = (x: number, n: number): number => (x >>> n) | (x << (32 - n));

export function sha256(data: Uint8Array): Uint8Array {
  const blocks = new Uint8Array(((data.length + 9 + 63) >> 6) << 6);
  blocks.set(data);
  blocks[data.length] = 0x80;
  const view = new DataView(blocks.buffer);
  view.setUint32(blocks.length - 8, Math.floor(data.length / 0x20000000));
  view.setUint32(blocks.length - 4, data.length << 3);
  const h = H0.slice();
  const w = new Uint32Array(64);
  for (let at = 0; at < blocks.length; at += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(at + i * 4);
    for (let i = 16; i < 64; i++) {
      const x = w[i - 15]!;
      const y = w[i - 2]!;
      w[i] = w[i - 16]! + (turn(x, 7) ^ turn(x, 18) ^ (x >>> 3)) + w[i - 7]! + (turn(y, 17) ^ turn(y, 19) ^ (y >>> 10));
    }
    let [a, b, c, d] = [h[0]!, h[1]!, h[2]!, h[3]!];
    let [e, f, g, k] = [h[4]!, h[5]!, h[6]!, h[7]!];
    for (let i = 0; i < 64; i++) {
      const t1 = (k + (turn(e, 6) ^ turn(e, 11) ^ turn(e, 25)) + ((e & f) ^ (~e & g)) + K[i]! + w[i]!) | 0;
      const t2 = ((turn(a, 2) ^ turn(a, 13) ^ turn(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      k = g;
      g = f;
      f = e;
      e = (d + t1) | 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) | 0;
    }
    const add = [a, b, c, d, e, f, g, k];
    for (let i = 0; i < 8; i++) h[i] = h[i]! + add[i]!;
  }
  const out = new Uint8Array(32);
  const put = new DataView(out.buffer);
  for (let i = 0; i < 8; i++) put.setUint32(i * 4, h[i]!);
  return out;
}

const encoder = new TextEncoder();
const join = (a: Uint8Array, b: Uint8Array): Uint8Array => {
  const out = new Uint8Array(a.length + b.length);
  out.set(a);
  out.set(b, a.length);
  return out;
};

export function hmacSha256(key: Uint8Array, text: string): Uint8Array {
  const short = key.length > 64 ? sha256(key) : key;
  const pad = (by: number): Uint8Array => {
    const block = new Uint8Array(64).fill(by);
    for (let i = 0; i < short.length; i++) block[i]! ^= short[i]!;
    return block;
  };
  return sha256(join(pad(0x5c), sha256(join(pad(0x36), encoder.encode(text)))));
}

/** The match a key is for. */
export interface SecretTerms {
  room: string;
  gi: number;
  round: number;
  game: string;
  rev: number;
  seed: number;
}

const LABEL = "joulz-live-secret-1";

export class SecretDraw {
  readonly #key: Uint8Array;
  #pack: { name: string; cards: number[] } | null = null;

  constructor(secret: string, { room, gi, round, game, rev, seed }: SecretTerms) {
    if (secret.length < 32) throw new Error("no secret to draw with");
    this.#key = hmacSha256(encoder.encode(secret), [LABEL, room, gi, round, game, rev, seed].join("|"));
  }

  /** One number from 0 to `of` - 1, none likelier than another: a draw in the uneven end of the range is drawn again. */
  #one(name: string, of: number): number {
    const wide = of > 256;
    const range = wide ? 0x1_0000_0000 : 256;
    const even = range - (range % of);
    for (let go = 0; ; go++) {
      const bytes = hmacSha256(this.#key, `${name}.${go}`);
      const view = new DataView(bytes.buffer);
      for (let i = 0; i < 32; i += wide ? 4 : 1) {
        const v = wide ? view.getUint32(i) : bytes[i]!;
        if (v < even) return v % of;
      }
    }
  }

  draw({ hand, seat, n, of, pack }: SecretAsk): number[] {
    if (!pack) return Array.from({ length: n }, (_, i) => this.#one(`${hand}.${seat}.${i}.${of}`, of));
    if (seat < 0 || (seat + 1) * n > of) throw new Error("a pack too small for the seats");
    const name = `pack.${hand}.${of}`;
    if (this.#pack?.name !== name) {
      const cards = Array.from({ length: of }, (_, i) => i);
      for (let i = of - 1; i > 0; i--) {
        const j = this.#one(`${name}.${i}`, i + 1);
        [cards[i], cards[j]] = [cards[j]!, cards[i]!];
      }
      this.#pack = { name, cards };
    }
    return this.#pack.cards.slice(seat * n, (seat + 1) * n);
  }

  open(asks: readonly SecretAsk[]): Opening {
    return asks.map((ask) => this.draw(ask));
  }

  /** Whether everything a replay opened is what this key draws: the main app's word, before it stores the match. */
  drew(revealed: readonly Revealed[]): boolean {
    return revealed.every(({ asks, values }) => JSON.stringify(this.open(asks)) === JSON.stringify(values));
  }
}
