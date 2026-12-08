// Storage: IndexedDB is the main store. On first run the prototype's
// localStorage data (key 'cyclechart.v1') is migrated and copied in; the v1
// copy is left untouched. If IndexedDB cannot be used, localStorage holds v2.
import { get, set, createStore } from 'idb-keyval';
import { defaultState, normalize } from './schema.js';
import { migrateV1, isV1 } from './migrate.js';
import { DEMO, sampleState } from './demo.js';

export const V1_KEY = 'cyclechart.v1';
export const V2_LS_KEY = 'cyclechart.v2';
// sample-data mode (?demo) keeps its data under its own keys: the real chart is never read or written
const STATE_KEY = DEMO ? 'demo-state' : 'state';
const LS_KEY = DEMO ? 'cyclechart.demo' : V2_LS_KEY;

let idb = null;
let useIDB = true;
let queue = Promise.resolve();

function store() {
  if (!idb) idb = createStore('cyclechart', 'kv');
  return idb;
}

function readLS(key) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : null; } catch { return null; }
}

/**
 * Load the state. Order: IndexedDB → localStorage v2 fallback → migrate v1 → empty.
 * @returns {Promise<{state: object, source: 'idb'|'ls'|'v1'|'new'}>}
 */
export async function loadState() {
  try {
    if (typeof indexedDB === 'undefined') throw new Error('no IndexedDB');
    const s = await get(STATE_KEY, store());
    if (s) return { state: normalize(s), source: 'idb' };
  } catch {
    useIDB = false;
  }
  const v2 = readLS(LS_KEY);
  if (v2 && v2.days) return { state: normalize(v2), source: 'ls' };
  if (DEMO) {
    const state = sampleState();
    await saveState(state);
    return { state, source: 'demo' };
  }
  const v1 = readLS(V1_KEY);
  if (isV1(v1)) {
    const state = migrateV1(v1);
    await saveState(state);
    return { state, source: 'v1' };
  }
  return { state: defaultState(), source: 'new' };
}

/**
 * Save the whole state. Writes are queued so they land in order.
 * Resolves true on success, false if nothing could be written.
 */
export function saveState(state) {
  const snapshot = JSON.parse(JSON.stringify(state));
  queue = queue.then(async () => {
    if (useIDB) {
      try { await set(STATE_KEY, snapshot, store()); return true; } catch { useIDB = false; }
    }
    try { localStorage.setItem(LS_KEY, JSON.stringify(snapshot)); return true; } catch { return false; }
  });
  return queue;
}

/** Ask the browser not to evict our data. */
export function requestPersist() {
  if (DEMO) return;
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch { /* ignore */ }
}
