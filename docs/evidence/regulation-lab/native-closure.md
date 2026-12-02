# Native qualification closure — YOKE / FLUX / TELEKINESIS / SYMBIOSIS (evidence class: native-runtime)

Workflow `.github/workflows/regulation-lab.yml`, job `native-closure`, research lane only, tag `[closure native]`.
The CONVERGENCE controlled product gate was not modified.

- Run [46813397434](https://github.com/amydojo/anatomy-lab/actions/runs/46813397434), commit `272d640`
  (= CONVERGENCE `be726a8` + this workflow). Step 5 verified `git diff b4d0473..HEAD` is empty for
  `assets atlas play nexus experiments tests playwright.config.mjs package.json package-lock.json`.
- Container `mcr.microsoft.com/playwright:v1.56.0-noble`, project `chromium-mobile`, workers 1, retries 0.
- Attempt 1 job 143228959895; attempt 2 (re-run of the failed job, same commit) job 143240426104.
  Test results, screenshots, videos and traces uploaded as artifact `native-closure-<sha>` (90-day retention).

| Check | Attempt 1 | Attempt 2 |
|---|---|---|
| Unit: marrow-yoke, marrow-flux-plasma, marrow-flux-resonance, marrow-symbiosis-ii | 20/20 pass | 20/20 pass |
| yoke-physical-acceptance (restricted YOKE) | pass | pass |
| yoke-reintegration-native | pass | pass |
| yoke-vector-native (VECTOR II) | pass | pass |
| yoke-tether-native (TELEKINESIS, accepted route) | pass | pass |
| yoke-symbiosis-native (SYMBIOSIS) | **fail** | **fail** |
| yoke-symbiosis-ii-native (SYMBIOSIS II) | **fail** | **fail** |
| flux-force-native (FLUX 003) | pass | pass |
| flux-plasma-native (FLUX 002) | pass | pass |
| flux-resonance-native (FLUX 004) | pass | pass |
| flux-resonance-optical (FLUX 004 optical) | pass | pass |

Both SYMBIOSIS failures are the same assertion in both attempts: the rolling-launch precondition
`expect(authority(rolling).ready).toBe(true)` with the vehicle near rest
(`speed` 1.7e-9 and 5.7e-9 in attempt 1; 3.5e-4 and 1.4e-4 in attempt 2; the spec also requires speed > .006).
The failure is deterministic across attempts. It does not affect the accepted TELEKINESIS route or PR #68's preset,
neither of which enables SYMBIOSIS. Ledger status before this run: SYMBIOSIS physical rejected, CI none;
SYMBIOSIS II physical pending, CI none. Cause not investigated in this phase (no runtime changes authorized).
