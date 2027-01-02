# Pace, second lap

Follow-up to the [first table](pace-measurements.md) and [standard](pace-standard.md). All browser observations use the same local production Node setup, throttled Chromium, touch emulation, 2× CPU slowdown and 80 ms at 10/2 Mbps unless noted. No phone or live server. Baseline for this lap is be59f6e9b3. Comparisons are individual runs on a shared four-core host. Values in ms, 390×844 first and 375×667 second.

## Home

| Metric | 390 before → after | 375 before → after |
|---|---|---|
| First content, goal ≤1000 | 1760 → 1652 F | 1604 → 1260 F |
| Home banner and launch dismissed | 8254 → 7601 | 7852 → 6592 |

The dial sheet now starts before the route head. The client build selects active art once and packs the sound manifest without the recording catalogue. The client catalogue chunk fell from 355,255 to about 212,000 bytes before compression. The art now splits across the shared avatar and selected cosmetics modules. The generated values match every original entry. Standalone Node now negotiates gzip, which Cloudflare handles independently. The 390 trace recorded 4,561,842 → 1,278,907 bytes across completed resource entries, excluding the document and opaque responses. Do not extrapolate that transfer saving to a compressed edge. One additional 390 baseline run timed out at 90 s. A third-party challenge script reported a tunnel error in this environment.

The browser still requested about 200 resources. Later imports and hydration remain substantial. Both cold paints failed. On local tester accounts the Shop marker took 1792 → 961 and 3745 → 2717, the Pass marker 259 → 280 and 364 → 1094. Those markers do not guarantee that rewards have arrived.
