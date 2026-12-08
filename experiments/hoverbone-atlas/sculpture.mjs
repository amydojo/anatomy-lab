// HOVER BONE / ATLAS — SCULPTURE: the movement itself as a standalone 3D artwork.
// Geometry comes from the recorded contact paths, never from a re-simulation. Loops,
// reversals and small variations are kept: there is no smoothing at all, only the recorded
// distance sampling. Each contact keeps its identity, temporal order and segment boundaries
// (a new segment never bridges a discontinuity).
//   DUAL TRACE  two tubes, Ignition (nose) and Orchid (tail), rotation-minimizing frames
//   KINETIC     surface ribbons whose width follows recorded speed; colour varies, restrained,
//               with recorded link energy
//   OSTEOLOGY   the anatomy and the complete drawing as one composition (CC BY 4.0 sources)
// Output is a self-contained glTF 2.0 binary (.glb), Y-up, metres, PBR materials, with
// provenance and scale in asset.extras. 1 atlas unit = 0.2 m of source anatomy, so a
// sculpture at world scale s is s × life size.
import { MATERIALS } from '../caster/afterburn.mjs';

export const STYLES = ['DUAL TRACE', 'KINETIC', 'OSTEOLOGY', 'EDITION'];
export const AU_TO_METRES = 0.2;
const lin = (h) => [1, 3, 5].map((i) => { const x = parseInt(h.slice(i, i + 2), 16) / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
export const SCULPTURE_MATERIALS = {
  ignition: { name: 'Ignition', color: MATERIALS[3].color, metallic: MATERIALS[3].metallic, roughness: MATERIALS[3].roughness },
  orchid: { name: 'Orchid', color: MATERIALS[4].color, metallic: MATERIALS[4].metallic, roughness: MATERIALS[4].roughness },
  bone: { name: 'Bone', color: lin('#E6DAC3'), metallic: 0, roughness: 0.62 },
};

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a, f = [0, 1, 0]) => { const l = Math.hypot(a[0], a[1], a[2]); return l > 1e-14 ? mul(a, 1 / l) : f.slice(); };
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

// Recorded contact → strips: consecutive points with the same segment id inside [t0, t1].
export function strips(c, t0 = -Infinity, t1 = Infinity) {
  const out = []; let cur = null;
  for (let i = 0; i < c.t.length; i++) {
    if (c.t[i] < t0 || c.t[i] > t1) { cur = null; continue; }
    if (!cur || c.seg[i] !== cur.seg) { cur = { seg: c.seg[i], idx: [] }; out.push(cur); }
    const last = cur.idx[cur.idx.length - 1];
    if (last === undefined || Math.hypot(c.x[i] - c.x[last], c.y[i] - c.y[last], c.z[i] - c.z[last]) > 1e-9) cur.idx.push(i);
  }
  return out.filter((s) => s.idx.length >= 2);
}

const tangents = (P) => P.map((p, i) => unit(sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)])));

// Tube with rotation-minimizing frames (double reflection), seeded by the surface normal.
export function tube(P, Nrm, radius, sides = 8) {
  const T = tangents(P), R = [unit(sub(Nrm[0], mul(T[0], dot(Nrm[0], T[0]))), cross(T[0], [1, 0, 0]))];
  for (let i = 0; i < P.length - 1; i++) {
    const v1 = sub(P[i + 1], P[i]), c1 = dot(v1, v1);
    if (c1 < 1e-24) { R.push(R[i]); continue; }
    const rL = sub(R[i], mul(v1, (2 / c1) * dot(v1, R[i]))), tL = sub(T[i], mul(v1, (2 / c1) * dot(v1, T[i])));
    const v2 = sub(T[i + 1], tL), c2 = dot(v2, v2);
    R.push(unit(c2 < 1e-24 ? rL : sub(rL, mul(v2, (2 / c2) * dot(v2, rL)))));
  }
  const pos = [], nrm = [], idx = [];
  P.forEach((p, i) => {
    const r = R[i], s = cross(T[i], r);
    for (let k = 0; k < sides; k++) { const a = (k / sides) * Math.PI * 2, d = add(mul(r, Math.cos(a)), mul(s, Math.sin(a))); pos.push(...add(p, mul(d, radius))); nrm.push(...d); }
  });
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < sides; k++) {
    const a = i * sides + k, b = i * sides + ((k + 1) % sides), c = a + sides, d = b + sides;
    idx.push(a, c, b, b, c, d);
  }
  for (const [i, dir] of [[0, -1], [P.length - 1, 1]]) {     // flat caps
    const centre = pos.length / 3, n = mul(T[i], dir);
    pos.push(...P[i]); nrm.push(...n);
    const ring = pos.length / 3;
    for (let k = 0; k < sides; k++) { const j = (i * sides + k) * 3; pos.push(pos[j], pos[j + 1], pos[j + 2]); nrm.push(...n); }
    for (let k = 0; k < sides; k++) { const a = ring + k, b = ring + ((k + 1) % sides); if (dir < 0) idx.push(centre, b, a); else idx.push(centre, a, b); }
  }
  return { pos, nrm, idx, frames: R };
}

// Ribbon lying on the surface: width across the path in the tangent plane of the recorded
// surface normal (which fixes the roll, so the ribbon cannot twist), lifted off the bone.
export function ribbon(P, Nrm, widths, colors = null, lift = 0.0004) {
  const T = tangents(P), pos = [], nrm = [], col = colors ? [] : null, idx = [];
  P.forEach((p, i) => {
    const n = unit(Nrm[i]), b = unit(cross(n, T[i]), cross(T[i], [0, 1, 0])), q = add(p, mul(n, lift)), w = widths[i] / 2;
    pos.push(...add(q, mul(b, -w)), ...add(q, mul(b, w))); nrm.push(...n, ...n);
    if (col) col.push(...colors[i], ...colors[i]);
  });
  for (let i = 0; i < P.length - 1; i++) { const a = 2 * i; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  return { pos, nrm, col, idx };
}

// Concatenate pieces with plain loops: spreading a whole strip into push() passes every value as a
// function argument, which overflows the engine's argument limit on long rides (Safari ≈ 65k;
// a 600 m ride's nose tube is ≈ 200k values).
function merge(parts) {
  const pos = [], nrm = [], col = parts.some((p) => p.col) ? [] : null, idx = [];
  for (const p of parts) {
    const base = pos.length / 3;
    for (let i = 0; i < p.pos.length; i++) pos.push(p.pos[i]);
    for (let i = 0; i < p.nrm.length; i++) nrm.push(p.nrm[i]);
    if (col) { if (p.col) for (let i = 0; i < p.col.length; i++) col.push(p.col[i]); else for (let i = 0; i < p.pos.length; i++) col.push(1); }
    for (let i = 0; i < p.idx.length; i++) idx.push(p.idx[i] + base);
  }
  return { pos, nrm, col, idx };
}

// Build a sculpture from recorded contacts (world-space, the performed trajectory).
// contacts: [{t, seg, x, y, z, nx, ny, nz, speed, link}] × 2 (nose, tail)
// Portable edition: bake an interpretation of the live shader into ordinary glTF
// triangles and PBR/vertex-alpha materials. The recorded path is read-only.
const smooth=(a,b,x)=>{const q=clamp((x-a)/(b-a),0,1);return q*q*(3-2*q);};
const mix=(a,b,t)=>a+(b-a)*t;
function editionSpec(i,preset,pass,edge=false){
  const orig=SCULPTURE_MATERIALS[i?'orchid':'ignition'], kind=preset.id;
  const color=orig.color.map((v,k)=>kind==='ink'?v*.55:kind==='ghost'?mix(v,[.87,.83,1][k],.65):edge?mix(v,[1,.87,.73][k],.55):v);
  return {name:orig.name+' / '+kind.toUpperCase()+(edge?' / RIM':'')+(pass?' / ECHO '+pass:''),
    color,metallic:kind==='glass'?.08:kind==='ink'||kind==='ghost'?0:orig.metallic,
    roughness:kind==='glass'?.14:kind==='ink'||kind==='dither'?.85:kind==='ghost'?.65:orig.roughness,
    alpha:kind==='glass'?(edge?.78:.26):kind==='ghost'?.56:kind==='ink'?.95:kind==='dither'?.93:1,
    emissive:kind==='glass'&&edge?color.map(v=>v*.16):kind==='ghost'?color.map(v=>v*.12):null};
}
function editionMeshes(c,i,range,preset,expression,clock){
  const groups=new Map(), e=expression.id, kind=preset.id;
  const passes=e==='echo'?[[0,0,1],[.003,.55,.38],[.007,1.35,.19]]:[[0,0,1]];
  for(const strip of strips(c,range[0],range[1])){
    const ids=strip.idx,P=ids.map(j=>[c.x[j],c.y[j],c.z[j]]),N=ids.map(j=>unit([c.nx[j],c.ny[j],c.nz[j]]));
    const V=ids.map((j,k)=>k?Math.min(2,Math.hypot(...sub(P[k],P[k-1]))/Math.max(1e-6,c.t[j]-c.t[ids[k-1]])):0);
    for(let k=1;k<P.length;k++){
      const dir=sub(P[k],P[k-1]), sides=[unit(cross(N[k-1],dir)),unit(cross(N[k],dir))];
      for(let pass=0;pass<passes.length;pass++){
        const [lift,delay,opacity]=passes[pass], age=[clock-c.t[ids[k-1]],clock-c.t[ids[k]]];
        const fade=age.map(a=>opacity*(delay?smooth(delay,delay+.18,a):1)*(preset.life?1-smooth(preset.life*.15,preset.life,Math.max(0,a-delay)):1));
        if(Math.max(...fade)<=1e-5)continue;
        const W=age.map((a,j)=>.00075*preset.width*(preset.taper?mix(.18,1,smooth(0,preset.taper,Math.max(0,a))):1)*(e==='gesture'?mix(.42,2.65,smooth(.035,.45,V[k-1+j])):e==='filament'?3.2:1));
        // Cross-section strips: five visible strands, or the original full ribbon.
        const lanes=e==='filament'?Array.from({length:5},(_,j)=>[-.8+j*.4,.052]):[[0,1]];
        for(let l=0;l<lanes.length;l++){
          const [center,half]=lanes[l];
          const bands=kind==='glass'?[[center-half,center-half*.78,true],[center-half*.78,center+half*.78,false],[center+half*.78,center+half,true]]:
            kind==='dither'?Array.from({length:3},(_,j)=>[center-half+j*half*2/3,center-half+j*half*2/3+half*.38,false]):[[center-half,center+half,false]];
          for(let bi=0;bi<bands.length;bi++){
            const [lo,hi,edge]=bands[bi];
            // Geometric stipple (portable approximation of the world-space shader).
            if(kind==='dither'&&Math.sin((ids[k]*17.31+l*31.7+bi*53.9)*12.9898)*.5+.5>.62)continue;
            const key=(i?'orchid':'ignition')+'-'+kind+'-'+pass+'-'+(edge?'rim':'body');
            if(!groups.has(key))groups.set(key,{name:(i?'TAIL':'NOSE')+'_'+kind.toUpperCase()+'_'+e.toUpperCase()+'_'+pass+(edge?'_RIM':''),material:key,materialSpec:editionSpec(i,preset,pass,edge),pos:[],nrm:[],col:[],idx:[],segments:0});
            const m=groups.get(key),base=m.pos.length/3;
            for(let j=0;j<2;j++){
              const n=N[k-1+j],p=add(P[k-1+j],mul(n,.0007+lift)),wave=e==='filament'?.04*Math.sin(c.t[ids[k-1+j]]*6):0;
              for(const side of [lo,hi]){
                m.pos.push(...add(p,mul(sides[j],(side+wave)*W[j])));m.nrm.push(...n);
                m.col.push(1,1,1,clamp(fade[j],0,1));
              }
            }
            m.idx.push(base,base+1,base+2,base+1,base+3,base+2);m.segments++;
          }
        }
      }
    }
  }
  return [...groups.values()];
}
export function buildSculpture({ contacts, style = 'DUAL TRACE', range = [-Infinity, Infinity], show = [true, true], anatomy = null, material = null, expression = null, clock = null }) {
  const meshes = [];
  contacts.forEach((c, i) => {
    if (!c || !show[i]) return;
    if (material && expression && (style==='EDITION'||style==='OSTEOLOGY')) { meshes.push(...editionMeshes(c,i,range,material,expression,Number.isFinite(clock)?clock:Number.isFinite(range[1])?range[1]:Math.max(0,...contacts.map(x=>x?.t?.[x.t.length-1]??0)))); return; }
    const pieces = [];
    for (const s of strips(c, range[0], range[1])) {
      const P = s.idx.map((j) => [c.x[j], c.y[j], c.z[j]]), N = s.idx.map((j) => [c.nx[j], c.ny[j], c.nz[j]]);
      if (style === 'KINETIC') {
        const W = s.idx.map((j) => 0.0016 * (0.3 + 0.7 * clamp(c.speed[j] / 4.5, 0, 1)));
        // COLOR_0 multiplies the PBR base colour: a restrained 0.72–1.0 response to link energy
        const C = s.idx.map((j) => { const k = 0.72 + 0.28 * clamp(c.link[j] / 14, 0, 1); return [k, k, k]; });
        pieces.push(ribbon(P, N, W, C));
      } else pieces.push(tube(P, N, 0.0008, 8));
    }
    if (pieces.length) meshes.push({ name: i ? 'TAIL_CONTACT_ORCHID' : 'NOSE_CONTACT_IGNITION', material: i ? 'orchid' : 'ignition', ...merge(pieces), segments: pieces.length });
  });
  if (style === 'OSTEOLOGY' && anatomy) meshes.unshift({ name: 'ANATOMY', material: 'bone', pos: anatomy.pos, nrm: anatomy.nrm, col: null, idx: anatomy.idx });
  return meshes;
}

// ---------------------------------------------------------------- glTF 2.0 binary
export function writeGLB(meshes, { extras = {}, copyright = '', centre = null } = {}) {
  // Y-up metres, recentred on the composition (the offset is recorded in extras).
  let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const m of meshes) for (let i = 0; i < m.pos.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], m.pos[i + k]); hi[k] = Math.max(hi[k], m.pos[i + k]); }
  const c = centre || [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  const mats = [...new Set(meshes.map((m) => m.material))];
  const json = {
    asset: { version: '2.0', generator: 'MAPO DOFU / HOVER BONE ATLAS', copyright, extras: { ...extras, units: 'metres', atlasUnitsToMetres: AU_TO_METRES, recentredFromAtlasUnits: c, up: '+Y' } },
    scene: 0, scenes: [{ name: 'HOVER BONE SCULPTURE', nodes: [0] }],
    nodes: [{ name: 'HOVER BONE SCULPTURE', children: meshes.map((_, i) => i + 1) }, ...meshes.map((m, i) => ({ name: m.name, mesh: i }))],
    meshes: [], materials: mats.map((k) => { const m = SCULPTURE_MATERIALS[k] || meshes.find(x=>x.material===k).materialSpec; const alpha=m.alpha??1; return { name: m.name, pbrMetallicRoughness: { baseColorFactor: [...m.color, alpha], metallicFactor: m.metallic, roughnessFactor: m.roughness }, doubleSided: true, ...(m.alpha!==undefined?{alphaMode:'BLEND'}:{}), ...(m.emissive?{emissiveFactor:m.emissive}:{}) }; }),
    buffers: [{ byteLength: 0 }], bufferViews: [], accessors: [],
  };
  const chunks = []; let off = 0;
  const view = (arr, target) => { const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength); json.bufferViews.push({ buffer: 0, byteOffset: off, byteLength: bytes.length, target }); chunks.push(bytes); off += bytes.length; const pad = (4 - (off % 4)) % 4; if (pad) { chunks.push(new Uint8Array(pad)); off += pad; } return json.bufferViews.length - 1; };
  for (const m of meshes) {
    const n = m.pos.length / 3, P = new Float32Array(m.pos.length), lo2 = [Infinity, Infinity, Infinity], hi2 = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < m.pos.length; i++) { const k = i % 3, v = (m.pos[i] - c[k]) * AU_TO_METRES; P[i] = v; lo2[k] = Math.min(lo2[k], P[i]); hi2[k] = Math.max(hi2[k], P[i]); }
    const attrs = {};
    json.accessors.push({ bufferView: view(P, 34962), componentType: 5126, count: n, type: 'VEC3', min: lo2, max: hi2 }); attrs.POSITION = json.accessors.length - 1;
    json.accessors.push({ bufferView: view(Float32Array.from(m.nrm), 34962), componentType: 5126, count: n, type: 'VEC3' }); attrs.NORMAL = json.accessors.length - 1;
    if (m.col) { json.accessors.push({ bufferView: view(Float32Array.from(m.col), 34962), componentType: 5126, count: n, type: m.col.length===n*4?'VEC4':'VEC3' }); attrs.COLOR_0 = json.accessors.length - 1; }
    const I = m.idx instanceof Uint32Array ? m.idx : Uint32Array.from(m.idx);
    json.accessors.push({ bufferView: view(I, 34963), componentType: 5125, count: I.length, type: 'SCALAR' });
    json.meshes.push({ name: m.name, primitives: [{ attributes: attrs, indices: json.accessors.length - 1, material: mats.indexOf(m.material), mode: 4 }], extras: { segments: m.segments || 0 } });
  }
  json.buffers[0].byteLength = off;
  const enc = new TextEncoder().encode(JSON.stringify(json)), jlen = (enc.length + 3) & ~3, total = 12 + 8 + jlen + 8 + off;
  const buf = new Uint8Array(total), dv = new DataView(buf.buffer);
  dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true);
  dv.setUint32(12, jlen, true); dv.setUint32(16, 0x4e4f534a, true); buf.fill(32, 20, 20 + jlen); buf.set(enc, 20);
  dv.setUint32(20 + jlen, off, true); dv.setUint32(24 + jlen, 0x004e4942, true);
  let cursor = 28 + jlen; for (const ch of chunks) { buf.set(ch, cursor); cursor += ch.length; }
  return buf;
}

// Structural validation of a .glb (used by the tests and before every export is offered).
export function validateGLB(buf) {
  const fail = (m) => ({ ok: false, error: m });
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (dv.getUint32(0, true) !== 0x46546c67 || dv.getUint32(4, true) !== 2 || dv.getUint32(8, true) !== buf.byteLength) return fail('header');
  const jlen = dv.getUint32(12, true); if (dv.getUint32(16, true) !== 0x4e4f534a) return fail('json chunk');
  const json = JSON.parse(new TextDecoder().decode(buf.subarray(20, 20 + jlen)));
  const blen = dv.getUint32(20 + jlen, true); if (dv.getUint32(24 + jlen, true) !== 0x004e4942 || blen !== json.buffers[0].byteLength) return fail('bin chunk');
  const bin = buf.subarray(28 + jlen, 28 + jlen + blen);
  let triangles = 0;
  for (const m of json.meshes) for (const p of m.primitives) {
    const pa = json.accessors[p.attributes.POSITION], ia = json.accessors[p.indices];
    for (const a of [pa, json.accessors[p.attributes.NORMAL], ia, ...(p.attributes.COLOR_0 !== undefined ? [json.accessors[p.attributes.COLOR_0]] : [])]) {
      const v = json.bufferViews[a.bufferView], size = (a.type === 'VEC4' ? 16 : a.type === 'VEC3' ? 12 : 4) * a.count;
      if (v.byteOffset % 4 || v.byteOffset + v.byteLength > blen || size !== v.byteLength) return fail('accessor bounds');
    }
    const iv = json.bufferViews[ia.bufferView], I = new Uint32Array(bin.buffer.slice(bin.byteOffset + iv.byteOffset, bin.byteOffset + iv.byteOffset + iv.byteLength));
    for (const i of I) if (i >= pa.count) return fail('index range');
    if (p.material === undefined || !json.materials[p.material]?.pbrMetallicRoughness) return fail('material');
    triangles += ia.count / 3;
  }
  return { ok: true, json, triangles, bytes: buf.byteLength, materials: json.materials.map((m) => m.name), meshes: json.meshes.map((m) => m.name) };
}
