import { describe, it, expect, beforeEach } from 'vitest';
import { localStorageAdapter } from '../lib/storage/local-storage';

describe('LocalStorageAdapter', () => {
  beforeEach(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.clear();
    }
  });

  it('creates, lists, and reads mind maps', async () => {
    const created = await localStorageAdapter.createMap({
      name: 'Test Mind Map',
    });

    expect(created.id).toBeDefined();
    expect(created.name).toBe('Test Mind Map');

    const list = await localStorageAdapter.listMaps();
    expect(list.some((m) => m.id === created.id)).toBe(true);

    const fetched = await localStorageAdapter.getMap(created.id);
    expect(fetched?.name).toBe('Test Mind Map');
  });

  it('updates mind maps', async () => {
    const created = await localStorageAdapter.createMap({
      name: 'Initial Name',
    });

    const updated = await localStorageAdapter.updateMap(created.id, {
      name: 'Renamed Mind Map',
    });

    expect(updated.name).toBe('Renamed Mind Map');

    const fetched = await localStorageAdapter.getMap(created.id);
    expect(fetched?.name).toBe('Renamed Mind Map');
  });

  it('duplicates and deletes mind maps', async () => {
    const created = await localStorageAdapter.createMap({
      name: 'Original Map',
    });

    const dup = await localStorageAdapter.duplicateMap(created.id);
    expect(dup.name).toBe('Original Map (Copy)');

    await localStorageAdapter.deleteMap(created.id);
    const fetchedOriginal = await localStorageAdapter.getMap(created.id);
    expect(fetchedOriginal).toBeNull();

    const fetchedDup = await localStorageAdapter.getMap(dup.id);
    expect(fetchedDup).not.toBeNull();
  });
});
