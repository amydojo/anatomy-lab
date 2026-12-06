// CASTER / INTENT 001 — input-only shared articulation bias, no extra force.
export const GAIN = 0.25;
export const DEAD = 0.12;
export const ADDITIVE_GAIN = 0.45;
const clamp = x => Math.max(-1, Math.min(1, x));
export function mixBias(input, bias) {
  if (!input[0].engaged || !input[1].engaged || bias === 0) return input;
  const b = clamp(bias);
  return input.map(i => ({...i, u: clamp((1-Math.abs(b))*i.u+b)}));
}
export function directionalBias(x, gain = GAIN) {
  const a = Math.abs(clamp(x));
  return a <= DEAD ? 0 : -Math.sign(x)*gain*(a-DEAD)/(1-DEAD);
}
export function intentInput(input, x, enabled = true) {
  return enabled ? mixBias(input, directionalBias(x)) : input;
}

// C: preserve local stroke slope wherever no end stop is reached. No new forces.
export function mixAdditive(input, bias) {
  if (!input[0].engaged || !input[1].engaged || bias === 0) return input;
  const b = clamp(bias);
  return input.map(i => ({...i, u: clamp(i.u+b)}));
}
export function modeInput(input, x, mode = 'A') {
  if (mode === 'B') return intentInput(input,x);
  if (mode === 'C') return mixAdditive(input,directionalBias(x, ADDITIVE_GAIN));
  return input;
}
