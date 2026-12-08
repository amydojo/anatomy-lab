// HOVER BONE / ATLAS — on-device storage: rides (with their spatial record) and lines.
// IndexedDB with an in-memory fallback, after CASTER 001's store. AFTERBURN's own ride
// database is read, never written: its rides appear as legacy recordings without spatial data.
const DB = 'mapo-dofu-hoverbone-atlas', VERSION = 1, KEEP = 40, LEGACY = 'mapo-dofu-hoverbone-afterburn';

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
    async putRide(rec) {
      if (!db) { memory.rides.set(rec.summary.id, rec); return; }
      const tx = db.transaction(['rides', 'samples'], 'readwrite');
      tx.objectStore('rides').put(rec.summary);
      tx.objectStore('samples').put({ id: rec.summary.id, columns: rec.columns, spatial: rec.spatial, camera: rec.camera || null, format: rec.format, version: rec.version });
      await done(tx);
    },
    async listRides() {
      const all = db ? await get(db.transaction('rides').objectStore('rides').getAll()) : [...memory.rides.values()].map((r) => r.summary);
      all.sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1));
      // Keep the latest 40 plus any rides referenced by the saved Studio composition.
      let protectedIds=new Set();
      try {const d=JSON.parse(localStorage.getItem('hoverbone.studio004')||'null');for(const r of [d?.selected,...(Array.isArray(d?.layers)?d.layers:[])])if(r?.kind==='ride'&&typeof r.id==='string')protectedIds.add(r.id);}catch{}
      const keep=all.filter((r,i)=>i<KEEP||protectedIds.has(r.id));
      for(const old of all.slice(KEEP))if(!protectedIds.has(old.id))await this.removeRide(old.id);
      return keep;
    },
    async loadRide(id) {
      if (!db) return memory.rides.get(id) || null;
      const tx = db.transaction(['rides', 'samples']);
      const [summary, s] = await Promise.all([get(tx.objectStore('rides').get(id)), get(tx.objectStore('samples').get(id))]);
      return summary && s ? { summary, columns: s.columns, spatial: s.spatial || null, camera: s.camera || null, format: s.format, version: s.version || 1 } : null;
    },
    async removeRide(id) {
      if (!db) { memory.rides.delete(id); return; }
      const tx = db.transaction(['rides', 'samples'], 'readwrite'); tx.objectStore('rides').delete(id); tx.objectStore('samples').delete(id); await done(tx);
    },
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
