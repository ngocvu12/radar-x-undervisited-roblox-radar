# RADAR-X

RADAR-X forecasts which under-25,000-visit Roblox games will reach 100,000 total visits during the 30 days after a snapshot. It is a deterministic Node.js entry with a fitted decision forest and a platform-regime policy.

## Competition contract

For each `*.in` file in `/input` (or `MAKEFUN_INPUT_DIR`), the program reads a JSON object containing `snapshot_date` and `games`. Competition snapshots have 240–340 records and 14 oldest-to-newest daily visit counts per game. Eligible records have fewer than 25,000 total visits. The program writes the matching `*.out` file under `/output` (or `MAKEFUN_OUTPUT_DIR`) as `{"ranked":["game-id", ...]}`. The list contains no more than 10 unique string IDs from eligible records.

The seven-day public example has shorter history and omits `creator`. That format uses its own simple momentum, favorite-rate, and session-length ranking, so it continues to produce the example's required single answer. Hidden competition snapshots use the complete 14-day record format.

## Ranking approach

For full snapshots, `main.ts` builds 31 numeric features from each record: log-scaled visit totals and recent counts, log-linear trends over several windows, acceleration, volatility, recent-to-baseline ratios, activity and zero-day counts, favorite and session signals, release age, and the 90th percentile of daily visits. It adds three shared platform indicators: median established-game drift, the share of games with rising trends, and the recent change from the early snapshot period. `model.json` stores the 31-feature forest, its training metadata, and the regime policy.

The forest estimates relative breakout likelihood. The regime policy then decides whether the platform is quiet, normal, viral, or too weak for expected breakouts. It returns 2 picks for quiet weeks, at most 4 for normal weeks, up to 10 for viral weeks, and none when the platform drift is below the no-breakout threshold. The normal-week cap reflects a small improvement on the labeled practice snapshots; hidden-week performance is unknown. Adaptive list length matters because the scorer penalizes unnecessary picks, especially on quiet and no-breakout weeks. The score sorts by forest value and uses the string ID only to make ties deterministic. Names, creators, dates, and IDs are not predictive inputs.

## Run and validate

The competition runtime is Node.js 22 and launches `main.ts` from the repository root. Set `MAKEFUN_INPUT_DIR` and `MAKEFUN_OUTPUT_DIR` to use different directories; `RADARX_ROOT` can point to the directory containing `model.json` when the working directory differs.

The kit's official public checker is `examples/reference/checker/pack/main.ts`; invoke it with an input, its matching reference output, and the produced answer. All 13 public cases passed in this workspace after the current changes. This environment's Node 22 binary does not include TypeScript support, so I validated the JS-compatible source through temporary `.mjs` copies outside the repository. That local workaround does not alter the submitted source or provide evidence about hidden-test performance.

`model.json` is runtime data, not generated code. It declares `feature_count: 31`, which matches the feature vector built in `main.ts`; no model format change was needed for this revision. The model was not refit in this session.

## Submission record

This source bundle does not contain Make.fun session transcripts. The competition requires authentic recordings created by the supported `makefun record` workflow; none are fabricated here.
