import { MindMapSceneData, MindMapElement } from '../canvas/types';

export interface ParseResult {
  success: boolean;
  data?: MindMapSceneData;
  name?: string;
  error?: string;
}

export function parseMindMapJSON(jsonString: string): ParseResult {
  try {
    const parsed = JSON.parse(jsonString);

    if (!parsed || typeof parsed !== 'object') {
      return { success: false, error: 'Invalid JSON format. Expected an object.' };
    }

    // Support both direct scene data format and wrapped payload format
    let rawElements: any[] = [];
    let canvasState = parsed.canvasState || {};
    let appState = parsed.appState || {};
    let name = parsed.name || 'Imported Mind Map';

    if (Array.isArray(parsed.elements)) {
      rawElements = parsed.elements;
    } else if (parsed.elements && Array.isArray(parsed.elements.elements)) {
      rawElements = parsed.elements.elements;
      if (parsed.elements.canvasState) canvasState = parsed.elements.canvasState;
      if (parsed.elements.appState) appState = parsed.elements.appState;
    }

    // Validate and sanitize elements
    const validElements: MindMapElement[] = rawElements.map((item, idx) => {
      const id = item.id || `imported_${Date.now()}_${idx}`;
      const type = item.type || 'neuron';
      const x = typeof item.x === 'number' ? item.x : 200;
      const y = typeof item.y === 'number' ? item.y : 200;
      const color = item.color || '#000000';
      const strokeWidth = typeof item.strokeWidth === 'number' ? item.strokeWidth : 3.5;

      return {
        id,
        type,
        x,
        y,
        color,
        strokeWidth,
        width: item.width,
        height: item.height,
        points: Array.isArray(item.points) ? item.points : undefined,
        text: item.text || '',
        fillColor: item.fillColor,
        connectedTo: Array.isArray(item.connectedTo) ? item.connectedTo : [],
        startArrowhead: item.startArrowhead,
        endArrowhead: item.endArrowhead,
        startBinding: item.startBinding,
        endBinding: item.endBinding,
      };
    });

    const sceneData: MindMapSceneData = {
      elements: validElements,
      canvasState: {
        zoom: canvasState.zoom || 1,
        panOffset: canvasState.panOffset || { x: 0, y: 0 },
        tool: 'neuron',
        color: canvasState.color || '#000000',
        strokeWidth: canvasState.strokeWidth || 3.5,
        showFill: !!canvasState.showFill,
        fillColor: canvasState.fillColor,
        savedColors: Array.isArray(canvasState.savedColors) ? canvasState.savedColors : [],
        autoScrollEnabled: canvasState.autoScrollEnabled ?? true,
      },
      appState,
      metadata: {
        name,
        createdAt: parsed.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    };

    return {
      success: true,
      data: sceneData,
      name,
    };
  } catch (err: any) {
    return {
      success: false,
      error: `Failed to parse mind map file: ${err.message || 'Unknown JSON error'}`,
    };
  }
}
