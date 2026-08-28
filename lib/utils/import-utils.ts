import { MindMapSceneData, MindMapElement, MindMapElementType, ArrowheadType, ElementBinding, Point } from '../canvas/types';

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

    const parsedObj = parsed as Record<string, unknown>;

    // Support both direct scene data format and wrapped payload format
    let rawElements: Array<Record<string, unknown>> = [];
    let canvasStateObj: Record<string, unknown> = {};
    let appStateObj: Record<string, unknown> = {};
    const name = typeof parsedObj.name === 'string' && parsedObj.name.trim() ? parsedObj.name : 'Imported Mind Map';

    if (Array.isArray(parsedObj.elements)) {
      rawElements = parsedObj.elements.filter((item): item is Record<string, unknown> => item !== null && typeof item === 'object');
      if (parsedObj.canvasState && typeof parsedObj.canvasState === 'object') {
        canvasStateObj = parsedObj.canvasState as Record<string, unknown>;
      }
      if (parsedObj.appState && typeof parsedObj.appState === 'object') {
        appStateObj = parsedObj.appState as Record<string, unknown>;
      }
    } else if (parsedObj.elements && typeof parsedObj.elements === 'object') {
      const nested = parsedObj.elements as Record<string, unknown>;
      if (Array.isArray(nested.elements)) {
        rawElements = nested.elements.filter((item): item is Record<string, unknown> => item !== null && typeof item === 'object');
      }
      if (nested.canvasState && typeof nested.canvasState === 'object') {
        canvasStateObj = nested.canvasState as Record<string, unknown>;
      }
      if (nested.appState && typeof nested.appState === 'object') {
        appStateObj = nested.appState as Record<string, unknown>;
      }
    }

    // Validate and sanitize elements
    const validElements: MindMapElement[] = rawElements.map((item, idx) => {
      const id = typeof item.id === 'string' ? item.id : `imported_${Date.now()}_${idx}`;
      const type: MindMapElementType = (item.type === 'neuron' || item.type === 'path' || item.type === 'connection' || item.type === 'pen') ? item.type : 'neuron';
      const x = typeof item.x === 'number' ? item.x : 200;
      const y = typeof item.y === 'number' ? item.y : 200;
      const color = typeof item.color === 'string' ? item.color : '#000000';
      const strokeWidth = typeof item.strokeWidth === 'number' ? item.strokeWidth : 3.5;
      const width = typeof item.width === 'number' ? item.width : undefined;
      const height = typeof item.height === 'number' ? item.height : undefined;
      const points: Point[] | undefined = Array.isArray(item.points)
        ? item.points.filter((pt): pt is Point => pt !== null && typeof pt === 'object' && typeof (pt as Record<string, unknown>).x === 'number' && typeof (pt as Record<string, unknown>).y === 'number')
        : undefined;
      const text = typeof item.text === 'string' ? item.text : '';
      const fillColor = typeof item.fillColor === 'string' ? item.fillColor : undefined;
      const connectedTo: string[] = Array.isArray(item.connectedTo)
        ? item.connectedTo.filter((c): c is string => typeof c === 'string')
        : [];
      const startArrowhead: ArrowheadType = (item.startArrowhead === 'arrow' || item.startArrowhead === 'dot' || item.startArrowhead === 'square') ? item.startArrowhead : null;
      const endArrowhead: ArrowheadType = (item.endArrowhead === 'arrow' || item.endArrowhead === 'dot' || item.endArrowhead === 'square') ? item.endArrowhead : null;
      const startBinding = (item.startBinding && typeof item.startBinding === 'object') ? item.startBinding as unknown as ElementBinding : undefined;
      const endBinding = (item.endBinding && typeof item.endBinding === 'object') ? item.endBinding as unknown as ElementBinding : undefined;

      return {
        id,
        type,
        x,
        y,
        color,
        strokeWidth,
        width,
        height,
        points,
        text,
        fillColor,
        connectedTo,
        startArrowhead,
        endArrowhead,
        startBinding,
        endBinding,
      };
    });

    const panOffsetRaw = canvasStateObj.panOffset as Record<string, unknown> | undefined;
    const panOffset: Point = {
      x: typeof panOffsetRaw?.x === 'number' ? panOffsetRaw.x : 0,
      y: typeof panOffsetRaw?.y === 'number' ? panOffsetRaw.y : 0,
    };

    const savedColors: string[] = Array.isArray(canvasStateObj.savedColors)
      ? canvasStateObj.savedColors.filter((c): c is string => typeof c === 'string')
      : [];

    const sceneData: MindMapSceneData = {
      elements: validElements,
      canvasState: {
        zoom: typeof canvasStateObj.zoom === 'number' ? canvasStateObj.zoom : 1,
        panOffset,
        tool: 'neuron',
        color: typeof canvasStateObj.color === 'string' ? canvasStateObj.color : '#000000',
        strokeWidth: typeof canvasStateObj.strokeWidth === 'number' ? canvasStateObj.strokeWidth : 3.5,
        showFill: Boolean(canvasStateObj.showFill),
        fillColor: typeof canvasStateObj.fillColor === 'string' ? canvasStateObj.fillColor : undefined,
        savedColors,
        autoScrollEnabled: typeof canvasStateObj.autoScrollEnabled === 'boolean' ? canvasStateObj.autoScrollEnabled : true,
      },
      appState: appStateObj,
      metadata: {
        name,
        createdAt: typeof parsedObj.createdAt === 'string' ? parsedObj.createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    };

    return {
      success: true,
      data: sceneData,
      name,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown JSON error';
    return {
      success: false,
      error: `Failed to parse mind map file: ${message}`,
    };
  }
}
