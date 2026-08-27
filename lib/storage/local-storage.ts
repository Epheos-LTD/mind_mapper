import { MindMapStorage, CreateMapInput, UpdateMapInput } from './storage-interface';
import { MindMapData, MindMapSummary, MindMapSceneData } from '../canvas/types';
import { INITIAL_TEMPLATES } from './initial-templates';

const STORAGE_KEY = 'mind_mapper_maps_v1';
const ACTIVE_MAP_KEY = 'mind_mapper_active_map_id';

class LocalStorageAdapter implements MindMapStorage {
  private isStorageAvailable(): boolean {
    if (typeof window === 'undefined') return false;
    try {
      const test = '__storage_test__';
      window.localStorage.setItem(test, test);
      window.localStorage.removeItem(test);
      return true;
    } catch {
      return false;
    }
  }

  private getRawMaps(): Record<string, MindMapData> {
    if (!this.isStorageAvailable()) return {};
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        // Initialize with default Welcome template on first load
        const initialMap = this.createDefaultWelcomeMap();
        this.saveRawMaps({ [initialMap.id]: initialMap });
        return { [initialMap.id]: initialMap };
      }
      return JSON.parse(raw);
    } catch (e) {
      console.error('Failed to parse mind maps from localStorage:', e);
      return {};
    }
  }

  private saveRawMaps(maps: Record<string, MindMapData>): void {
    if (!this.isStorageAvailable()) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(maps));
    } catch (e) {
      console.error('Failed to save mind maps to localStorage (quota exceeded?):', e);
    }
  }

  private createDefaultWelcomeMap(): MindMapData {
    const welcomeTemplate = INITIAL_TEMPLATES[0];
    const now = new Date().toISOString();
    return {
      id: 'welcome-map',
      name: welcomeTemplate.name,
      elements: welcomeTemplate.data,
      createdAt: now,
      updatedAt: now,
    };
  }

  async listMaps(): Promise<MindMapSummary[]> {
    const maps = this.getRawMaps();
    const summaries: MindMapSummary[] = Object.values(maps).map((map) => ({
      id: map.id,
      name: map.name,
      elementCount: map.elements?.elements?.length || 0,
      createdAt: map.createdAt,
      updatedAt: map.updatedAt,
    }));

    // Sort by most recently updated
    return summaries.sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }

  async getMap(id: string): Promise<MindMapData | null> {
    const maps = this.getRawMaps();
    const map = maps[id] || null;
    return map;
  }

  async createMap(input: CreateMapInput): Promise<MindMapData> {
    const maps = this.getRawMaps();
    const id = `map_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    const defaultElements: MindMapSceneData = input.elements || {
      elements: [],
      canvasState: {
        zoom: 1,
        panOffset: { x: 0, y: 0 },
        tool: 'neuron',
        color: '#3b82f6',
        strokeWidth: 3.5,
        showFill: false,
        savedColors: [],
        autoScrollEnabled: true,
      },
      appState: {},
      metadata: {
        id,
        name: input.name,
        createdAt: now,
        updatedAt: now,
      },
    };

    const newMap: MindMapData = {
      id,
      name: input.name.trim() || 'Untitled Mind Map',
      elements: defaultElements,
      createdAt: now,
      updatedAt: now,
    };

    maps[id] = newMap;
    this.saveRawMaps(maps);
    return newMap;
  }

  async updateMap(id: string, updates: UpdateMapInput): Promise<MindMapData> {
    const maps = this.getRawMaps();
    const existing = maps[id];

    if (!existing) {
      throw new Error(`Mind map with id "${id}" not found.`);
    }

    const now = new Date().toISOString();
    const updatedMap: MindMapData = {
      ...existing,
      name: updates.name !== undefined ? updates.name.trim() : existing.name,
      elements: updates.elements !== undefined ? updates.elements : existing.elements,
      updatedAt: now,
    };

    maps[id] = updatedMap;
    this.saveRawMaps(maps);
    return updatedMap;
  }

  async deleteMap(id: string): Promise<boolean> {
    const maps = this.getRawMaps();
    if (!maps[id]) return false;

    delete maps[id];
    this.saveRawMaps(maps);
    return true;
  }

  async duplicateMap(id: string): Promise<MindMapData> {
    const maps = this.getRawMaps();
    const source = maps[id];

    if (!source) {
      throw new Error(`Mind map with id "${id}" not found.`);
    }

    const newId = `map_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    const duplicatedMap: MindMapData = {
      id: newId,
      name: `${source.name} (Copy)`,
      elements: JSON.parse(JSON.stringify(source.elements)),
      createdAt: now,
      updatedAt: now,
    };

    maps[newId] = duplicatedMap;
    this.saveRawMaps(maps);
    return duplicatedMap;
  }
}

export const localStorageAdapter = new LocalStorageAdapter();
