import { MindMapElement, MindMapElementType, Point, AnimationState } from './types';

// Default element dimensions & thresholds
export const DEFAULT_ELEMENT_WIDTH = 100;
export const DEFAULT_ELEMENT_HEIGHT = 60;
export const DEFAULT_TOUCH_DISTANCE = 10;
export const MAX_ZOOM = 5;
export const MIN_ZOOM = 0.1;
export const DRAG_THRESHOLD = 3;
export const CLICK_THRESHOLD = 500;

export const MIN_NEURON_WIDTH = 100;
export const MIN_NEURON_HEIGHT = 60;

export interface SquircleParams {
  centerX: number;
  centerY: number;
  radiusX: number;
  radiusY: number;
  squircleFactor: number;
  segments?: number;
}

export interface WrappedTextResult {
  lines: string[];
  maxWidth: number;
  lineHeight: number;
  totalHeight: number;
}

// Initialize animation state for new elements
export const initializeAnimationState = (): AnimationState => ({
  isAnimating: true,
  animationType: 'entrance',
  animationStart: Date.now(),
  animationDuration: 250,
  scale: 0.85,
  opacity: 0,
  x: 0,
  y: 0,
});

export const createElement = (
  type: MindMapElementType,
  pos: Point,
  color: string,
  strokeWidth: number,
  showFill: boolean,
  fillColor?: string
): MindMapElement => {
  const safePos = pos && typeof pos.x === 'number' && typeof pos.y === 'number'
    ? pos
    : { x: 200, y: 200 };

  const element: MindMapElement = {
    id: Date.now().toString() + Math.random().toString(36).substring(2, 9),
    type,
    x: safePos.x,
    y: safePos.y,
    color,
    strokeWidth,
    fillColor: showFill ? fillColor : undefined,
    points: type === 'path' || type === 'connection' || type === 'pen' ? [safePos] : undefined,
  };

  if (type === 'neuron') {
    element.animationState = initializeAnimationState();
  }

  return element;
};

// Coordinate helpers
export const getMousePos = (
  e: React.MouseEvent<HTMLCanvasElement>,
  canvas: HTMLCanvasElement,
  zoom: number,
  panOffset: Point
): Point => {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left - panOffset.x) / zoom,
    y: (e.clientY - rect.top - panOffset.y) / zoom,
  };
};

export const getTouchPos = (
  e: React.TouchEvent<HTMLCanvasElement>,
  touchIndex: number = 0,
  canvas: HTMLCanvasElement,
  zoom: number,
  panOffset: Point
): Point => {
  const rect = canvas.getBoundingClientRect();
  const touch = e.touches[touchIndex];
  return {
    x: (touch.clientX - rect.left - panOffset.x) / zoom,
    y: (touch.clientY - rect.top - panOffset.y) / zoom,
  };
};

export const getTouchDistance = (e: React.TouchEvent<HTMLCanvasElement>): number => {
  if (e.touches.length < 2) return 0;
  const touch1 = e.touches[0];
  const touch2 = e.touches[1];
  const deltaX = touch2.clientX - touch1.clientX;
  const deltaY = touch2.clientY - touch1.clientY;
  return Math.sqrt(deltaX * deltaX + deltaY * deltaY);
};

export const getTouchCenter = (e: React.TouchEvent<HTMLCanvasElement>): Point => {
  if (e.touches.length < 2) return { x: 0, y: 0 };
  const touch1 = e.touches[0];
  const touch2 = e.touches[1];
  return {
    x: (touch1.clientX + touch2.clientX) / 2,
    y: (touch1.clientY + touch2.clientY) / 2,
  };
};

export const screenToCanvasCoords = (
  screenX: number,
  screenY: number,
  canvas: HTMLCanvasElement,
  zoom: number,
  panOffset: Point
): Point => {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (screenX - rect.left - panOffset.x) / zoom,
    y: (screenY - rect.top - panOffset.y) / zoom,
  };
};

// Squircle rendering calculations
export const isPointInSquircle = (point: Point, params: SquircleParams): boolean => {
  const { centerX, centerY, radiusX, radiusY, squircleFactor } = params;
  if (radiusX <= 0 || radiusY <= 0) return false;

  const dx = Math.abs(point.x - centerX) / radiusX;
  const dy = Math.abs(point.y - centerY) / radiusY;

  if (dx > 1 || dy > 1) return false;

  const n = 2 / Math.max(0.01, 1 - squircleFactor);
  const equation = Math.pow(dx, n) + Math.pow(dy, n);
  return equation <= 1;
};

export const drawSquircle = (ctx: CanvasRenderingContext2D, params: SquircleParams): void => {
  const { centerX, centerY, radiusX, radiusY, squircleFactor, segments = 64 } = params;
  ctx.beginPath();

  const n = 2 / Math.max(0.01, 1 - squircleFactor);
  const angleStep = (Math.PI * 2) / segments;

  for (let i = 0; i <= segments; i++) {
    const angle = i * angleStep;
    const cosAngle = Math.cos(angle);
    const sinAngle = Math.sin(angle);

    const x = centerX + radiusX * Math.sign(cosAngle) * Math.pow(Math.abs(cosAngle), 2 / n);
    const y = centerY + radiusY * Math.sign(sinAngle) * Math.pow(Math.abs(sinAngle), 2 / n);

    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }

  ctx.closePath();
};

export const getNeuronSquircleDimensions = (width: number, height: number): { width: number; height: number } => ({
  width: width / 2,
  height: height / 2,
});

export const calculateLineHeight = (fontSize: number): number => fontSize * 1.25;

export const wrapText = (text: string, maxWidth: number, fontSize: number): string[] => {
  if (typeof document === 'undefined') {
    return text.split('\n');
  }

  const tempCanvas = document.createElement('canvas');
  const tempCtx = tempCanvas.getContext('2d');
  if (!tempCtx) return text.split('\n');

  tempCtx.font = `bold ${fontSize}px 'Inter', system-ui, -apple-system, sans-serif`;

  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (let i = 0; i < paragraphs.length; i++) {
    const paragraph = paragraphs[i];
    if (!paragraph.trim() && (paragraphs.length > 1 || text.trim().length === 0)) {
      if (i > 0) lines.push('');
      continue;
    }

    if (!paragraph.trim()) {
      if (lines.length > 0) lines.push('');
      continue;
    }

    const paragraphMetrics = tempCtx.measureText(paragraph);
    if (paragraphMetrics.width <= maxWidth) {
      lines.push(paragraph);
      continue;
    }

    const words = paragraph.split(' ');
    let currentLine = '';

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      const metrics = tempCtx.measureText(testLine);

      if (metrics.width <= maxWidth || !currentLine) {
        currentLine = testLine;
      } else {
        if (currentLine) lines.push(currentLine);
        currentLine = word;
      }
    }

    if (currentLine) lines.push(currentLine);
  }

  return lines;
};

export const drawWrappedText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  fontSize: number
): void => {
  const lines = wrapText(text, maxWidth, fontSize);
  const lineHeight = calculateLineHeight(fontSize);

  if (lines.length === 0) return;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const totalHeight = lines.length * lineHeight;
  const startY = y - (totalHeight - lineHeight) / 2;

  lines.forEach((line, index) => {
    const lineY = startY + index * lineHeight;
    ctx.fillText(line, x, lineY);
  });
};

export const calculateNeuronDimensions = (text: string, fontSize: number, maxWidth?: number) => {
  const defaultMaxWidth = 340;
  let effectiveMaxWidth = maxWidth || defaultMaxWidth;
  const contentLength = text.trim().length;

  let lines = wrapText(text, effectiveMaxWidth - 40, fontSize);

  if (!maxWidth) {
    let targetLineCount = 5;
    if (contentLength > 120) targetLineCount = 3;
    else if (contentLength > 60) targetLineCount = 4;
    else if (contentLength > 30) targetLineCount = 4;

    const widthCap = 600;
    let adjustments = 0;
    while (lines.length > targetLineCount && effectiveMaxWidth < widthCap && adjustments < 10) {
      effectiveMaxWidth += 55;
      lines = wrapText(text, effectiveMaxWidth - 40, fontSize);
      adjustments++;
    }
  }

  const lineHeight = calculateLineHeight(fontSize);
  let maxLineWidth = 0;

  if (typeof document !== 'undefined') {
    const tempCanvas = document.createElement('canvas');
    const tempCtx = tempCanvas.getContext('2d');
    if (tempCtx) {
      tempCtx.font = `bold ${fontSize}px 'Inter', system-ui, -apple-system, sans-serif`;
      lines.forEach((line) => {
        const metrics = tempCtx.measureText(line);
        maxLineWidth = Math.max(maxLineWidth, metrics.width);
      });
    }
  } else {
    maxLineWidth = Math.max(...lines.map((l) => l.length * fontSize * 0.6), 50);
  }

  const basePaddingX = Math.max(30, Math.min(60, maxLineWidth * 0.38));
  const basePaddingY = Math.max(18, Math.min(34, fontSize * 0.6));

  let sizeMultiplier = 1;
  if (contentLength <= 5) sizeMultiplier = 2.8;
  else if (contentLength <= 10) sizeMultiplier = 2.3;
  else if (contentLength <= 20) sizeMultiplier = 1.8;
  else if (contentLength <= 50) sizeMultiplier = 1.4;
  else sizeMultiplier = 1.0;

  const paddingX = basePaddingX * sizeMultiplier;
  const paddingY = basePaddingY * sizeMultiplier;

  const widthWithMargin = maxLineWidth + paddingX * 2 + 14;
  const heightWithMargin = lines.length * lineHeight + paddingY * 2 + 15;

  return {
    width: Math.max(widthWithMargin, MIN_NEURON_WIDTH),
    height: Math.max(heightWithMargin, MIN_NEURON_HEIGHT),
    paddingX,
    paddingY,
    lines,
    lineHeight,
  };
};

export const getNeuronRenderMetrics = (element: MindMapElement) => {
  const text = element.text || '';
  const fontSize = Math.max(14, element.strokeWidth * 6);
  const baseDimensions = calculateNeuronDimensions(text, fontSize);
  const hasCustomWidth = typeof element.width === 'number';
  const hasCustomHeight = typeof element.height === 'number';

  if (!hasCustomWidth && !hasCustomHeight) {
    const textMaxWidth = Math.max(40, baseDimensions.width - baseDimensions.paddingX * 2);
    return {
      width: baseDimensions.width,
      height: baseDimensions.height,
      paddingX: baseDimensions.paddingX,
      paddingY: baseDimensions.paddingY,
      lines: baseDimensions.lines,
      lineHeight: baseDimensions.lineHeight,
      textMaxWidth,
      fontSize,
    };
  }

  const width = hasCustomWidth ? Math.max(element.width!, MIN_NEURON_WIDTH) : baseDimensions.width;
  const paddingX = Math.min(Math.max(20, width * 0.25), 100);
  const textMaxWidth = Math.max(40, width - paddingX * 2);
  const lineHeight = calculateLineHeight(fontSize);
  const lines = wrapText(text, textMaxWidth, fontSize);
  const contentHeight = lines.length * lineHeight;

  const height = hasCustomHeight ? Math.max(element.height!, MIN_NEURON_HEIGHT) : baseDimensions.height;
  const paddingY = Math.max(18, (height - contentHeight) / 2);

  return {
    width,
    height: Math.max(height, contentHeight + paddingY * 2),
    paddingX,
    paddingY,
    lines,
    lineHeight,
    textMaxWidth,
    fontSize,
  };
};

// Hit testing
export const isPointNearLineSegment = (
  point: Point,
  lineStart: Point,
  lineEnd: Point,
  tolerance: number
): boolean => {
  const dx = lineEnd.x - lineStart.x;
  const dy = lineEnd.y - lineStart.y;
  const length = Math.sqrt(dx * dx + dy * dy);

  if (length === 0) {
    return Math.sqrt(Math.pow(point.x - lineStart.x, 2) + Math.pow(point.y - lineStart.y, 2)) < tolerance;
  }

  const t = Math.max(
    0,
    Math.min(1, ((point.x - lineStart.x) * dx + (point.y - lineStart.y) * dy) / (length * length))
  );

  const closestX = lineStart.x + t * dx;
  const closestY = lineStart.y + t * dy;
  const distance = Math.sqrt(Math.pow(point.x - closestX, 2) + Math.pow(point.y - closestY, 2));

  return distance < tolerance;
};

export const isPointNearArrowheads = (pos: Point, element: MindMapElement): boolean => {
  if (element.type !== 'connection' || !element.points || element.points.length < 2) {
    return false;
  }

  const clickTolerance = 20;

  if (element.startArrowhead) {
    const startPoint = element.points[0];
    const distance = Math.sqrt(Math.pow(pos.x - startPoint.x, 2) + Math.pow(pos.y - startPoint.y, 2));
    if (distance < clickTolerance) return true;
  }

  if (element.endArrowhead) {
    const endPoint = element.points[element.points.length - 1];
    const distance = Math.sqrt(Math.pow(pos.x - endPoint.x, 2) + Math.pow(pos.y - endPoint.y, 2));
    if (distance < clickTolerance) return true;
  }

  return false;
};

export const isPointOnNeuronWithSquircle = (pos: Point, element: MindMapElement): boolean => {
  const { width, height } = getNeuronRenderMetrics(element);
  const dimensions = getNeuronSquircleDimensions(width, height);

  return isPointInSquircle(pos, {
    centerX: element.x,
    centerY: element.y,
    radiusX: dimensions.width,
    radiusY: dimensions.height,
    squircleFactor: 0.1,
  });
};

export const isPointOnElement = (pos: Point, element: MindMapElement): boolean => {
  switch (element.type) {
    case 'neuron':
      return isPointOnNeuronWithSquircle(pos, element);

    case 'path':
    case 'pen':
      if (element.points && element.points.length > 0) {
        const nearPoint = element.points.some(
          (point) => Math.sqrt(Math.pow(pos.x - point.x, 2) + Math.pow(pos.y - point.y, 2)) < 25
        );
        const nearLine = element.points.slice(1).some((point, index) => {
          const prevPoint = element.points![index];
          return isPointNearLineSegment(pos, prevPoint, point, 14);
        });
        return nearPoint || nearLine;
      }
      return false;

    case 'connection':
      if (element.points && element.points.length >= 2) {
        const startPoint = element.points[0];
        const endPoint = element.points[element.points.length - 1];
        const nearLine = isPointNearLineSegment(pos, startPoint, endPoint, 14);
        const nearArrowheads = isPointNearArrowheads(pos, element);
        return nearLine || nearArrowheads;
      }
      return false;

    default:
      return false;
  }
};

// Boundary intersections for synaptic connections
export const calculateBoundaryIntersections = (
  fromId: string,
  toId: string,
  elements: MindMapElement[],
  strokeWidth: number = 3.5
): { start: Point; end: Point } | null => {
  const fromElement = elements.find((el) => el.id === fromId);
  const toElement = elements.find((el) => el.id === toId);

  if (!fromElement || !toElement) return null;

  const fromMetrics = getNeuronRenderMetrics(fromElement);
  const toMetrics = getNeuronRenderMetrics(toElement);

  const fromSquircle = getNeuronSquircleDimensions(fromMetrics.width, fromMetrics.height);
  const toSquircle = getNeuronSquircleDimensions(toMetrics.width, toMetrics.height);

  const dx = toElement.x - fromElement.x;
  const dy = toElement.y - fromElement.y;
  const distance = Math.sqrt(dx * dx + dy * dy);

  if (distance === 0) return null;

  const dirX = dx / distance;
  const dirY = dy / distance;

  const fromRadius = (fromSquircle.width + fromSquircle.height) / 2;
  const toRadius = (toSquircle.width + toSquircle.height) / 2;

  const arrowSpacing = strokeWidth * 6;
  const effectiveFromRadius = fromRadius + arrowSpacing;
  const effectiveToRadius = toRadius + arrowSpacing;

  const minDistance = effectiveFromRadius + effectiveToRadius;

  if (distance < minDistance) {
    const midX = (fromElement.x + toElement.x) / 2;
    const midY = (fromElement.y + toElement.y) / 2;

    return {
      start: {
        x: midX - dirX * (minDistance / 2),
        y: midY - dirY * (minDistance / 2),
      },
      end: {
        x: midX + dirX * (minDistance / 2),
        y: midY + dirY * (minDistance / 2),
      },
    };
  }

  return {
    start: {
      x: fromElement.x + dirX * effectiveFromRadius,
      y: fromElement.y + dirY * effectiveFromRadius,
    },
    end: {
      x: toElement.x - dirX * effectiveToRadius,
      y: toElement.y - dirY * effectiveToRadius,
    },
  };
};

export const createConnection = (
  fromId: string,
  toId: string,
  elements: MindMapElement[],
  color: string,
  strokeWidth: number
): MindMapElement | null => {
  const intersectionPoints = calculateBoundaryIntersections(fromId, toId, elements, strokeWidth);
  if (!intersectionPoints) return null;

  return {
    id: Date.now().toString() + Math.random().toString(36).substring(2, 9),
    type: 'connection',
    x: intersectionPoints.start.x,
    y: intersectionPoints.start.y,
    color,
    strokeWidth,
    points: [intersectionPoints.start, intersectionPoints.end],
    startArrowhead: null,
    endArrowhead: 'arrow',
    startBinding: { elementId: fromId, focus: 0.5, gap: 0 },
    endBinding: { elementId: toId, focus: 0.5, gap: 0 },
    animationState: initializeAnimationState(),
  };
};

export const updateConnectedToArrays = (
  fromId: string,
  toId: string,
  elements: MindMapElement[]
): MindMapElement[] => {
  return elements.map((element) => {
    if (element.type === 'neuron') {
      if (element.id === fromId) {
        const connectedTo = element.connectedTo || [];
        if (!connectedTo.includes(toId)) {
          return { ...element, connectedTo: [...connectedTo, toId] };
        }
      } else if (element.id === toId) {
        const connectedTo = element.connectedTo || [];
        if (!connectedTo.includes(fromId)) {
          return { ...element, connectedTo: [...connectedTo, fromId] };
        }
      }
    }
    return element;
  });
};

export const removeConnectionFromArrays = (
  fromId: string,
  toId: string,
  elements: MindMapElement[]
): MindMapElement[] => {
  return elements.map((element) => {
    if (element.type === 'neuron') {
      if (element.id === fromId) {
        const connectedTo = element.connectedTo || [];
        return { ...element, connectedTo: connectedTo.filter((id) => id !== toId) };
      } else if (element.id === toId) {
        const connectedTo = element.connectedTo || [];
        return { ...element, connectedTo: connectedTo.filter((id) => id !== fromId) };
      }
    }
    return element;
  });
};

export const findConnectedNeurons = (neuronId: string, elements: MindMapElement[]): string[] => {
  const visited = new Set<string>();
  const connectedNeurons: string[] = [];

  const traverse = (currentId: string) => {
    if (visited.has(currentId)) return;
    visited.add(currentId);
    connectedNeurons.push(currentId);

    const neuron = elements.find((el) => el.id === currentId && el.type === 'neuron');
    if (!neuron || !neuron.connectedTo) return;

    for (const connectedId of neuron.connectedTo) {
      traverse(connectedId);
    }
  };

  traverse(neuronId);
  return connectedNeurons;
};

export const updateConnectionPoints = (
  elements: MindMapElement[],
  movingNeuronIds: Set<string>
): MindMapElement[] => {
  return elements.map((element) => {
    if (element.type === 'connection' && element.startBinding && element.endBinding) {
      const startNeuronId = element.startBinding.elementId;
      const endNeuronId = element.endBinding.elementId;

      if (movingNeuronIds.has(startNeuronId) || movingNeuronIds.has(endNeuronId)) {
        const intersectionPoints = calculateBoundaryIntersections(
          startNeuronId,
          endNeuronId,
          elements,
          element.strokeWidth
        );
        if (intersectionPoints) {
          return {
            ...element,
            x: intersectionPoints.start.x,
            y: intersectionPoints.start.y,
            points: [intersectionPoints.start, intersectionPoints.end],
            updatedAt: new Date(),
          };
        }
      }
    }
    return element;
  });
};

// Zoom & Pan math
export const calculateNewZoom = (currentZoom: number, delta: number): number => {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, currentZoom * delta));
};

export const calculatePanOffset = (
  mouseX: number,
  mouseY: number,
  worldX: number,
  worldY: number,
  newZoom: number
): Point => {
  return {
    x: mouseX - worldX * newZoom,
    y: mouseY - worldY * newZoom,
  };
};

// Animations
export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);
export const easeInOutQuad = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export const getAnimationProgress = (animationStart: number, animationDuration: number): number => {
  const elapsed = Date.now() - animationStart;
  return Math.min(elapsed / animationDuration, 1);
};

export const updateAnimationState = (element: MindMapElement): MindMapElement => {
  if (!element.animationState?.isAnimating) return element;

  const progress = getAnimationProgress(
    element.animationState.animationStart,
    element.animationState.animationDuration
  );

  if (progress >= 1) {
    return {
      ...element,
      animationState: {
        isAnimating: false,
        animationType: null,
        animationStart: 0,
        animationDuration: 0,
        scale: 1,
        opacity: 1,
        x: 0,
        y: 0,
      },
    };
  }

  const eased = easeOutCubic(progress);
  return {
    ...element,
    animationState: {
      ...element.animationState,
      scale: 0.85 + eased * 0.15,
      opacity: eased,
    },
  };
};

export const getRenderTransform = (
  element: MindMapElement
): { scale: number; opacity: number; offsetX: number; offsetY: number } => {
  if (!element.animationState?.isAnimating) {
    return { scale: 1, opacity: 1, offsetX: 0, offsetY: 0 };
  }
  return {
    scale: element.animationState.scale || 1,
    opacity: element.animationState.opacity ?? 1,
    offsetX: element.animationState.x || 0,
    offsetY: element.animationState.y || 0,
  };
};

export const applyAnimationTransform = (
  ctx: CanvasRenderingContext2D,
  element: MindMapElement,
  transform: { scale: number; opacity: number; offsetX: number; offsetY: number }
) => {
  ctx.save();
  ctx.globalAlpha = transform.opacity;
  ctx.translate(element.x + transform.offsetX, element.y + transform.offsetY);
  ctx.scale(transform.scale, transform.scale);
  ctx.translate(-element.x, -element.y);
};

export const restoreAnimationTransform = (ctx: CanvasRenderingContext2D) => {
  ctx.restore();
};

// Theme-aware color adjustment
export const getThemeAwareColor = (color: string, theme: 'light' | 'dark' | 'system'): string => {
  if (theme === 'light') return color;

  const hexColor = color.toLowerCase();
  if (hexColor === '#000000' || hexColor === '#000' || hexColor === 'black') {
    return '#ffffff';
  }
  if (hexColor === '#ffffff' || hexColor === '#fff' || hexColor === 'white') {
    return '#e2e8f0';
  }

  return color;
};
