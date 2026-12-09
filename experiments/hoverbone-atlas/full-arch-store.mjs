// HOVER BONE / ATLAS — on-device storage: rides (with their spatial record) and lines.
// IndexedDB with an in-memory fallback, after CASTER 001's store. AFTERBURN's own ride
// database is read, never written: its rides appear as legacy recordings without spatial data.
const DB = 'mapo-dofu-hoverbone-dentition-007', VERSION = 1, LEGACY = 'mapo-dofu-hoverbone-dentition-no-legacy';

const done = (tx) => new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); });
const get = (req) => new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
function open(name, version, upgrade) {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in globalThis)) return reject(new Error('no IndexedDB'));
    const req = version ? indexedDB.open(name, version) : indexedDB.open(name);
    if (upgrade) req.onupgradeneeded = () => upgrade(req.result);
    req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
  });
}

export async function createStore() {
  let db = null;
  try {
    db = await open(DB, VERSION, (d) => { for (const s of ['rides', 'samples', 'lines']) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' }); });
  } catch { db = null; }
  const memory = { rides: new Map(), lines: new Map() };
  async function legacyDb() {
    try {
      if (!indexedDB.databases) return null;                         // never create it by probing
      const list = await indexedDB.databases();
      if (!list.some((d) => d.name === LEGACY)) return null;
      return await open(LEGACY);
    } catch { return null; }
  }
  return {
    persistent: !!db,
    // No destructive retention policy: the archive is a creative collection.
    // Keep failed writes recoverable for this session, and report durability explicitly.
    async putRide(rec) {
      const id=rec.summary.id;
      const previous=memory.rides.get(id);
      const older=(a,b)=>a&&b&&(a.summary.duration>b.summary.duration+1e-6||(a.summary.endReason!=='interrupted'&&b.summary.endReason==='interrupted'));
      if(older(previous,rec))return {persistent:false,stale:true,id};
      memory.rides.set(id,rec);
      if (!db) return {persistent:false,id,error:'Device storage unavailable'};
      try{
        const tx=db.transaction(['rides','samples'],'readwrite'),completion=done(tx),rides=tx.objectStore('rides');
        // Issue dependent writes inside the request callback (Safari transaction lifetime).
        let stale=false;
        const req=rides.get(id);
        req.onsuccess=()=>{try{const prev=req.result;if(older(prev?{summary:prev}:null,rec)){stale=true;return;}
          rides.put(rec.summary);
          tx.objectStore('samples').put({id,columns:rec.columns,spatial:rec.spatial,camera:rec.camera||null,format:rec.format,version:rec.version});
        }catch(e){try{tx.abort();}catch{} }};

        await completion;
        if(memory.rides.get(id)===rec)memory.rides.delete(id);
        return {persistent:true,id,stale};
      }catch(e){return {persistent:false,id,error:e?.message||'Device storage write failed'};}
    },
    async listRides() {
      let all=[];
      if(db){try{all=await get(db.transaction('rides').objectStore('rides').getAll());}catch(e){if(!memory.rides.size)throw e;}}
      const merged=new Map(all.map(r=>[r.id,r]));
      for(const [id,r] of memory.rides)merged.set(id,{...r.summary,sessionOnly:true});
      return [...merged.values()].sort((a,b)=>String(b.startedAt).localeCompare(String(a.startedAt)));
    },
    async loadRide(id) {
      if(memory.rides.has(id))return memory.rides.get(id);
      if(!db)return null;
      const tx=db.transaction(['rides','samples']);
      const [summary,s]=await Promise.all([get(tx.objectStore('rides').get(id)),get(tx.objectStore('samples').get(id))]);
      return summary&&s?{summary,columns:s.columns,spatial:s.spatial||null,camera:s.camera||null,format:s.format,version:s.version||1}:null;
    },
    async removeRide(id) {
      if(db){const tx=db.transaction(['rides','samples'],'readwrite');const completion=done(tx);tx.objectStore('rides').delete(id);tx.objectStore('samples').delete(id);await completion;}
      memory.rides.delete(id);
    },
    async archiveHealth(){
      const rides=await this.listRides();
      return {persistent:!!db,total:rides.length,sessionOnly:rides.filter(r=>r.sessionOnly).length,interrupted:rides.filter(r=>r.endReason==='interrupted').length};
    },
    async retryRides(){const results=[];for(const r of [...memory.rides.values()])results.push(await this.putRide(r));return results;},
    async putLine(line) { if (!db) { memory.lines.set(line.id, line); return; } const tx = db.transaction('lines', 'readwrite'); tx.objectStore('lines').put(line); await done(tx); },
    async listLines() { const all = db ? await get(db.transaction('lines').objectStore('lines').getAll()) : [...memory.lines.values()]; return all.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)); },
    async loadLine(id) { return db ? get(db.transaction('lines').objectStore('lines').get(id)) : memory.lines.get(id) || null; },
    async removeLine(id) { if (!db) { memory.lines.delete(id); return; } const tx = db.transaction('lines', 'readwrite'); tx.objectStore('lines').delete(id); await done(tx); },
    // AFTERBURN rides, read-only: v1, femur 1.0×, gimbal path only.
    async listLegacy() {
      const ldb = await legacyDb(); if (!ldb) return [];
      try { const all = await get(ldb.transaction('rides').objectStore('rides').getAll()); return all.map((s) => ({ ...s, legacy: true, territory: 'femur', scale: 1 })); } catch { return []; } finally { ldb.close(); }
    },
    async loadLegacy(id) {
      const ldb = await legacyDb(); if (!ldb) return null;
      try {
        const tx = ldb.transaction(['rides', 'samples']);
        const [summary, s] = await Promise.all([get(tx.objectStore('rides').get(id)), get(tx.objectStore('samples').get(id))]);
        return summary && s ? { summary: { ...summary, legacy: true, territory: 'femur', scale: 1 }, columns: s.columns, spatial: null, version: 1, legacy: true } : null;
      } finally { ldb.close(); }
    },
  };
}
