// ATLAS · sustained-performance probes (read-only; presentation and diagnostics only).
//
// metronome(): a fixed, deterministic CPU workload (≈ 1 ms on a recent phone). Run every few seconds
// during a ride, its duration tracks the device's CPU speed independently of anything the app does:
// if the device throttles, the metronome slows with everything else; if the app's own work grows,
// the metronome stays flat while the app's timings climb. That is the test for the thermal
// hypothesis on the phone itself.

let sink = 0;
export function metronome() {
  const t0 = performance.now();
  let x = 0.5, y = 0.25;
  for (let i = 0; i < 120000; i++) { x = x * 1.0000001 + Math.sqrt(i + y) * 1e-9; y = (y + x) % 1; }
  sink = (sink + x + y) % 1;   // keep the loop observable
  return performance.now() - t0;
}

// JS heap in MB where the engine exposes it (Chromium); NaN elsewhere (Safari).
export function heapMB() {
  const m = typeof performance !== 'undefined' && performance.memory;
  return m && m.usedJSHeapSize ? m.usedJSHeapSize / 1048576 : NaN;
}

export const METRONOME_EVERY = 5;   // s
