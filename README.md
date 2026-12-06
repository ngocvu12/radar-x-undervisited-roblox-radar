# RADAR-X — Roblox Breakout Ranking Engine

A deterministic, dependency-free Node.js 22 entry for the Make.fun **Undervisited Radar** competition.

## Runtime contract

- Entrypoint: `main.ts` at repository root.
- Reads each `*.in` JSON snapshot from `/input` (or `MAKEFUN_INPUT_DIR`).
- Writes the matching `*.out` JSON answer to `/output` (or `MAKEFUN_OUTPUT_DIR`).
- Loads the trained ensemble from the adjacent `model.json`.
- Emits at most 10 unique IDs, only for games with fewer than 25,000 visits.
- No network access, external packages, API keys, or runtime randomness.

## Model

The model combines a 31-feature, regime-aware random-forest ensemble with a platform-wide regime estimate. It uses visit momentum, recent acceleration, volatility, favorites, session length, game age, activity gaps, and platform-level trend features. A separate sparse-input path handles the sponsor's seven-day example.

## Local validation

Validated against the kit's official public reference checker on `ex1` and `p01`–`p12`. All 13 public cases pass. This is only the public development set; hidden-test performance is unknown and no placement is guaranteed.

For Node.js 22 versions requiring explicit type stripping, run:

```bash
node --experimental-strip-types main.ts
```

The Make.fun Node 22 runtime may run `node main.ts` directly, as specified by the kit.

## Submission note

The competition requires authentic `makefun record` session transcripts. These must be recorded by the entrant's supported Make.fun coding-agent session; they are not included or fabricated in this source bundle.
