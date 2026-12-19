/**
 * Curling curlRev 5's bank: 60 seeds on which the oracle (scripts/curling-oracle.ts, curlRev 4's search with the red
 * team's throws played between yours) played eight stones, answering each red as it came, to full closeness credit
 * (counting stones at or past the level's full line) with every red of the end out of the house at the end, scoring 200 through the server's replay on
 * curlRev 5 (of 70 candidates). Built by `bun scripts/curling-bank.ts --rev=5`; `--check` and curling-v5-check
 * replay the proofs (scripts/fixtures/curling-witness-v5.json). Server-only.
 */
export const CURLING_BANK_V5: readonly number[] = [1455954419,1474092843,80873241,1063819366,146096780,1184411364,1597544690,1290139017,129876902,177985853,1535339465,1587022637,778954107,215989670,1326685547,1633416336,2020163143,2092914298,1708398450,1380363588,87377931,1363958993,755319686,1764697157,605962082,1702103972,2091564101,908223925,1975207633,1914907400,1659992069,1890280774,492361752,1035890820,156145639,1374225471,1971232674,2076484934,2000665712,128881994,41305434,1365838373,1916045069,1353688750,1808019480,1586465262,102979170,1087334385,745324360,833667563,1669827520,1367938889,896848963,1059560925,488984320,286537566,912208186,1214741298,2052605866,1159963169];

/**
 * The skill-band tool's seed index n → a curlRev 5 bank seed: the tuning seeds (0–29) are the bank's first 30; the
 * fresh seeds (10000 on) start at its 31st, so the two sets never share a seed.
 */
export function curlingBankV5SeedFor(n: number): number {
  const len = CURLING_BANK_V5.length;
  return n < 10000 ? CURLING_BANK_V5[n % len]! : CURLING_BANK_V5[Math.min(30, len - 1) + ((n - 10000) % Math.max(1, len - Math.min(30, len - 1)))]!;
}
