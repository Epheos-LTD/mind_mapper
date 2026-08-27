export type MindMapElementType = 'neuron' | 'path' | 'connection' | 'pen';

export type CanvasTool = 'neuron' | 'pen';

export type ArrowheadType = 'arrow' | 'dot' | 'square' | null;

export interface ElementBinding {
  elementId: string;
  focus: number; // Attachment point angle / index on target element
  gap: number; // Distance from element edge
  fixedPoint?: { x: number; y: number }; // Optional fixed connection point
}

export interface AnimationState {
  isAnimating: boolean;
  animationType: 'entrance' | 'hover' | 'selection' | 'shape-change' | null;
  animationStart: number;
  animationDuration: number;
  scale: number;
  opacity: number;
  x?: number; // Position offset for entrance animation
  y?: number; // Position offset for entrance animation
  rotation?: number; // Rotation for shape-change animation
  glow?: number; // Glow intensity for selection animation
}

export interface MindMapElement {
  id: string;
  type: MindMapElementType;
  x: number;
  y: number;
  color: string;
  strokeWidth: number;
  width?: number;
  height?: number;
  points?: { x: number; y: number }[];
  text?: string;
  fillColor?: string;
  connectedTo?: string[];
  order?: number;
  level?: number;
  createdAt?: string | Date;
  updatedAt?: string | Date;
  // Animation state
  animationState?: AnimationState;
  // Enhanced connection properties
  startArrowhead?: ArrowheadType;
  endArrowhead?: ArrowheadType;
  startBinding?: ElementBinding;
  endBinding?: ElementBinding;
}

export interface MindMapCanvasState {
  zoom: number;
  panOffset: { x: number; y: number };
  selectedElementId?: string;
  selectedConnectionId?: string;
  selectedPenId?: string;
  color: string;
  strokeWidth: number;
  fillColor?: string;
  showFill: boolean;
  tool: CanvasTool;
  savedColors?: string[];
  autoScrollEnabled?: boolean;
}

export interface AppState {
  theme?: 'light' | 'dark' | 'system';
  isAutosaveEnabled?: boolean;
  autoSaveInterval?: number;
  gridSize?: number;
  snapToGrid?: boolean;
  showGrid?: boolean;
  lastSaved?: string | Date;
  panOffset?: { x: number; y: number };
  savedColors?: string[];
  settings?: {
    autoSaveEnabled?: boolean;
    autoScrollEnabled?: boolean;
  };
  [key: string]: unknown;
}

export interface MindMapSceneData {
  elements: readonly MindMapElement[];
  canvasState: MindMapCanvasState;
  appState?: AppState;
  files?: Record<string, unknown>;
  metadata?: {
    id?: string;
    name?: string;
    createdAt?: string | Date;
    updatedAt?: string | Date;
  };
}

export interface MindMapData {
  id: string;
  name: string;
  elements: MindMapSceneData;
  createdAt: string;
  updatedAt: string;
}

export interface MindMapSummary {
  id: string;
  name: string;
  elementCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface MindMapperCanvasRef {
  getCanvasData: () => MindMapSceneData;
  updateScene: (data: MindMapSceneData) => void;
  addTextElement: (text: string, position?: { x: number; y: number }) => void;
  connectElements: (fromId: string, toId: string) => void;
  exportToJSON: () => string;
  exportToPNG: (options?: { background?: 'light' | 'dark' | 'transparent'; scale?: number }) => Promise<string | void>;
  importFromJSON: (json: string) => void;
  resetScene: () => void;
  resetZoom: () => void;
  resetPan: () => void;
  setColor: (color: string) => void;
  setStrokeWidth: (width: number) => void;
  setTool?: (tool: CanvasTool) => void;
}

export interface CanvasAPI {
  getCanvasData: () => MindMapSceneData;
  updateScene: (data: MindMapSceneData) => void;
  addTextElement: (text: string, position?: { x: number; y: number }) => void;
  connectElements: (fromId: string, toId: string) => void;
  exportToJSON: () => string;
  exportToPNG: (options?: { background?: 'light' | 'dark' | 'transparent'; scale?: number }) => Promise<string | void>;
  importFromJSON: (json: string) => void;
  resetScene: () => void;
  resetZoom: () => void;
  resetPan: () => void;
  setColor: (color: string) => void;
  setStrokeWidth: (width: number) => void;
  setTool?: (tool: CanvasTool) => void;
}

export interface AutosaveStatus {
  isSaving: boolean;
  lastSaved: Date;
  isError: boolean;
  errorMessage: string;
}

export type SceneChangeHandler = (
  elements: readonly MindMapElement[],
  appState?: AppState,
  files?: Record<string, unknown>
) => void;

export type TextSubmitHandler = (text: string, canvasAPI?: CanvasAPI) => void;

export interface Point {
  x: number;
  y: number;
}

export interface Waypoint {
  x: number;
  y: number;
}

export interface RouteResult {
  waypoints: Waypoint[];
  totalDistance: number;
  isObstructed: boolean;
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}
