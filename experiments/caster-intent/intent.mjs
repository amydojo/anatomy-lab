// CASTER / INTENT 001 — input-only shared articulation bias, no extra force.
export const GAIN = 0.25;
export const DEAD = 0.12;
const clamp = x => Math.max(-1, Math.min(1, x));
export function mixBias(input, bias) {
  if (!input[0].engaged || !input[1].engaged || bias === 0) return input;
  const b = clamp(bias);
  return input.map(i => ({...i, u: clamp((1-Math.abs(b))*i.u+b)}));
}
export function directionalBias(x) {
  const a = Math.abs(clamp(x));
  return a <= DEAD ? 0 : -Math.sign(x)*GAIN*(a-DEAD)/(1-DEAD);
}
export function intentInput(input, x, enabled = true) {
  return enabled ? mixBias(input, directionalBias(x)) : input;
}
