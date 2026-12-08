// HOVER BONE / ATLAS — IMPRINT: revisit, replay and export movement.
// An artistic inspection space, not a dashboard: the complete dual-contact drawing wrapped
// around the anatomy, orbit and zoom, scrub its development, isolate a contact, show the
// anatomy visible, translucent or hidden, select a time range as a line, ghost it, sculpt it.
// Everything here reads recordings; nothing touches the rider's mechanics.
import { createTrailLayer, fillLayer, ghostPoseAt } from './drawing.mjs';
import { TRAIL_STYLES, TRAIL_EXPRESSIONS, getTrailStyle, getTrailExpression, setTrailStyle, setTrailExpression } from './renderer.mjs';
import { rideToJson, rideFromJson } from './spatial.mjs';
import { makeLine, lineToJson, lineFromJson, fidelity } from './lines.mjs';
import { buildSculpture, writeGLB, validateGLB, STYLES, AU_TO_METRES } from './sculpture.mjs';
import { vertexNormals } from './terrain-intel.mjs';
import { toCsv } from '../hoverbone-afterburn/ride-telemetry.mjs';
import { cameraCsv } from './diagnostics.mjs';
import { TERRITORIES } from './territory.mjs';
import { presetParams } from '../caster/plant.mjs';

const $ = (id) => document.getElementById(id);
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const fmtScale = (s) => `${s < 1 ? s.toFixed(2) : s.toFixed(s % 1 ? 2 : 1)}×`;
const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const stamp = (iso) => { const d = new Date(iso); return `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`; };
const fileStamp = (iso) => iso.replace(/[-:]/g, '').replace(/\..+/, '');
const ORANGE = [0.98, 0.45, 0.11], ORCHID = [0.95, 0.12, 0.54], IVORY = [0.94, 0.9, 0.84];
const PARAMS = presetParams('rider002');

function download(name, data, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type }));
  a.download = name; document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}

export function createImprint({ app, renderer, storeReady }) {
  let sel = null;            // { kind, rec|line, sp, title, legacy }
  let full = null, part = null, legacyLayer = null, t = 0, playing = false, tIn = 0, tOut = 0, duration = 0;
  let show = [true, true], anatomy = 'VISIBLE', vehicle = true, style = 'DUAL TRACE', rangeTimer = 0;
  let studio=false, pinned=[], includeActive=true, backdrop='world', busy=false;
  let page='library',syncWorkspace=()=>{};
  let focus=false,focusMix=0,restoring=false,saveTimer=0,projectLoaded=false,viewTransition=null;
  const projectKey='hoverbone.studio004';
  const view = { yaw: 0.7, pitch: 0.55, zoom: 1, target: [0, 0, 0], radius: 0.3 };
  const io = (text, bad = false) => { const el = $('ioStatus'); el.textContent = text; el.classList.toggle('bad', bad); clearTimeout(io.t); io.t = setTimeout(() => { el.textContent = ''; }, 4200); };

  // ---------- orbit (pointer drag, pinch, wheel) ----------
  const pointers = new Map(); let pinch = 0;
  const canvas = $('arena');
  canvas.addEventListener('pointerdown', (e) => { if (!document.body.classList.contains('imprint')) return; pointers.set(e.pointerId, [e.clientX, e.clientY]); try { canvas.setPointerCapture(e.pointerId); } catch {} });
  canvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId) || !document.body.classList.contains('imprint')) return;
    viewTransition=null;
    const [x, y] = pointers.get(e.pointerId); pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.size === 1) { view.yaw -= (e.clientX - x) * 0.008; view.pitch = clamp(view.pitch + (e.clientY - y) * 0.008, -1.45, 1.45); }
    else if (pointers.size === 2) { const [a, b] = [...pointers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) view.zoom = clamp(view.zoom * (d / pinch), 0.25, 12); pinch = d; }
  });
  const up = (e) => { pointers.delete(e.pointerId); if (pointers.size < 2) pinch = 0; };
  for (const ty of ['pointerup', 'pointercancel']) canvas.addEventListener(ty, up);
  canvas.addEventListener('wheel', (e) => { if (!document.body.classList.contains('imprint')) return; e.preventDefault(); viewTransition=null; view.zoom = clamp(view.zoom * Math.exp(-e.deltaY * 0.0015), 0.25, 12); }, { passive: false });
  canvas.addEventListener('dblclick', () => { if (document.body.classList.contains('imprint')) { viewTransition=null;view.zoom = 1; view.yaw = 0.7; view.pitch = 0.55; } });

  // Cache actual inspector dimensions outside the frame loop.
  let panelSize=null;
  if(typeof ResizeObserver==='function'){
    const panel=$('imprint'),nav=document.querySelector('.hud.nav');
    const observer=new ResizeObserver(()=>{if(panel.offsetWidth>0&&panel.offsetHeight>0)panelSize={w:panel.offsetWidth,h:panel.offsetHeight,navBottom:nav?nav.offsetTop+nav.offsetHeight:0};});
    observer.observe(panel);if(nav)observer.observe(nav);
  }
  function studioViewport(W,H,panel){
    const side=W>=760||(W>H&&W>=640);
    const valid=panel&&panel.w>0&&panel.h>0&&(side?panel.w<W*.75:panel.w>W*.8);
    const top=valid&&panel.navBottom?Math.min(H*.30,Math.max(40,panel.navBottom+8)):Math.min(56,H*.13), edge=12;
    const right=side?Math.max(W*.35,W-(valid?panel.w:Math.min(440,Math.max(320,W*.36)))-edge):W;
    const bottom=side?H:Math.max(H*.35,H-(valid?panel.h:H*.49));
    const w=Math.max(1,right-2*edge),h=Math.max(1,bottom-top-edge);
    return {w,h,x:edge+w/2,y:top+h/2};
  }
  function camera(W, H, artwork=false) {
    const blend=artwork||!viewTransition?1:Math.min(1,viewTransition.age/.34),q=blend*blend*(3-2*blend);
    const from=viewTransition?.from||view;
    const target=view.target.map((v,k)=>from.target[k]+(v-from.target[k])*q),radius=from.radius+(view.radius-from.radius)*q,visualZoom=from.zoom+(view.zoom-from.zoom)*q;
    const cp = Math.cos(view.pitch), back = [cp * Math.sin(view.yaw), Math.sin(view.pitch), cp * Math.cos(view.yaw)];
    const right = unit(cross([0, 1, 0], back)), vertical = cross(back, right);
    // Only the review/studio orbit camera is reframed. Exports retain their full canvas.
    const normal=studioViewport(W,H,panelSize),whole={w:W,h:H,x:W/2,y:H/2};
    const frame=artwork?whole:Object.fromEntries(Object.keys(whole).map(k=>[k,normal[k]+(whole[k]-normal[k])*focusMix]));
    const ext = Math.max(radius, 0.02);
    const zoom = (0.85 * Math.min(frame.w,frame.h) / 2) / (ext * Math.min(W / 3.25, H / 3.25)) * visualZoom;
    return {
      marrowBasis: [...right, ...vertical, ...back], target: { x: target[0], y: target[1], z: target[2] },
      marrowDistance: clamp(ext * 4, 0.25, 14), zoom, frameSpan: 3.25,
      anchorX: frame.x/W, anchorY: frame.y/H,
    };
  }

  // ---------- drawing layers ----------
  function clearLayers() { for (const l of [...(full || []), ...(part || []), ...(legacyLayer ? [legacyLayer] : [])]) l.clear(); full = part = legacyLayer = null; }
  function buildLayers() {
    clearLayers();
    if (sel.sp) {
      full = sel.sp.contacts.map((c, i) => { const l = createTrailLayer(renderer, { color: i ? ORCHID : ORANGE, alpha: 0.16, width: 0.0006, budget: 1e9 }); fillLayer(l, c); return l; });
      buildRange();
    } else {
      const c = sel.rec.columns; legacyLayer = createTrailLayer(renderer, { color: IVORY, alpha: 0.9, width: 0.0006, budget: 1e9 });
      for (let i = 0; i < c.t.length; i++) legacyLayer.add([c.wx[i], c.wy[i], c.wz[i]], unit([c.nx[i], c.ny[i], c.nz[i]]), c.t[i], 0);
    }
  }
  function buildRange() {
    if (!sel || !sel.sp) return;
    if (part) part.forEach((l) => l.clear());
    part = sel.sp.contacts.map((c, i) => {
      const l = createTrailLayer(renderer, { color: i ? ORCHID : ORANGE, alpha: 0.95, width: 0.00075, budget: 1e9 });
      const idx = []; for (let k = 0; k < c.t.length; k++) if (c.t[k] >= tIn && c.t[k] <= tOut) idx.push(k);
      const sub = Object.fromEntries(Object.entries(c).map(([k, v]) => [k, idx.map((j) => v[j])]));
      fillLayer(l, sub); return l;
    });
  }
  function frameView(animate=false) {
    const from={target:[...view.target],radius:view.radius,zoom:view.zoom};
    let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    const grow = (x, y, z) => { if (!Number.isFinite(x)) return; lo = [Math.min(lo[0], x), Math.min(lo[1], y), Math.min(lo[2], z)]; hi = [Math.max(hi[0], x), Math.max(hi[1], y), Math.max(hi[2], z)]; };
    if (sel.sp) for (const sp of [sel.sp,...(studio?pinned.map(l=>l.sp):[])]) for (const c of sp.contacts) for (let i = 0; i < c.t.length; i += 4) grow(c.x[i], c.y[i], c.z[i]);
    else { const c = sel.rec.columns; for (let i = 0; i < c.t.length; i++) grow(c.wx[i], c.wy[i], c.wz[i]); }
    if (!Number.isFinite(lo[0])) { const T = app.T; lo = T.parts[0].min.map((v) => v * T.scale); hi = T.parts[0].max.map((v) => v * T.scale); }
    view.target = lo.map((v, k) => (v + hi[k]) / 2); view.radius = Math.max(0.05, Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2);
    view.zoom = 1;
    viewTransition=animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches?{from,age:0}:null;
  }

  // ---------- selection ----------
  async function select(kind, obj, legacy = false) {
    const sp = obj.spatial;
    const sameScene=!!(sel?.sp&&sp&&compatible(sel.sp.identity,sp.identity));
    if(pinned.length&&(!sp||!compatible(pinned[0].sp.identity,sp.identity)))return io('Layers must share the same anatomy and scale. Clear layers to switch.',true);
    includeActive=true;
    const id = sp ? sp.identity.territory : 'femur', scale = sp ? sp.identity.scale : 1;
    if (!TERRITORIES[id]) { io('Unknown territory in this recording', true); return; }
    if (app.T.id !== id || app.T.scale !== scale) { io(`Opening ${TERRITORIES[id].name} at ${fmtScale(scale)}`); await app.enterTerritory(id, scale); }
    sel = { kind, obj, rec: kind === 'ride' ? obj : null, line: kind === 'line' ? obj : null, sp, legacy };
    const fid = sp ? fidelity(sp.identity, app.T) : null;
    duration = sp ? sp.pose.t[sp.pose.t.length - 1] : obj.columns.t[obj.columns.t.length - 1];
    t = duration; tIn = 0; tOut = duration; playing = false;
    $('tScrub').value = '1000'; $('tIn').value = '0'; $('tOut').value = '1000';
    buildLayers(); frameView(sameScene&&!restoring); syncInfo(fid);
    for (const b of ['iGhost', 'iSaveLine', 'iGlb']) $(b).disabled = !sp || (b === 'iSaveLine' && kind === 'line');
    renderLists();syncStudio();queueSave();
  }
  function syncInfo(fid) {
    const s = sel.line || sel.rec.summary, sp = sel.sp, name = TERRITORIES[sp ? sp.identity.territory : 'femur'];
    $('imprintBadge').textContent = !sp ? 'LEGACY' : fid?.exact ? '' : fid?.mode?.toUpperCase();
    $('imprintBadge').hidden = !!sp && !!fid?.exact;
    $('imprintBadge').className = 'badge ' + (!sp ? '' : fid?.exact ? 'exact' : 'remap');
    const dist = sel.line ? sel.line.distance : s.distance;
    $('iInfo').textContent = `${sel.line ? `“${sel.line.title}” · ` : ''}${name.name} · ${fmtScale(sp ? sp.identity.scale : 1)} · ${clock(duration)} · ${dist.toFixed(1)} m${sp ? '' : ' · Path only'}`;
  }

  // ---------- lists ----------
  // A thumbnail is a bounded projection of the real dual-contact paths, not a generated image.
  const thumbCache=new Map();let thumbObserver=null,listRevision=0;
  function traceThumbnail(sp){
    if(!sp?.contacts?.length)return null;
    const traces=sp.contacts.map(c=>{
      const n=c.t.length,step=Math.max(1,Math.ceil(n/2400)),points=[];
      const co=Math.cos(.7),si=Math.sin(.7),cp=Math.cos(.45),st=Math.sin(.45);
      for(let i=0;i<n;i+=step){const x=c.x[i],y=c.y[i],z=c.z[i],u=co*x-si*z,v=cp*y-st*(si*x+co*z);
        if(Number.isFinite(u)&&Number.isFinite(v))points.push({u,v,seg:c.seg[i]});
      }return points;
    });
    const pts=traces.flat();if(pts.length<2)return null;
    let loX=Infinity,loY=Infinity,hiX=-Infinity,hiY=-Infinity;for(const p of pts){loX=Math.min(loX,p.u);hiX=Math.max(hiX,p.u);loY=Math.min(loY,p.v);hiY=Math.max(hiY,p.v);}
    const c=document.createElement('canvas');c.width=240;c.height=144;const ctx=c.getContext('2d');if(!ctx)return null;
    ctx.fillStyle='#24211D';ctx.fillRect(0,0,c.width,c.height);
    const k=Math.min(210/Math.max(hiX-loX,1e-7),114/Math.max(hiY-loY,1e-7));
    traces.forEach((points,i)=>{ctx.strokeStyle=i?'#F11F89':'#F9731C';ctx.globalAlpha=.8;ctx.lineWidth=1;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();let prev=null;for(const p of points){const x=120+(p.u-(loX+hiX)/2)*k,y=72-(p.v-(loY+hiY)/2)*k;if(!prev||prev.seg!==p.seg)ctx.moveTo(x,y);else ctx.lineTo(x,y);prev=p;}ctx.stroke();});
    return c.toDataURL('image/png');
  }
  function queueThumbnails(store,revision){
    thumbObserver?.disconnect();const nodes=Array.from($('rides').querySelectorAll('img[data-trace]'));
    const pending=[];let running=false;
    async function drain(){if(running)return;running=true;try{while(pending.length&&revision===listRevision){const img=pending.shift(),id=img.dataset.trace;if(!img.isConnected)continue;const key=id+'|'+img.dataset.revision;let src=thumbCache.get(key);if(src===undefined){try{src=traceThumbnail((await store.loadRide(id))?.spatial)||null;if(src)thumbCache.set(key,src);if(thumbCache.size>60)thumbCache.delete(thumbCache.keys().next().value);}catch{src=null;}}
      if(revision===listRevision&&img.isConnected){if(src){img.src=src;img.hidden=false;}else{img.hidden=true;}}await new Promise(r=>setTimeout(r,20));
    }}finally{running=false;}}
    if(typeof IntersectionObserver==='function'){thumbObserver=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){thumbObserver.unobserve(e.target);pending.push(e.target);}drain();},{root:$('imprint'),rootMargin:'100px'});for(const img of nodes)thumbObserver.observe(img);}
    else{pending.push(...nodes.slice(0,8));drain();}
  }
  async function renderLists() {
    const revision=++listRevision;
    const st = await storeReady.catch(() => null); if (!st) return;
    let rides;try{rides=await st.listRides();}catch(e){io('Archive read failed: '+(e.message||'device storage unavailable'),true);return;}const [lines,legacy]=await Promise.all([st.listLines().catch(()=>[]),st.listLegacy().catch(()=>[])]);
    if(revision!==listRevision)return;
    const health=$('archiveHealth'),pending=app.archiveStatus?.pending||0,unsaved=rides.filter(r=>r.sessionOnly).length;
    if(health){health.textContent=pending?'Saving ride…':unsaved?unsaved+' ride(s) in session memory — export or retry before closing.':!st.persistent?'Device storage unavailable — rides are not durable.':rides.length+' saved ride'+(rides.length===1?'':'s');health.classList.toggle('bad',!!unsaved||!st.persistent);}
    const cur = sel ? (sel.line ? sel.line.id : sel.rec.summary.id) : null;
    $('lines').innerHTML = lines.length ? lines.map((l) => `<div class="item${l.id === cur ? ' on' : ''}" data-line="${l.id}"><span>${l.preview ? `<img src="${l.preview}" alt="" style="width:72px;height:44px;object-fit:cover;border-radius:6px;float:left;margin-right:8px">` : ''}<b>${escapeHtml(l.title)}</b><br>${TERRITORIES[l.territory]?.name || l.territory} · ${fmtScale(l.scale)} · ${l.duration.toFixed(1)} s · ${l.distance.toFixed(1)} m</span><span class="acts"><button data-act="view">OPEN</button><button data-act="ghost">GHOST</button><button data-act="start" title="Ride from this line’s starting point">RIDE</button><button data-act="export" aria-label="Export line JSON">JSON</button><button data-act="del" aria-label="Delete">✕</button></span></div>`).join('') : '<p class="note" style="margin:0">No saved lines yet.</p>';
    const row = (r, legacyRow) => `<div class="item${r.id === cur ? ' on' : ''}" data-ride="${r.id}" data-legacy="${legacyRow ? 1 : 0}"><span>${legacyRow?'':`<img class="trace-thumb" data-trace="${escapeHtml(r.id)}" data-revision="${escapeHtml(String(r.endedAt||'')+'|'+r.duration+'|'+(r.drawingPoints||[]).join(','))}" alt="Recorded contact paths" width="120" height="72">`}<b>${TERRITORIES[r.territory]?.name || 'FEMUR'} · ${fmtScale(r.scale || 1)}${legacyRow ? ' · LEGACY' : r.sessionOnly ? ' · NOT SAVED' : r.endReason==='interrupted' ? ' · CHECKPOINT' : r.imported ? ' · IMPORTED' : ''}</b><br>${stamp(r.startedAt)} · ${clock(r.duration)} · ${r.distance.toFixed(1)} m${legacyRow ? ' · Path only' : ''}</span><span class="acts"><button data-act="view">OPEN</button>${legacyRow ? '' : '<button data-act="ghost">GHOST</button><button data-act="del" aria-label="Delete">✕</button>'}</span></div>`;
    $('rides').innerHTML = (rides.length || legacy.length) ? rides.map((r) => row(r, false)).join('') + legacy.map((r) => row(r, true)).join('') : '<p class="note" style="margin:0">Rides are saved automatically.</p>';
    queueThumbnails(st,revision);
  }
  const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  $('lines').onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const id = b.closest('.item').dataset.line, st = await storeReady, line = await st.loadLine(id); if (!line) return io('Line not found', true);
    if (b.dataset.act === 'view') {await select('line', line);if(sel?.line===line){page=studio?'layers':'review';syncWorkspace();$('imprint').scrollTop=0;}}
    else if (b.dataset.act === 'ghost') { await select('line', line); app.setGhost(line, `“${line.title}”`); app.go('ride'); }
    else if (b.dataset.act === 'start') { await app.rideFromLine(line); app.setGhost(line, `“${line.title}”`); app.go('ride'); }
    else if (b.dataset.act === 'export') download(`${slug(line.title)}.hoverbone-line.json`, lineToJson(line), 'application/json');
    else if (b.dataset.act === 'del' && confirm(`Delete the line “${line.title}”?`)) { await st.removeLine(id); if (sel?.line?.id === id) sel = null; renderLists(); }
  };
  $('rides').onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const item = b.closest('.item'), id = item.dataset.ride, legacy = item.dataset.legacy === '1', st = await storeReady;
    const rec = legacy ? await st.loadLegacy(id) : await st.loadRide(id); if (!rec) return io('Ride not found', true);
    if (b.dataset.act === 'view') {await select('ride', rec, legacy);if(sel?.rec===rec){page=studio?'layers':'review';syncWorkspace();$('imprint').scrollTop=0;}}
    else if (b.dataset.act === 'ghost') { await select('ride', rec); app.setGhost(rec, `RIDE ${clock(rec.summary.duration)}`); app.go('ride'); }
    else if (b.dataset.act === 'del' && confirm('Delete this ride?')) { await st.removeRide(id); if (sel?.rec?.summary?.id === id) sel = null; renderLists(); }
  };
  const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'line';

  // ---------- controls ----------
  const toT = (v) => (v / 1000) * duration;
  $('tScrub').oninput = (e) => { t = toT(+e.target.value); playing = false; $('iPlay').textContent = 'PLAY'; };
  const rangeChanged = () => { tIn = Math.min(toT(+$('tIn').value), toT(+$('tOut').value)); tOut = Math.max(toT(+$('tIn').value), toT(+$('tOut').value)); clearTimeout(rangeTimer); rangeTimer = setTimeout(buildRange, 120); };
  $('tIn').oninput = rangeChanged; $('tOut').oninput = rangeChanged;
  $('iPlay').onclick = () => { if (!sel) return; if (t >= Math.min(duration, tOut) - 1e-6) t = tIn; playing = !playing; $('iPlay').textContent = playing ? 'PAUSE' : 'PLAY'; };
  $('iNose').onclick = () => { show[0] = !show[0]; $('iNose').classList.toggle('on', show[0]); };
  $('iTail').onclick = () => { show[1] = !show[1]; $('iTail').classList.toggle('on', show[1]); };
  $('iAnatomy').onclick = () => { anatomy = { VISIBLE: 'TRANSLUCENT', TRANSLUCENT: 'HIDDEN', HIDDEN: 'VISIBLE' }[anatomy]; $('iAnatomy').textContent = `ANATOMY: ${anatomy}`; };
  $('iVehicle').onclick = () => { vehicle = !vehicle; $('iVehicle').classList.toggle('on', vehicle); };
  const editionButton=document.createElement('button');editionButton.id='sEdition';editionButton.type='button';editionButton.textContent='EDITION';$('sOsteo').after(editionButton);
  const controls=document.createElement('div');controls.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin:8px 0;align-items:center';
  const createPicker=(label,options,change)=>{const wrapper=document.createElement('label');wrapper.style.cssText='display:flex;flex:1 1 120px;flex-direction:column;gap:4px;font-size:11px';wrapper.textContent=label;const select=document.createElement('select');select.style.cssText='min-height:36px;max-width:100%;color:inherit;background:#292622;border:1px solid #ffffff30;border-radius:6px;padding:6px';for(const p of options){const o=document.createElement('option');o.value=p.id;o.textContent=p.name;select.append(o);}select.onchange=()=>{change(select.value);chooseStyle('EDITION');};wrapper.append(select);controls.append(wrapper);return select;};
  const materialPicker=createPicker('MATERIAL',TRAIL_STYLES,setTrailStyle),expressionPicker=createPicker('EXPRESSION',TRAIL_EXPRESSIONS,setTrailExpression);
  const hint=document.createElement('p');hint.className='note';hint.textContent='Editions capture the selected moment.';controls.append(hint);
  $('sOsteo').parentElement.after(controls);
  const styles = { sDual: 'DUAL TRACE', sKinetic: 'KINETIC', sOsteo: 'OSTEOLOGY', sEdition:'EDITION' };
  // STUDIO 001 — non-destructive composition, in the recorded coordinate system.
  function compatible(a,b){return a.territory===b.territory&&a.scale===b.scale&&a.digest===b.digest&&a.part===b.part&&JSON.stringify(a.R)===JSON.stringify(b.R)&&JSON.stringify(a.o)===JSON.stringify(b.o);}
  const studioPanel=document.createElement('section');studioPanel.id='studioPanel';
  studioPanel.innerHTML='<div class="studio-actions"><button id="stPin">ADD LAYER</button><button id="stActive">CURRENT RIDE: ON</button><button id="stClear">CLEAR LAYERS</button></div><div id="stLayers"></div><h3>STUDIO / ART DIRECTION</h3><div class="studio-grid"><label>BACKGROUND<select id="stBg"><option value="world">WORLD</option><option value="ink">INK</option><option value="paper">PAPER</option><option value="stone">STONE</option></select></label><label>FORMAT<select id="stAspect"><option value="square">SQUARE 1:1</option><option value="portrait">PORTRAIT 4:5</option><option value="landscape">LANDSCAPE 16:9</option></select></label><label>RESOLUTION<select id="stRes"><option value="2048">2048 PX</option><option value="3072">3072 PX</option></select></label></div><div class="studio-actions"><button id="stFrame">FIT VIEW</button><button id="stPng">EXPORT PNG</button><button id="stGlb">EXPORT GLB</button></div><p class="note" id="stInfo">No layers</p>';
  const header=$('imprint').querySelector('header'),studioToggle=document.createElement('button');studioToggle.textContent='STUDIO';studioToggle.type='button';header.append(studioToggle);header.after(studioPanel);studioPanel.hidden=true;
  const studioCss=document.createElement('style');studioCss.textContent='#studioPanel{border:1px solid var(--line);border-radius:12px;padding:12px;margin:4px 0 16px;background:#211f1c}#studioPanel[hidden]{display:none}#studioPanel h3{margin:10px 0 8px}.studio-actions{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.studio-actions button{min-height:38px;flex:1 1 auto}.studio-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.studio-grid label,#stLayers label{font:10px var(--mono);color:var(--dim);display:flex;flex-direction:column;gap:5px}.studio-grid select,#stLayers select{width:100%;min-height:36px;background:#292622;color:var(--ink);border:1px solid var(--line);border-radius:6px;padding:5px}.studio-layer{border-top:1px solid var(--line);padding:8px 0;display:grid;gap:6px}.studio-layer-head{display:flex;align-items:center;justify-content:space-between;gap:6px;font:11px var(--mono)}body.imprint{touch-action:auto}';
  document.head.append(studioCss);
  function activeLayer(){if(!sel?.sp||!includeActive)return null;return {sp:sel.sp,source:sel.line?.id||sel.rec?.summary?.id,sourceKind:sel.kind,title:sel.line?.title||TERRITORIES[sel.sp.identity.territory].name+' / '+clock(duration),range:[tIn,clamp(t,tIn,tOut)],show:[...show],material:getTrailStyle(),expression:getTrailExpression()};}
  function makePinned(l){const layers=l.sp.contacts.map((c,i)=>{const layer=createTrailLayer(renderer,{color:i?ORCHID:ORANGE,alpha:.95,width:.00075,budget:1e9});const ids=[];for(let j=0;j<c.t.length;j++)if(c.t[j]>=l.range[0]&&c.t[j]<=l.range[1])ids.push(j);fillLayer(layer,Object.fromEntries(Object.entries(c).map(([k,v])=>[k,ids.map(j=>v[j])])));return layer;});return {...l,layers};}
  function releaseLayers(){for(const l of pinned)l.layers.forEach(x=>x.clear());pinned=[];}
  function syncStudio(){studioPanel.hidden=!studio;studioToggle.classList.toggle('on',studio);header.querySelector('h2').textContent=studio?'Studio':'Archive';$('stActive').textContent='CURRENT RIDE: '+(includeActive?'ON':'OFF');$('stPin').disabled=!sel?.sp||!includeActive||pinned.length>=4;$('stInfo').textContent=pinned.length+' / 4 layers'+(includeActive&&sel?.sp?' + current ride':'');const target=$('stLayers');target.replaceChildren();for(const [i,l] of pinned.entries()){const row=document.createElement('div');row.className='studio-layer';const head=document.createElement('div');head.className='studio-layer-head';const name=document.createElement('span');name.textContent=String(i+1).padStart(2,'0')+' / '+l.title;const remove=document.createElement('button');remove.textContent='REMOVE';remove.onclick=()=>{l.layers.forEach(x=>x.clear());pinned.splice(i,1);syncStudio();};head.append(name,remove);row.append(head);const grid=document.createElement('div');grid.className='studio-grid';for(const [key,opts] of [['material',TRAIL_STYLES],['expression',TRAIL_EXPRESSIONS]]){const label=document.createElement('label');label.textContent=key.toUpperCase();const picker=document.createElement('select');for(const p of opts){const option=document.createElement('option');option.value=p.id;option.textContent=p.name;picker.append(option);}picker.value=l[key];picker.onchange=()=>{l[key]=picker.value;};label.append(picker);grid.append(label);}row.append(grid);target.append(row);}syncWorkspace();}
  function readProject(){try{const x=JSON.parse(localStorage.getItem(projectKey)||'null');return x?.version===1&&x.selected&&Array.isArray(x.layers)?x:null;}catch{return null;}}
  function saveProject(){
    clearTimeout(saveTimer);
    if(!studio||restoring||!projectLoaded||!sel?.sp)return;
    const state={version:1,selected:{kind:sel.kind,id:sel.line?.id||sel.rec?.summary?.id},layers:pinned.map(l=>({kind:l.sourceKind,id:l.source,title:l.title,range:l.range,show:l.show,material:l.material,expression:l.expression,identity:l.sp.identity})),time:t,range:[tIn,tOut],show,anatomy,vehicle,style,includeActive,backdrop,material:getTrailStyle(),expression:getTrailExpression(),page,view:{yaw:view.yaw,pitch:view.pitch,zoom:view.zoom,target:[...view.target],radius:view.radius},aspect:$('stAspect').value,res:$('stRes').value};
    try{localStorage.setItem(projectKey,JSON.stringify(state));}catch{io('Studio could not save on this device.',true);}
  }
  function queueSave(){if(studio&&!restoring&&projectLoaded){clearTimeout(saveTimer);saveTimer=setTimeout(saveProject,400);}}
  function setFocus(on){focus=!!on;document.body.classList.toggle('imprint-focus',focus);$('stFocus').setAttribute('aria-pressed',String(focus));$('stReturn').hidden=!focus;if(matchMedia('(prefers-reduced-motion: reduce)').matches)focusMix=focus?1:0;}
  async function resumeProject(saved){
    if(restoring)return false;
    restoring=true;document.body.classList.add('studio-restoring');
    try{
      const store=await storeReady;
      const load=ref=>ref.kind==='line'?store.loadLine(ref.id):ref.kind==='ride'?store.loadRide(ref.id):null;
      const [record,...records]=await Promise.all([load(saved.selected),...saved.layers.map(load)]);
      if(!record?.spatial||records.some(r=>!r?.spatial))throw Error('A project source is missing. Import its original JSON to resume.');
      if(saved.layers.length>4||records.some((r,i)=>!compatible(record.spatial.identity,r.spatial.identity)||!compatible(saved.layers[i].identity,r.spatial.identity)))throw Error('Project anatomy does not match its recordings.');
      if(!document.body.classList.contains('imprint'))return false;
      releaseLayers();await select(saved.selected.kind,record);
      if(!sel?.sp||!fidelity(record.spatial.identity,app.T).exact)throw Error('Original anatomy is unavailable.');
      const materialOk=id=>TRAIL_STYLES.some(p=>p.id===id),expressionOk=id=>TRAIL_EXPRESSIONS.some(p=>p.id===id);
      for(const [i,l] of saved.layers.entries()){
        const sp=records[i].spatial,end=sp.pose.t.at(-1),r=l.range.map(v=>clamp(Number(v)||0,0,end));
        if(r[1]<=r[0])continue;
        pinned.push(makePinned({sp,source:l.id,sourceKind:l.kind,title:l.title,range:r,show:l.show,material:materialOk(l.material)?l.material:'classic',expression:expressionOk(l.expression)?l.expression:'original'}));
      }
      tIn=clamp(saved.range[0],0,duration);tOut=clamp(saved.range[1],tIn,duration);t=clamp(saved.time,0,duration);show=saved.show;includeActive=!!saved.includeActive;
      anatomy=['VISIBLE','TRANSLUCENT','HIDDEN'].includes(saved.anatomy)?saved.anatomy:'VISIBLE';vehicle=!!saved.vehicle;backdrop=['world','ink','paper','stone'].includes(saved.backdrop)?saved.backdrop:'world';
      setTrailStyle(materialOk(saved.material)?saved.material:'classic');setTrailExpression(expressionOk(saved.expression)?saved.expression:'original');materialPicker.value=getTrailStyle();expressionPicker.value=getTrailExpression();
      chooseStyle(Object.values(styles).includes(saved.style)?saved.style:'EDITION');
      if(saved.view&&[saved.view.yaw,saved.view.pitch,saved.view.zoom,saved.view.radius,...(saved.view.target||[])].every(Number.isFinite)&&saved.view.target?.length===3)Object.assign(view,saved.view);
      $('tIn').value=String(Math.round(tIn/Math.max(duration,1e-9)*1000));$('tOut').value=String(Math.round(tOut/Math.max(duration,1e-9)*1000));$('iNose').classList.toggle('on',show[0]);$('iTail').classList.toggle('on',show[1]);$('iVehicle').classList.toggle('on',vehicle);$('iAnatomy').textContent='ANATOMY: '+anatomy;$('stBg').value=backdrop;$('stAspect').value=saved.aspect||'square';$('stRes').value=saved.res||'2048';
      viewTransition=null;buildRange();page=saved.page||'layers';projectLoaded=true;syncStudio();io('Studio restored');return true;
    }catch(e){projectLoaded=false;io(e.message,true);return false;}
    finally{restoring=false;document.body.classList.remove('studio-restoring');}
  }
  function setWorkspace(mode,fromSelection=false){
    if(restoring)return;
    if(studio&&mode==='archive'){saveProject();releaseLayers();setFocus(false);projectLoaded=false;}
    if(mode==='studio'&&studio){syncStudio();return;}
    studio=mode==='studio';page=studio?'layers':'library';
    if(studio){
      chooseStyle('EDITION');vehicle=false;$('iVehicle').classList.remove('on');
      const saved=readProject();
      if(saved&&!fromSelection){projectLoaded=false;syncStudio();resumeProject(saved);return;}
      if(saved&&fromSelection&&!confirm('Start a new Studio composition from this ride? The original recordings stay.')){studio=false;page='review';syncStudio();return;}
      releaseLayers();projectLoaded=true;queueSave();
    }
    syncStudio();
  }
  studioToggle.onclick=()=>setWorkspace(studio?'archive':'studio');
  $('stPin').onclick=()=>{const l=activeLayer();if(!l||l.range[1]<=l.range[0]||pinned.length>=4)return io('Select a time range first.',true);if(pinned.length&&!compatible(pinned[0].sp.identity,l.sp.identity))return io('Choose a ride on the same anatomy and scale.',true);pinned.push(makePinned(l));includeActive=false;syncStudio();io('Layer added');};
  $('stActive').onclick=()=>{includeActive=!includeActive;syncStudio();};
  $('stClear').onclick=()=>{releaseLayers();includeActive=true;syncStudio();};
  $('stBg').onchange=e=>{backdrop=e.target.value;};
  $('stFrame').onclick=()=>{if(sel)frameView(true);};
  $('stPng').onclick=async()=>{if(busy||(!sel?.sp&&!pinned.length))return;busy=true;try{const size=+$('stRes').value,aspect=$('stAspect').value,W=aspect==='portrait'?Math.round(size*.8):size,H=aspect==='landscape'?Math.round(size*9/16):size;const blob=await artworkPng(W,H);download('hoverbone-studio-'+fileStamp(new Date().toISOString())+'.png',blob,'image/png');io(W+' × '+H+' PNG');}catch(e){io(e.message,true);}finally{busy=false;}};
  $('stGlb').onclick=()=>{if(busy)return;busy=true;try{exportComposition();}catch(e){io(e.message,true);}finally{busy=false;}};
  function exportComposition(){const active=activeLayer(),layers=[...pinned,...(active?[active]:[])];if(!layers.length)return io('Add a ride first.',true);const T=app.T;if(layers.some(l=>!compatible(layers[0].sp.identity,l.sp.identity)||!fidelity(l.sp.identity,T).exact))return io('Layers must share the original anatomy.',true);
    const meshes=[];for(const [i,l] of layers.entries()){const material=TRAIL_STYLES.find(p=>p.id===l.material),expression=TRAIL_EXPRESSIONS.find(p=>p.id===l.expression);const m=buildSculpture({contacts:l.sp.contacts,style:'EDITION',range:l.range,show:l.show,material,expression,clock:l.range[1]});for(const x of m){x.name='LAYER_'+(i+1)+'_'+x.name;meshes.push(x);}}
    if(anatomy!=='HIDDEN'){const p=T.parts[0],pos=Float32Array.from(p.positions,v=>v*T.scale);const m={name:'ANATOMY',material:'studio-bone',materialSpec:{name:'Anatomy',color:[.79,.70,.55],metallic:0,roughness:.62,...(anatomy==='TRANSLUCENT'?{alpha:.22}:{})},pos,nrm:vertexNormals(p),idx:p.indices};meshes.unshift(m);}
    if(!meshes.length)return io('No visible geometry at selected time',true);const glb=writeGLB(meshes,{copyright:'Movement: HOVER BONE rider. Anatomy: '+T.source.label+' ('+T.source.license+', doi:'+T.source.doi+').',extras:{format:'mapo-dofu/hoverbone-studio',version:1,anatomy,territory:T.id,scale:T.scale,layers:layers.map(({source,title,range,show,material,expression,sp})=>({source,title,range,show,material,expression,identity:sp.identity})),background:backdrop,camera:{yaw:view.yaw,pitch:view.pitch,zoom:view.zoom}}});const result=validateGLB(glb);if(!result.ok)throw Error(result.error);download('hoverbone-studio-'+fileStamp(new Date().toISOString())+'.glb',glb,'model/gltf-binary');io('GLB exported');}

  function chooseStyle(s){style=s;for(const k of Object.keys(styles))$(k).classList.toggle('on',styles[k]===s);}
  for (const [id, s] of Object.entries(styles)) $(id).onclick = () => chooseStyle(s);
  $('iGhost').onclick = () => { if (!sel?.sp) return; app.setGhost(sel.line || sel.rec, sel.line ? `“${sel.line.title}”` : `RIDE ${clock(duration)}`); app.go('ride'); };
  $('iSaveLine').onclick = async () => {
    if (!sel?.rec?.spatial) return;
    if (tOut - tIn < 1) return io('Select at least one second', true);
    const title = (prompt('Name this line', `${TERRITORIES[sel.sp.identity.territory].feature} · ${(tOut - tIn).toFixed(1)} s`) || '').trim();
    try {
      const line = makeLine(sel.rec, tIn, tOut, { title, preview: preview() });
      const st = await storeReady; await st.putLine(line); io('Line saved'); renderLists();
    } catch (e) { io(e.message, true); }
  };
  $('iPng').onclick = () => { if (!sel) return; png().then((blob) => download(`hoverbone-atlas-${app.T.id}-${fileStamp(new Date().toISOString())}.png`, blob)); };
  $('iGlb').onclick = () => {
    if(studio){try{exportComposition();}catch(e){io(e.message,true);}return;}
    if (!sel?.sp) return;
    try {
      const T = app.T, sp = sel.sp, id = sp.identity, def = TERRITORIES[id.territory];
      let anat = null;
      if (style === 'OSTEOLOGY') { const p = T.parts[0], pos = new Float32Array(p.positions.length); for (let i = 0; i < pos.length; i++) pos[i] = p.positions[i] * T.scale; anat = { pos, nrm: vertexNormals(p), idx: p.indices }; }
      const treatment=style==='EDITION'||(style==='OSTEOLOGY'&&(getTrailStyle()!=='classic'||getTrailExpression()!=='original'));
      const material=TRAIL_STYLES.find(p=>p.id===getTrailStyle()),expression=TRAIL_EXPRESSIONS.find(p=>p.id===getTrailExpression());
      const snapshot=clamp(t,tIn,tOut),range=treatment?[tIn,snapshot]:[tIn,tOut];
      const meshes = buildSculpture({ contacts: sp.contacts, style, range, show, anatomy: anat, ...(treatment?{material,expression,clock:snapshot}:{}) });
      if (!meshes.length) return io('Nothing to sculpt in this range', true);
      const src = sel.line || sel.rec.summary;
      const glb = writeGLB(meshes, {
        copyright: `Movement: HOVER BONE rider. Anatomy: ${T.source.label} (${T.source.license}, doi:${T.source.doi}).`,
        extras: { format: 'mapo-dofu/hoverbone-atlas-sculpture', version: treatment?2:1, style, ...(treatment?{edition:{material:material.id,expression:expression.id,snapshot,representation:'portable mesh and PBR approximation',sourceRange:[tIn,tOut]}}:{}), territory: `${def.name} / ${def.feature}`, part: id.part, digest: id.digest, worldScale: id.scale, lifeSizeMultiple: id.scale, transform: { R: id.R, o: id.o }, unitConversion: id.unitConversion, range, contacts: show, source: { ride: sel.rec ? sel.rec.summary.id : sel.line.source.ride, line: sel.line ? sel.line.id : null, recorded: src.startedAt || src.createdAt }, anatomyIncluded: style === 'OSTEOLOGY', license: style === 'OSTEOLOGY' ? T.source.license : 'movement only', atlasUnitsToMetres: AU_TO_METRES },
      });
      const v = validateGLB(glb); if (!v.ok) return io('Export failed validation: ' + v.error, true);
      download(`hoverbone-${id.territory}-${slug(treatment?style+'-'+material.id+'-'+expression.id:style)}-${fileStamp(new Date().toISOString())}.glb`, glb, 'model/gltf-binary');
      io(`GLB exported · ${(v.bytes / 1e6).toFixed(1)} MB`);
    } catch (e) { io(e.message, true); }
  };
  $('iRideJson').onclick = () => { if (!sel) return; if (sel.line) download(`${slug(sel.line.title)}.hoverbone-line.json`, lineToJson(sel.line), 'application/json'); else download(`hoverbone-atlas-ride-${fileStamp(sel.rec.summary.startedAt)}.json`, rideToJson(sel.rec), 'application/json'); };
  $('iCsv').onclick = () => { if (!sel?.rec) return io('Diagnostics are per ride', true); download(`hoverbone-atlas-${fileStamp(sel.rec.summary.startedAt)}.csv`, toCsv(sel.rec), 'text/csv'); };
  $('iCamCsv').onclick = () => { if (!sel?.rec) return io('Camera diagnostics are per ride', true); const csv = cameraCsv(sel.rec); if (!csv) return io('No camera diagnostics in this recording.', true); download(`hoverbone-atlas-${fileStamp(sel.rec.summary.startedAt)}-camera.csv`, csv, 'text/csv'); io('Camera diagnostics exported'); };
  $('iImport').onclick = () => $('importFile').click();
  $('importFile').onchange = async (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const text = await f.text(), j = JSON.parse(text), st = await storeReady;
      if(j.format==='mapo-dofu/hoverbone-archive'){if(j.version!==1||!Array.isArray(j.rides)||!Array.isArray(j.lines))throw Error('Invalid archive file');let n=0,unsaved=0;for(const entry of j.rides)for(const r of rideFromJson(entry)){const result=await st.putRide(r);n++;if(!result.persistent)unsaved++;}for(const l of j.lines)await st.putLine(lineFromJson(l));io(n+' rides restored'+(unsaved?' · '+unsaved+' not saved to device':''),!!unsaved);renderLists();return;}
      if (j.format === 'mapo-dofu/hoverbone-atlas-line') { const line = lineFromJson(j); line.id = line.id || `line-import-${Date.now()}`; await st.putLine(line); io(`Imported line “${line.title}”`); renderLists(); await select('line', line); }
      else { const recs = rideFromJson(j); let unsaved=0;for (const r of recs) { r.summary.imported = true;const result=await st.putRide(r);if(!result.persistent)unsaved++; } io(`Imported ${recs.length} ride${recs.length > 1 ? 's' : ''}${recs[0].legacy ? ' (legacy: gimbal path only)' : ''}${unsaved?' · not saved to device':''}`,!!unsaved); renderLists(); await select('ride', recs[0], !!recs[0].legacy); }
    } catch (err) { io(err.message, true); }
  };
  $('iClear').onclick = async () => { if (!confirm('Delete every ATLAS ride on this device? Lines stay.')) return; const st = await storeReady; for (const r of await st.listRides()) await st.removeRide(r.id); sel = null; clearLayers(); renderLists(); };
  // INTERFACE 001 — separate collection, inspection, authorship and publication.
  {
    const sheet=$('imprint');sheet.classList.add('workspace');
    const tabBar=document.createElement('div');tabBar.className='workspace-tabs';tabBar.setAttribute('role','tablist');tabBar.setAttribute('aria-label','Workspace tools');
    const tabs={},panes={};const heading=title=>{const el=document.createElement('h3');el.textContent=title;return el;};
    const group=(...nodes)=>{const el=document.createElement('div');el.className='toggles';el.append(...nodes);return el;};
    const linesTitle=$('lines').previousElementSibling,ridesTitle=$('rides').previousElementSibling;
    const sourceRow=$('iRideJson').parentElement,formats=$('sDual').parentElement,actions=$('iGhost').parentElement,viewButtons=$('iPlay').parentElement;
    const drawingTitle=actions.previousElementSibling;
    const libraryActions=$('iImport').parentElement;
    const status=$('ioStatus');status.classList.add('workspace-status');status.setAttribute('aria-live','polite');
    const info=$('iInfo');
    const studioGrid=studioPanel.querySelector('.studio-grid'),artHeading=studioGrid.previousElementSibling;
    const artActions=$('stFrame').parentElement;
    const backgroundLabel=$('stBg').parentElement,aspectLabel=$('stAspect').parentElement,resLabel=$('stRes').parentElement;
    const lookGrid=document.createElement('div');lookGrid.className='studio-grid';lookGrid.append(backgroundLabel);
    const publishGrid=document.createElement('div');publishGrid.className='studio-grid';publishGrid.append(aspectLabel,resLabel);
    const studioLook=document.createElement('section');studioLook.append(heading('Background'),lookGrid,group($('stFrame')));
    const pngButton=$('stPng'),glbButton=$('stGlb');pngButton.classList.add('workspace-primary');glbButton.classList.add('workspace-primary');
    const studioPublish=document.createElement('section');studioPublish.append(heading('Format'),publishGrid,group(pngButton,glbButton));
    artHeading.remove();studioGrid.remove();artActions.remove();
    const add=(id,nodes)=>{const pane=document.createElement('section');pane.className='workspace-page';pane.id='imprint-'+id;pane.setAttribute('role','tabpanel');pane.append(...nodes);sheet.append(pane);panes[id]=pane;const button=document.createElement('button');button.type='button';button.setAttribute('role','tab');button.setAttribute('aria-controls',pane.id);button.onclick=()=>{page=id;syncWorkspace();sheet.scrollTop=0;};tabBar.append(button);tabs[id]=button;};
    const archivePublish=document.createElement('section');archivePublish.append(heading('Sculpture format'),formats,group($('iPng')));
    const dataGroup=group($('iRideJson'),$('iCsv'),$('iCamCsv'),$('iClear'));
    const importGroup=group($('iImport'));
    const health=document.createElement('p');health.id='archiveHealth';health.className='note';health.setAttribute('role','status');
    const note=document.createElement('p');note.className='note';note.textContent='JSON preserves the original movement.';
    const choose=document.createElement('button');choose.type='button';choose.textContent='OPEN IN STUDIO';choose.className='workspace-primary';choose.onclick=()=>setWorkspace('studio',true);
    const back=document.createElement('button');back.type='button';back.textContent='CHOOSE RIDE';back.onclick=()=>{page='library';syncWorkspace();sheet.scrollTop=0;};
    const studioLayerNote=document.createElement('p');studioLayerNote.className='note';studioLayerNote.textContent='Choose a ride, style it in Look, then add a layer.';
    const pinForm=group(back);
    add('library',[health,importGroup,ridesTitle,$('rides'),linesTitle,$('lines')]);
    add('review',[heading('Playback'),$('timeline'),viewButtons,heading('Material & expression'),controls,studioLook,group($('iGhost'),$('iSaveLine'),choose)]);
    add('layers',[studioLayerNote,pinForm,studioPanel]);
    add('publish',[archivePublish,studioPublish]);
    // Raw movement data and diagnostics belong to the developer lab.
    const clearComposition=document.createElement('button');clearComposition.type='button';clearComposition.textContent='CLEAR STUDIO LAYERS';clearComposition.onclick=()=>{if(!pinned.length)return io('No pinned layers');if(confirm('Clear the current studio composition? Original rides stay.')){releaseLayers();includeActive=true;syncStudio();io('Studio layers cleared');}};
    const retryProject=document.createElement('button');retryProject.type='button';retryProject.textContent='RESUME SAVED PROJECT';retryProject.onclick=()=>{const saved=readProject();if(!saved)return io('No saved project');if(!studio)setWorkspace('studio');else resumeProject(saved);};
    const resetProject=document.createElement('button');resetProject.type='button';resetProject.textContent='NEW STUDIO PROJECT';resetProject.onclick=()=>{if(!confirm('Replace saved Studio settings? Original rides and lines stay.'))return;try{localStorage.removeItem(projectKey);}catch{}releaseLayers();projectLoaded=true;includeActive=true;if(!studio)setWorkspace('studio');syncStudio();queueSave();};
    const retrySaves=document.createElement('button');retrySaves.type='button';retrySaves.textContent='RETRY UNSAVED RIDES';retrySaves.onclick=async()=>{try{const st=await storeReady;const results=await st.retryRides();io(results.some(x=>!x.persistent)?'Device storage still unavailable':results.length?'Pending rides saved':'No pending rides',results.some(x=>!x.persistent));renderLists();}catch(e){io(e.message,true);}};
    const backup=document.createElement('button');backup.type='button';backup.textContent='BACK UP ARCHIVE';backup.onclick=async()=>{try{const st=await storeReady,parts=['{"format":"mapo-dofu/hoverbone-archive","version":1,"rides":['];let n=0;for(const r of await st.listRides()){const rec=await st.loadRide(r.id);if(!rec)throw Error('Cannot read ride '+r.id);if(n++)parts.push(',');parts.push(rideToJson(rec));}parts.push('],"lines":[');let m=0;for(const l of await st.listLines()){if(m++)parts.push(',');parts.push(lineToJson(l));}parts.push(']}');download('hoverbone-archive-'+fileStamp(new Date().toISOString())+'.json',new Blob(parts,{type:'application/json'}),'application/json');io(n+' rides and '+m+' lines backed up');}catch(e){io(e.message,true);}};
    add('lab',[heading('Data & maintenance'),note,group(backup,retrySaves),dataGroup,group(clearComposition),heading('Studio project'),group(retryProject,resetProject)]);
    for(const el of [sourceRow,actions,libraryActions,drawingTitle])el.remove();
    const focusButton=document.createElement('button');focusButton.id='stFocus';focusButton.type='button';focusButton.textContent='FOCUS';focusButton.onclick=()=>setFocus(true);header.append(focusButton);
    const returnButton=document.createElement('button');returnButton.id='stReturn';returnButton.type='button';returnButton.textContent='BACK TO STUDIO';returnButton.hidden=true;returnButton.onclick=()=>setFocus(false);document.body.append(returnButton);
    header.append(tabBar);header.after(info,status);info.style.margin='6px 0 8px';
    studioToggle.hidden=true;
    syncWorkspace=()=>{
      const order=studio?['layers','review','publish','library','lab']:['library','review','publish','lab'];
      if(!order.includes(page))page=order[0];
      const labels={library:'Library',review:studio?'Look':'Review',layers:'Layers',publish:'Publish',lab:'Lab'};
      for(const id of order)tabBar.append(tabs[id]);
      for(const [id,button] of Object.entries(tabs)){button.hidden=!order.includes(id);button.textContent=labels[id];button.setAttribute('aria-selected',String(page===id));panes[id].hidden=page!==id;}
      studioLook.hidden=!studio;studioPublish.hidden=!studio;archivePublish.hidden=studio;choose.hidden=studio;$('stFocus').hidden=!studio;
      const visible=document.body.classList.contains('imprint');$('navImprint').classList.toggle('on',visible&&!studio);$('navStudio').classList.toggle('on',visible&&studio);
    };
    syncWorkspace();
  }


  // Persist only Studio edits; Archive review must not overwrite the saved project.
  for(const event of ['click','input','change'])$('imprint').addEventListener(event,queueSave);
  for(const event of ['pointerup','wheel','dblclick'])canvas.addEventListener(event,queueSave);
  addEventListener('pagehide',saveProject);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')saveProject();});

  // ---------- render ----------
  function render(artwork=null) {
    const T = app.T, W = artwork?.W??app.W, H = artwork?.H??app.H, cam = camera(W, H,!!artwork), trails = [];
    if(studio)for(const l of pinned.filter(l=>fidelity(l.sp.identity,T).exact))l.layers.forEach((layer,i)=>{if(l.show[i])trails.push(...layer.items(l.range[1],.95,l.range[1]).map(item=>({...item,material:l.material,expression:l.expression})));});
    const currentExact=!sel?.sp||fidelity(sel.sp.identity,T).exact;
    if (currentExact && !studio && full && style!=='EDITION' && style!=='OSTEOLOGY') full.forEach((l, i) => { if (show[i]) trails.push(...l.items(Infinity, 0.16)); });
    if (currentExact && part && (!studio||includeActive)) part.forEach((l, i) => { if (show[i]) {const cursor=studio?clamp(t,tIn,tOut):t;trails.push(...l.items(cursor,0.95,cursor));} });
    if (!studio&&legacyLayer) trails.push(...legacyLayer.items(t, 0.9));
    const ghostPose = currentExact && sel?.sp && vehicle && !artwork ? ghostPoseAt(sel.sp, clamp(t, 0, duration), PARAMS) : null;
    renderer.setGlow(new Float32Array(0), new Float32Array(0));
    renderer.frame(cam, { width: W, height: H, ...(artwork?{pixelRatio:1}:{}) }, { models: null, afterburnPose: null, ghostPose, ghostAlpha: 0.9, trails, trailStyle:studio||style==='EDITION'||style==='OSTEOLOGY'?getTrailStyle():'classic',trailExpression:studio||style==='EDITION'||style==='OSTEOLOGY'?getTrailExpression():'original', boneModel: app.boneModel(T.scale), boneAlpha: { VISIBLE: 1, TRANSLUCENT: 0.22, HIDDEN: 0 }[anatomy], fog: 0, background: studio?({ink:[.025,.023,.02],paper:[.79,.73,.63],stone:[.28,.29,.27]}[backdrop]||[.045,.05,.058]):[.045,.05,.058],studioBackground:studio&&backdrop!=='world' });
  }
  async function artworkPng(W,H){let cap;try{render({W,H});cap=renderer.capture();if(cap.width!==W||cap.height!==H)throw Error('Artwork resolution unavailable');}finally{render();}const c=document.createElement('canvas');c.width=W;c.height=H;const img=new ImageData(W,H),row=W*4;for(let y=0;y<H;y++)img.data.set(cap.pixels.subarray((H-1-y)*row,(H-y)*row),y*row);c.getContext('2d').putImageData(img,0,0);return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('PNG encoding failed')),'image/png'));}
  async function png(maxWidth = Infinity) {
    render();
    const { width, height, pixels } = renderer.capture();
    const c = document.createElement('canvas'), k = Math.min(1, maxWidth / width); c.width = Math.round(width * k); c.height = Math.round(height * k);
    const src = document.createElement('canvas'); src.width = width; src.height = height;
    const img = new ImageData(width, height), row = width * 4;
    for (let y = 0; y < height; y++) img.data.set(pixels.subarray((height - 1 - y) * row, (height - y) * row), y * row);
    src.getContext('2d').putImageData(img, 0, 0); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    return new Promise((res) => c.toBlob(res, 'image/png'));
  }
  function preview() {
    render();
    const { width, height, pixels } = renderer.capture(), k = 360 / width, c = document.createElement('canvas'); c.width = 360; c.height = Math.round(height * k);
    const src = document.createElement('canvas'); src.width = width; src.height = height; const img = new ImageData(width, height), row = width * 4;
    for (let y = 0; y < height; y++) img.data.set(pixels.subarray((height - 1 - y) * row, (height - y) * row), y * row);
    src.getContext('2d').putImageData(img, 0, 0); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  }

  return {
    open() { if(pinned.length&&!fidelity(pinned[0].sp.identity,app.T).exact){studio=false;io('Return to the original anatomy to resume your composition.',true);}syncStudio();materialPicker.value=getTrailStyle();expressionPicker.value=getTrailExpression();if(getTrailStyle()!=='classic'||getTrailExpression()!=='original')chooseStyle('EDITION');renderLists(); if (!sel) $('iInfo').textContent = 'Select a ride or line.'; },
    setWorkspace,
    close() { playing = false;saveProject();setFocus(false);focusMix=0;viewTransition=null;if(studio){releaseLayers();studio=false;projectLoaded=false;} },
    get restoring(){return restoring;},
    refresh() { renderLists(); },
    frame(dt) {
      if(viewTransition){viewTransition.age+=Math.max(0,dt);if(viewTransition.age>=.34)viewTransition=null;}
      focusMix+=(Number(focus)-focusMix)*(1-Math.exp(-Math.max(0,dt)*14));
      if(Math.abs(Number(focus)-focusMix)<.001)focusMix=Number(focus);
      if (playing) { t = Math.min(tOut, t + dt); if (t >= tOut) { playing = false; $('iPlay').textContent = 'PLAY';queueSave(); } }
      if (sel) { $('tScrub').value = String(Math.round((t / Math.max(duration, 1e-9)) * 1000)); $('tValue').textContent = `${t.toFixed(1)} s`; }
      render();
    },
    select, get selection() { return sel; }, png, styles: STYLES,
  };
}
