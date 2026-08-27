import { MindMapData, MindMapSummary, MindMapSceneData } from '../canvas/types';

export interface CreateMapInput {
  name: string;
  elements?: MindMapSceneData;
}

export interface UpdateMapInput {
  name?: string;
  elements?: MindMapSceneData;
}

export interface MindMapStorage {
  listMaps(): Promise<MindMapSummary[]>;
  getMap(id: string): Promise<MindMapData | null>;
  createMap(input: CreateMapInput): Promise<MindMapData>;
  updateMap(id: string, updates: UpdateMapInput): Promise<MindMapData>;
  deleteMap(id: string): Promise<boolean>;
  duplicateMap(id: string): Promise<MindMapData>;
}
