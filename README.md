# RADAR-X — Roblox Breakout Ranking Engine

A deterministic, dependency-free Node.js 22 submission for Make.fun's **Undervisited Radar** competition.

## Runtime contract

- Entrypoint: `main.ts` at repository root.
- Reads each `*.in` JSON snapshot from `/input` (or `MAKEFUN_INPUT_DIR`).
- Writes the matching `*.out` answer to `/output` (or `MAKEFUN_OUTPUT_DIR`).
- Loads the fitted forest and regime decision policy from adjacent `model.json`.
- Emits at most 10 unique eligible game IDs (fewer than 25,000 visits).
- Uses no network, external packages, API keys, or runtime randomness.

## Prediction strategy

The 31-feature forest ranks games using visit momentum and acceleration, daily volatility, favorites per visit, session length, age, and platform regime. A platform-wide regime estimate also controls shortlist size. Platform drift below the calibrated negative threshold returns an empty list; viral weeks return up to 10 games; normal weeks return 5; quiet weeks return 2. The shorter quiet-week shortlist reduces false picks, which the competition's normalized ranking score penalizes.

The regime thresholds and shortlist sizes are in `model.json`. The forest is deterministic and runs over the full daily history supplied by the kit. Names, creators, IDs, and dates are not used as predictive signals.

## Public validation

I ran the kit's reference checker on all 13 public cases. Every case passed before and after the shortlist adjustment. On the three quiet public snapshots, changing the quiet shortlist from 3 to 2 raised `p01` and `p02` from 0.7654 to 1.0000; `p03` remained 0.7654. The other 10 case scores were unchanged. The sum of the 13 per-case normalized scores rose from about 11.182 to 11.651. These are public development results only; hidden-test performance is unknown.

The local Node binary in this workspace cannot strip TypeScript, so local checker runs used temporary `.mjs` copies of the JS-compatible entrypoint and checker. The submitted source remains `main.ts`, as required by the kit's Node 22 runtime. In a compatible Node installation, run it with:

```sh
node main.ts
```

## Submission note

The competition requires authentic `makefun record` session transcripts. These must be recorded by the entrant's supported Make.fun coding-agent session; they are not included or fabricated in this source bundle.
