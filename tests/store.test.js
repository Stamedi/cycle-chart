// Storage tests run against an in-memory IndexedDB and localStorage.
import { IDBFactory } from 'fake-indexeddb';
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, vi } from 'vitest';

const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
};

beforeEach(async () => {
  mem.clear();
  vi.resetModules();
  // a fresh, empty IndexedDB for each test
  globalThis.indexedDB = new IDBFactory();
});

describe('store', () => {
  it('starts empty when there is no data', async () => {
    const { loadState } = await import('../src/data/store.js');
    const { state, source } = await loadState();
    expect(source).toBe('new');
    expect(state.cycles).toEqual([]);
  });

  it('migrates v1 from localStorage, saves to IndexedDB and leaves v1 untouched', async () => {
    const v1 = { cycles: ['2026-11-06'], entries: { '2026-11-07': { temp: 36.5, period: 'med' } }, defaultTime: '08:00', symptoms: [] };
    const raw = JSON.stringify(v1);
    localStorage.setItem('cyclechart.v1', raw);
    const { loadState } = await import('../src/data/store.js');
    const first = await loadState();
    expect(first.source).toBe('v1');
    expect(first.state.days['2026-11-07']).toEqual({ temp: 36.5, period: 'medium' });
    expect(localStorage.getItem('cyclechart.v1')).toBe(raw);

    vi.resetModules();
    const again = await (await import('../src/data/store.js')).loadState();
    expect(again.source).toBe('idb');
    expect(again.state.days).toEqual(first.state.days);
  });

  it('saves changes and loads them back in order', async () => {
    const { loadState, saveState } = await import('../src/data/store.js');
    const { state } = await loadState();
    state.cycles = ['2026-12-01'];
    saveState(state);
    state.days['2026-12-02'] = { temp: 36.4 };
    await saveState(state);
    vi.resetModules();
    const back = await (await import('../src/data/store.js')).loadState();
    expect(back.state.days['2026-12-02']).toEqual({ temp: 36.4 });
  });
});
