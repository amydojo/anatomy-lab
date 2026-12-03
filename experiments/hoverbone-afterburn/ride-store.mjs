// HOVER BONE / AFTERBURN — on-device ride storage. CASTER 001's store (experiments/caster/
// telemetry-store.mjs), unchanged except for its own database, so rides never mix.
const DB = 'mapo-dofu-hoverbone-afterburn', VERSION = 1, KEEP = 40;

function openDb() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in globalThis)) return reject(new Error('no IndexedDB'));
    const req = indexedDB.open(DB, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('rides')) db.createObjectStore('rides', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('samples')) db.createObjectStore('samples', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

const done = (tx) => new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); });
const get = (req) => new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });

export async function createStore() {
  let db = null;
  try { db = await openDb(); } catch { db = null; }
  const memory = new Map();
  return {
    persistent: !!db,
    async put(rec) {
      if (!db) { memory.set(rec.summary.id, rec); return; }
      const tx = db.transaction(['rides', 'samples'], 'readwrite');
      tx.objectStore('rides').put(rec.summary);
      tx.objectStore('samples').put({ id: rec.summary.id, columns: rec.columns });
      await done(tx);
    },
    async list() {
      const all = db ? await get(db.transaction('rides').objectStore('rides').getAll()) : [...memory.values()].map((r) => r.summary);
      all.sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1));
      if (all.length > KEEP) for (const old of all.slice(KEEP)) await this.remove(old.id);
      return all.slice(0, KEEP);
    },
    async load(id) {
      if (!db) return memory.get(id) || null;
      const tx = db.transaction(['rides', 'samples']);
      const [summary, samples] = await Promise.all([get(tx.objectStore('rides').get(id)), get(tx.objectStore('samples').get(id))]);
      return summary && samples ? { summary, columns: samples.columns } : null;
    },
    async remove(id) {
      if (!db) { memory.delete(id); return; }
      const tx = db.transaction(['rides', 'samples'], 'readwrite');
      tx.objectStore('rides').delete(id); tx.objectStore('samples').delete(id);
      await done(tx);
    },
    async clear() {
      if (!db) { memory.clear(); return; }
      const tx = db.transaction(['rides', 'samples'], 'readwrite');
      tx.objectStore('rides').clear(); tx.objectStore('samples').clear();
      await done(tx);
    },
  };
}
