/* Asserts the BVH-culled containment parity equals the preserved brute-force parity, point by point. */
import fs from "node:fs";
import * as L from "./regulation_core.mjs";
const seeds = L.loadSeeds().seeds;
let s = 12345;
const r = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
const pts = [];
for (const seed of seeds) {
  const p = seed.seed.p, n = seed.seed.contactNormal;
  for (let j = 0; j < 10; j++) pts.push(p.map((x) => x + (r() - 0.5) * 0.1));
  const h = L.world.ray(p, L.mul(n, -1), 0.05);
  for (const depth of [0.001, 0.003, 0.008, 0.02]) pts.push(L.sub(h.point, L.mul(h.normal, depth)));
  for (const depth of [0.001, 0.004]) pts.push(L.add(h.point, L.mul(h.normal, depth)));
}
let tested = 0, agree = 0, inside = 0;
const t0 = performance.now();
for (const p of pts)
  for (const part of L.parts) {
    const lo = part.min, hi = part.max;
    if (p.some((x, k) => x < lo[k] - 1e-8 || x > hi[k] + 1e-8)) continue;
    const a = L._pointOutsideReference(part, p), b = L._pointOutsideFast(part, p);
    tested++;
    if (a === b) agree++;
    if (!a) inside++;
  }
const out = { points: pts.length, partTests: tested, agree, insideOrAmbiguous: inside, seconds: (performance.now() - t0) / 1000 };
console.log(JSON.stringify(out));
fs.writeFileSync(process.argv[2] || "containment-equivalence.json", JSON.stringify(out));
if (agree !== tested) process.exit(1);
