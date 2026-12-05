// ATLAS · perceptual anatomy — rendering derivatives of an authoritative anatomical part.
//
// Mechanical anatomy (the original mesh) stays the single authority for support, collision,
// contact identity, surface anchors, recorded movement, IMPRINT compositions and sculpture
// exports. A rendering derivative is only ever handed to the renderer. Every derivative vertex is
// an exact vertex of the authoritative mesh (edge-collapse simplification), and carries that
// vertex's full-resolution normal, so shading keeps the original surface's detail.
//
// File: 'ATLD' · u32 header bytes · header JSON (padded to 4) · positions f32×3 · normals i16×3
// (snorm, padded to 4) · indices u16 or u32. The header names the source part, its sha256 and
// digest, its vertex and triangle counts and the local frame; load refuses any mismatch.

export const QUALITIES = Object.freeze(['FULL', '200K', '100K', '40K']);
// Render-only lift (local au, multiplied by the ride scale) added to trail ribbons and contact rings
// over a derivative, sized at ~p99.9 of where each derivative sits above recorded contacts
// (evidence/anatomy-fidelity.json). FULL keeps the accepted lift exactly. Recordings never change.
export const RENDER_LIFT_LOCAL = Object.freeze({ FULL: 0, '200K': 3e-4, '100K': 4e-4, '40K': 8e-4 });
// Simplification method chosen per tier from the fidelity comparison: attribute-aware where it keeps
// shading better at equal geometry, position-only at 40K where geometry (and trail contact) dominates.
export const DERIVATIVE_METHOD = Object.freeze({ '200K': 'attr', '100K': 'attr', '40K': 'pos' });
export const DERIVATIVE_FILES = Object.freeze({ '200K': 'cranium-200k.atld', '100K': 'cranium-100k.atld', '40K': 'cranium-40k.atld' });

const MAGIC = 0x444c5441; // 'ATLD' little-endian

export function encodeDerivative(header, positions, normals, indices) {
  const json = new TextEncoder().encode(JSON.stringify(header));
  const hLen = (json.length + 3) & ~3, nBytes = (normals.length * 2 + 3) & ~3;
  const idx = indices instanceof Uint16Array || indices instanceof Uint32Array ? indices : new Uint32Array(indices);
  const out = new ArrayBuffer(8 + hLen + positions.length * 4 + nBytes + idx.byteLength);
  const dv = new DataView(out); dv.setUint32(0, MAGIC, true); dv.setUint32(4, hLen, true);
  new Uint8Array(out, 8, json.length).set(json);
  let o = 8 + hLen;
  new Float32Array(out, o, positions.length).set(positions); o += positions.length * 4;
  const n16 = new Int16Array(out, o, normals.length);
  for (let i = 0; i < normals.length; i++) n16[i] = Math.max(-32767, Math.min(32767, Math.round(normals[i] * 32767)));
  o += nBytes;
  new (idx.constructor)(out, o, idx.length).set(idx);
  return new Uint8Array(out);
}

export function decodeDerivative(bytes) {
  const buf = bytes instanceof ArrayBuffer ? bytes : bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== MAGIC) throw Error('Not an ATLAS rendering derivative');
  const hLen = dv.getUint32(4, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hLen)).replace(/\0+$/, '').trim());
  let o = 8 + hLen;
  const positions = new Float32Array(buf.slice(o, o + header.vertices * 12)); o += header.vertices * 12;
  const n16 = new Int16Array(buf.slice(o, o + header.vertices * 6)); o += (header.vertices * 6 + 3) & ~3;
  const normals = new Float32Array(n16.length);
  for (let i = 0; i < n16.length; i += 3) { const x = n16[i] / 32767, y = n16[i + 1] / 32767, z = n16[i + 2] / 32767, l = Math.hypot(x, y, z) || 1; normals[i] = x / l; normals[i + 1] = y / l; normals[i + 2] = z / l; }
  const I = header.indexType === 'u16' ? Uint16Array : Uint32Array;
  const indices = new I(buf.slice(o, o + header.triangles * 3 * I.BYTES_PER_ELEMENT));
  return { header, positions, normals, indices };
}

// Refuse a derivative that is not of this authoritative part, in this frame.
export function verifyDerivative(header, territory) {
  const part = territory.parts[0], src = header.source || {};
  const problems = [];
  if (src.part !== territory.def.part) problems.push(`part ${src.part} ≠ ${territory.def.part}`);
  if (src.digest !== territory.digests[territory.def.part]) problems.push('digest mismatch');
  if (src.sha256 !== territory.assets.sha256) problems.push('source sha256 mismatch');
  if (src.vertices !== part.positions.length / 3 || src.triangles !== part.indices.length / 3) problems.push('source size mismatch');
  const o = territory.transform.o || [0, 0, 0];
  if (!header.frame || header.frame.o.some((v, k) => Math.abs(v - o[k]) > 1e-9)) problems.push('frame mismatch');
  return { ok: problems.length === 0, problems };
}

// Load the rendering part for a quality: the authoritative part itself for FULL, else the verified
// derivative (falls back to FULL, with the reason, if it cannot be loaded or verified).
export async function renderingPart(territory, quality, fetchBytes, base = './anatomy/') {
  const part = territory.parts[0];
  if (quality === 'FULL' || !DERIVATIVE_FILES[quality] || territory.id !== 'cranium') return { part, normals: null, quality: 'FULL', reason: quality === 'FULL' ? null : 'no derivative for this territory' };
  try {
    const d = decodeDerivative(await fetchBytes(base + DERIVATIVE_FILES[quality]));
    const v = verifyDerivative(d.header, territory);
    if (!v.ok) return { part, normals: null, quality: 'FULL', reason: v.problems.join(', ') };
    return { part: { id: part.id, name: part.name, color: part.color, positions: d.positions, indices: d.indices, min: d.header.bbox.min, max: d.header.bbox.max }, normals: d.normals, quality, header: d.header, reason: null };
  } catch (e) { return { part, normals: null, quality: 'FULL', reason: e.message }; }
}
