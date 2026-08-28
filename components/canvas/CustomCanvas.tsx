'use client';

import {
  useRef,
  useState,
  useCallback,
  useEffect,
  useImperativeHandle,
  type ForwardedRef,
  type RefObject,
  MouseEvent,
  ChangeEvent,
  WheelEvent,
} from 'react';
import {
  MindMapElement,
  MindMapCanvasState,
  CanvasAPI,
  CanvasTool,
  AutosaveStatus,
  Point,
  MindMapSceneData,
} from '@/lib/canvas/types';
import { drawEnhancedArrow } from '@/lib/canvas/arrow-utils';
import { CanvasToolbar } from './CanvasToolbar';
import { FloatingTextInput } from './FloatingTextInput';
import { EditNeuronInput } from './EditNeuronInput';
import { BottomControlPanel } from './BottomControlPanel';
import {
  HistoryManager,
  CreateElementCommand,
  DeleteConnectionCommand,
  DeleteNeuronCommand,
  DeleteElementCommand,
  UpdateElementCommand,
  DragElementsCommand,
  ClearAllCommand,
} from '@/lib/canvas/history-manager';
import {
  DRAG_THRESHOLD,
  createElement,
  getMousePos,
  isPointOnElement,
  createConnection as createConnectionUtil,
  updateConnectedToArrays,
  findConnectedNeurons,
  calculatePanOffset,
  updateAnimationState,
  getRenderTransform,
  applyAnimationTransform,
  restoreAnimationTransform,
  updateConnectionPoints,
  drawWrappedText,
  drawSquircle,
  getNeuronSquircleDimensions,
  getNeuronRenderMetrics,
  getThemeAwareColor,
  initializeAnimationState,
} from '@/lib/canvas/canvas-utils';
import { exportMindMapToJSON, exportMindMapToPNG } from '@/lib/utils/export-utils';
import { parseMindMapJSON } from '@/lib/utils/import-utils';
import { cn } from '@/lib/utils/cn';

interface CustomCanvasProps {
  apiRef?: ForwardedRef<CanvasAPI> | RefObject<CanvasAPI | null> | null;
  onSceneChange?: (elements: readonly MindMapElement[], canvasState: MindMapCanvasState) => void;
  theme?: 'light' | 'dark' | 'system';
  className?: string;
  initialData?: {
    elements?: readonly MindMapElement[];
    canvasState?: Partial<MindMapCanvasState>;
  };
  onBack?: () => void;
  mindMapName?: string;
  autosaveStatus?: AutosaveStatus;
  onManualSave?: () => void;
}

export default function CustomCanvas({
  apiRef,
  onSceneChange,
  theme = 'light',
  className,
  initialData,
  onBack,
  mindMapName = 'Untitled Mind Map',
  autosaveStatus,
  onManualSave,
}: CustomCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const historyManagerRef = useRef<HistoryManager>(new HistoryManager());
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const updateHistoryState = useCallback(() => {
    setCanUndo(historyManagerRef.current.canUndo());
    setCanRedo(historyManagerRef.current.canRedo());
  }, []);

  // Main canvas state
  const [canvasState, setCanvasState] = useState<MindMapCanvasState>({
    zoom: initialData?.canvasState?.zoom || 1,
    panOffset: initialData?.canvasState?.panOffset || { x: 0, y: 0 },
    tool: initialData?.canvasState?.tool || 'neuron',
    color: initialData?.canvasState?.color || '#3b82f6',
    strokeWidth: initialData?.canvasState?.strokeWidth || 3.5,
    showFill: initialData?.canvasState?.showFill || false,
    savedColors: initialData?.canvasState?.savedColors || ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ec4899'],
    autoScrollEnabled: true,
  });

  const [elements, setElements] = useState<MindMapElement[]>(() =>
    initialData?.elements ? [...initialData.elements] : []
  );

  // Interaction tracking state
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [selectedConnectionId, setSelectedConnectionId] = useState<string | null>(null);
  const [selectedPenId, setSelectedPenId] = useState<string | null>(null);

  const [isConnectionMode, setIsConnectionMode] = useState(false);
  const [connectionFrom, setConnectionFrom] = useState<string | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [isDrawingPen, setIsDrawingPen] = useState(false);

  const [dragStartPos, setDragStartPos] = useState<Point>({ x: 0, y: 0 });
  const [mousePos, setMousePos] = useState<Point>({ x: 0, y: 0 });
  const [clearConfirmation, setClearConfirmation] = useState(false);

  // Floating text / inline editing state
  const [floatingInput, setFloatingInput] = useState<{
    visible: boolean;
    position: Point;
    value: string;
  }>({
    visible: false,
    position: { x: 0, y: 0 },
    value: '',
  });

  const [editingNeuron, setEditingNeuron] = useState<{
    elementId: string;
    value: string;
  } | null>(null);

  const dragElementsRef = useRef<Map<string, MindMapElement>>(new Map());

  // Notify parent of scene changes
  const notifySceneChange = useCallback(
    (newElements: readonly MindMapElement[], newCanvasState: MindMapCanvasState) => {
      if (onSceneChange) {
        onSceneChange(newElements, newCanvasState);
      }
    },
    [onSceneChange]
  );

  // History state setters
  const setElementsWithHistory = useCallback(
    (newElements: MindMapElement[]) => {
      setElements(newElements);
      notifySceneChange(newElements, canvasState);
      updateHistoryState();
    },
    [canvasState, notifySceneChange, updateHistoryState]
  );

  // Reset Canvas Zoom & Pan to Fit Content
  const resetToFitContent = useCallback(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const currentElements = elements;

    if (currentElements.length === 0) {
      setCanvasState((prev) => ({
        ...prev,
        zoom: 1,
        panOffset: { x: 0, y: 0 },
      }));
      return;
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    currentElements.forEach((el) => {
      if (el.type === 'neuron') {
        const metrics = getNeuronRenderMetrics(el);
        minX = Math.min(minX, el.x - metrics.width / 2);
        minY = Math.min(minY, el.y - metrics.height / 2);
        maxX = Math.max(maxX, el.x + metrics.width / 2);
        maxY = Math.max(maxY, el.y + metrics.height / 2);
      } else if (el.points && el.points.length > 0) {
        el.points.forEach((pt) => {
          minX = Math.min(minX, pt.x);
          minY = Math.min(minY, pt.y);
          maxX = Math.max(maxX, pt.x);
          maxY = Math.max(maxY, pt.y);
        });
      }
    });

    const padding = 80;
    const contentWidth = Math.max(200, maxX - minX + padding * 2);
    const contentHeight = Math.max(150, maxY - minY + padding * 2);

    const scaleX = canvas.width / contentWidth;
    const scaleY = canvas.height / contentHeight;
    const newZoom = Math.min(1.5, Math.max(0.2, Math.min(scaleX, scaleY)));

    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    const newPanOffset = {
      x: canvas.width / 2 - centerX * newZoom,
      y: canvas.height / 2 - centerY * newZoom,
    };

    setCanvasState((prev) => ({
      ...prev,
      zoom: newZoom,
      panOffset: newPanOffset,
    }));
  }, [elements]);

  // Expose API via ref
  const getCanvasData = useCallback((): MindMapSceneData => {
    return {
      elements,
      canvasState,
      metadata: {
        name: mindMapName,
        updatedAt: new Date(),
      },
    };
  }, [elements, canvasState, mindMapName]);

  const updateScene = useCallback((data: MindMapSceneData) => {
    if (data.elements) {
      setElements([...data.elements]);
    }
    if (data.canvasState) {
      setCanvasState((prev) => ({ ...prev, ...data.canvasState }));
    }
  }, []);

  const addTextElement = useCallback(
    (text: string, position?: Point) => {
      const pos = position || { x: 400, y: 300 };
      const newNeuron = createElement(
        'neuron',
        pos,
        canvasState.color,
        canvasState.strokeWidth,
        canvasState.showFill
      );
      newNeuron.text = text;

      const command = new CreateElementCommand(elements, setElementsWithHistory, newNeuron);
      historyManagerRef.current.execute(command);
    },
    [canvasState, elements, setElementsWithHistory]
  );

  const connectElements = useCallback(
    (fromId: string, toId: string) => {
      if (fromId === toId) return;
      const newConnection = createConnectionUtil(
        fromId,
        toId,
        elements,
        canvasState.color,
        canvasState.strokeWidth
      );
      if (newConnection) {
        const updatedElements = updateConnectedToArrays(fromId, toId, elements);
        const command = new CreateElementCommand(updatedElements, setElementsWithHistory, newConnection);
        historyManagerRef.current.execute(command);
      }
    },
    [canvasState, elements, setElementsWithHistory]
  );

  const handleExportJSON = useCallback((): string => {
    const data = getCanvasData();
    exportMindMapToJSON(data, mindMapName);
    return JSON.stringify(data);
  }, [getCanvasData, mindMapName]);

  const handleExportPNG = useCallback(
    async (options?: { background?: 'light' | 'dark' | 'transparent'; scale?: number }): Promise<string | void> => {
      return await exportMindMapToPNG(getCanvasData(), mindMapName, options);
    },
    [getCanvasData, mindMapName]
  );

  const handleImportJSON = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        const result = parseMindMapJSON(content);
        if (result.success && result.data) {
          updateScene(result.data);
          historyManagerRef.current.clear();
          resetToFitContent();
        } else {
          alert(result.error || 'Failed to import mind map');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    },
    [updateScene, resetToFitContent]
  );

  useImperativeHandle(
    apiRef,
    () => ({
      getCanvasData,
      updateScene,
      addTextElement,
      connectElements,
      exportToJSON: handleExportJSON,
      exportToPNG: handleExportPNG,
      importFromJSON: (json: string) => {
        const res = parseMindMapJSON(json);
        if (res.success && res.data) updateScene(res.data);
      },
      resetScene: () => {
        setElements([]);
        historyManagerRef.current.clear();
        updateHistoryState();
      },
      resetZoom: () => setCanvasState((prev) => ({ ...prev, zoom: 1 })),
      resetPan: () => resetToFitContent(),
      setColor: (color: string) => setCanvasState((prev) => ({ ...prev, color })),
      setStrokeWidth: (width: number) => setCanvasState((prev) => ({ ...prev, strokeWidth: width })),
      setTool: (tool: CanvasTool) => setCanvasState((prev) => ({ ...prev, tool })),
    }),
    [
      getCanvasData,
      updateScene,
      addTextElement,
      connectElements,
      handleExportJSON,
      handleExportPNG,
      resetToFitContent,
      updateHistoryState,
    ]
  );

  // Main Canvas Rendering Loop
  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle high-DPI displays
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.parentElement?.clientWidth || window.innerWidth;
    const height = canvas.parentElement?.clientHeight || window.innerHeight;

    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // Clear background
    ctx.clearRect(0, 0, width, height);

    // Canvas transformations
    ctx.translate(canvasState.panOffset.x, canvasState.panOffset.y);
    ctx.scale(canvasState.zoom, canvasState.zoom);

    const renderTheme = theme === 'system'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
      : theme;

    // 1. Draw subtle background dot grid
    const dotSpacing = 30;
    const startX = Math.floor(-canvasState.panOffset.x / canvasState.zoom / dotSpacing) * dotSpacing - dotSpacing;
    const startY = Math.floor(-canvasState.panOffset.y / canvasState.zoom / dotSpacing) * dotSpacing - dotSpacing;
    const endX = startX + width / canvasState.zoom + dotSpacing * 2;
    const endY = startY + height / canvasState.zoom + dotSpacing * 2;

    ctx.fillStyle = renderTheme === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';
    for (let x = startX; x < endX; x += dotSpacing) {
      for (let y = startY; y < endY; y += dotSpacing) {
        ctx.beginPath();
        ctx.arc(x, y, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Draw Connections
    elements.forEach((el) => {
      if (el.type === 'connection' && el.points && el.points.length >= 2) {
        const isSelected = selectedConnectionId === el.id || selectedElementId === el.id;
        const color = isSelected ? '#3b82f6' : getThemeAwareColor(el.color, renderTheme);

        ctx.strokeStyle = color;
        ctx.lineWidth = isSelected ? (el.strokeWidth || 3.5) + 1.5 : (el.strokeWidth || 3.5);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        ctx.beginPath();
        ctx.moveTo(el.points[0].x, el.points[0].y);
        for (let i = 1; i < el.points.length; i++) {
          ctx.lineTo(el.points[i].x, el.points[i].y);
        }
        ctx.stroke();

        drawEnhancedArrow(ctx, el.points, {
          strokeWidth: el.strokeWidth || 3.5,
          color,
          startArrowheadType: el.startArrowhead,
          endArrowheadType: el.endArrowhead,
        });
      }
    });

    // 3. Draw active connection in progress
    if (isConnectionMode && connectionFrom) {
      const fromElement = elements.find((el) => el.id === connectionFrom);
      if (fromElement) {
        ctx.save();
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(fromElement.x, fromElement.y);
        ctx.lineTo(mousePos.x, mousePos.y);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 4. Draw Freehand Pen Strokes
    elements.forEach((el) => {
      if ((el.type === 'path' || el.type === 'pen') && el.points && el.points.length >= 2) {
        const isSelected = selectedPenId === el.id || selectedElementId === el.id;
        const color = isSelected ? '#3b82f6' : getThemeAwareColor(el.color, renderTheme);

        ctx.strokeStyle = color;
        ctx.lineWidth = isSelected ? (el.strokeWidth || 3.5) + 2 : (el.strokeWidth || 3.5);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        ctx.beginPath();
        ctx.moveTo(el.points[0].x, el.points[0].y);
        for (let i = 1; i < el.points.length; i++) {
          ctx.lineTo(el.points[i].x, el.points[i].y);
        }
        ctx.stroke();
      }
    });

    // 5. Draw Neurons
    elements.forEach((el) => {
      if (el.type === 'neuron') {
        const updated = updateAnimationState(el);
        const transform = getRenderTransform(updated);
        const isSelected = selectedElementId === el.id;
        const metrics = getNeuronRenderMetrics(el);
        const squircleDims = getNeuronSquircleDimensions(metrics.width, metrics.height);
        const color = getThemeAwareColor(el.color, renderTheme);

        applyAnimationTransform(ctx, el, transform);

        // Background fill
        const defaultFill = renderTheme === 'dark' ? '#0f172a' : '#ffffff';
        ctx.fillStyle = el.fillColor ? getThemeAwareColor(el.fillColor, renderTheme) : defaultFill;
        drawSquircle(ctx, {
          centerX: el.x,
          centerY: el.y,
          radiusX: squircleDims.width,
          radiusY: squircleDims.height,
          squircleFactor: 0.1,
        });
        ctx.fill();

        // Selection glow & outline
        if (isSelected) {
          ctx.save();
          ctx.strokeStyle = '#3b82f6';
          ctx.lineWidth = (el.strokeWidth || 3.5) + 3;
          drawSquircle(ctx, {
            centerX: el.x,
            centerY: el.y,
            radiusX: squircleDims.width + 4,
            radiusY: squircleDims.height + 4,
            squircleFactor: 0.1,
          });
          ctx.stroke();
          ctx.restore();
        }

        // Neuron border
        ctx.strokeStyle = color;
        ctx.lineWidth = el.strokeWidth || 3.5;
        drawSquircle(ctx, {
          centerX: el.x,
          centerY: el.y,
          radiusX: squircleDims.width,
          radiusY: squircleDims.height,
          squircleFactor: 0.1,
        });
        ctx.stroke();

        // Text inside neuron
        if (el.text) {
          ctx.fillStyle = color;
          ctx.font = `bold ${metrics.fontSize}px 'Inter', system-ui, -apple-system, sans-serif`;
          drawWrappedText(ctx, el.text, el.x, el.y, metrics.textMaxWidth, metrics.fontSize);
        }

        restoreAnimationTransform(ctx);
      }
    });

    ctx.restore();
  }, [canvasState, elements, selectedElementId, selectedConnectionId, selectedPenId, isConnectionMode, connectionFrom, mousePos, theme]);

  useEffect(() => {
    render();
    const hasActiveAnimations = elements.some((el) => el.animationState?.isAnimating);
    if (hasActiveAnimations) {
      const id = requestAnimationFrame(render);
      return () => cancelAnimationFrame(id);
    }
  }, [render, elements]);

  // Pointer Handlers
  const handlePointerDown = (e: MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const pos = getMousePos(e, canvas, canvasState.zoom, canvasState.panOffset);
    setDragStartPos(pos);
    setMousePos(pos);

    // Space + click or Middle click = PAN
    if (e.button === 1 || (e.buttons === 4) || (e.shiftKey && e.button === 0)) {
      setIsPanning(true);
      return;
    }

    // Check hit on existing elements
    const clickedElement = [...elements].reverse().find((el) => isPointOnElement(pos, el));

    if (canvasState.tool === 'pen' && !clickedElement) {
      // Start freehand drawing stroke
      setIsDrawingPen(true);
      const newPenElement: MindMapElement = {
        id: `pen_${Date.now()}`,
        type: 'pen',
        x: pos.x,
        y: pos.y,
        color: canvasState.color,
        strokeWidth: canvasState.strokeWidth,
        points: [pos],
      };
      setElements((prev) => [...prev, newPenElement]);
      setSelectedElementId(newPenElement.id);
      setSelectedPenId(newPenElement.id);
      return;
    }

    if (isConnectionMode) {
      if (clickedElement && clickedElement.type === 'neuron') {
        if (!connectionFrom) {
          setConnectionFrom(clickedElement.id);
        } else {
          connectElements(connectionFrom, clickedElement.id);
          setConnectionFrom(null);
          setIsConnectionMode(false);
        }
      } else {
        setConnectionFrom(null);
        setIsConnectionMode(false);
      }
      return;
    }

    if (clickedElement) {
      if (clickedElement.type === 'neuron') {
        setSelectedElementId(clickedElement.id);
        setSelectedConnectionId(null);
        setSelectedPenId(null);
        setIsDragging(true);

        // Prepare connected elements for dragging
        const connectedIds = findConnectedNeurons(clickedElement.id, elements);
        const map = new Map<string, MindMapElement>();
        elements.forEach((el) => {
          if (connectedIds.includes(el.id)) {
            map.set(el.id, { ...el });
          }
        });
        dragElementsRef.current = map;
      } else if (clickedElement.type === 'connection') {
        setSelectedConnectionId(clickedElement.id);
        setSelectedElementId(clickedElement.id);
        setSelectedPenId(null);
      } else if (clickedElement.type === 'pen' || clickedElement.type === 'path') {
        setSelectedPenId(clickedElement.id);
        setSelectedElementId(clickedElement.id);
        setSelectedConnectionId(null);
      }
    } else {
      // Click empty space: deselect
      setSelectedElementId(null);
      setSelectedConnectionId(null);
      setSelectedPenId(null);
      setClearConfirmation(false);

      // Single click on empty canvas prompts for neuron creation
      if (e.detail === 1 && canvasState.tool === 'neuron') {
        setFloatingInput({
          visible: true,
          position: pos,
          value: '',
        });
      }
    }
  };

  const handlePointerMove = (e: MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const pos = getMousePos(e, canvas, canvasState.zoom, canvasState.panOffset);
    setMousePos(pos);

    if (isPanning) {
      setCanvasState((prev) => ({
        ...prev,
        panOffset: {
          x: prev.panOffset.x + e.movementX,
          y: prev.panOffset.y + e.movementY,
        },
      }));
      return;
    }

    if (isDrawingPen && selectedPenId) {
      setElements((prev) =>
        prev.map((el) => {
          if (el.id === selectedPenId && el.points) {
            return {
              ...el,
              points: [...el.points, pos],
            };
          }
          return el;
        })
      );
      return;
    }

    if (isDragging && selectedElementId) {
      const dx = pos.x - dragStartPos.x;
      const dy = pos.y - dragStartPos.y;

      if (Math.sqrt(dx * dx + dy * dy) > DRAG_THRESHOLD) {
        const movedNeuronIds = new Set<string>();

        setElements((prev) => {
          const updated = prev.map((el) => {
            const initial = dragElementsRef.current.get(el.id);
            if (initial) {
              movedNeuronIds.add(el.id);
              return {
                ...el,
                x: initial.x + dx,
                y: initial.y + dy,
              };
            }
            return el;
          });

          return updateConnectionPoints(updated, movedNeuronIds);
        });
      }
    }
  };

  const handlePointerUp = () => {
    if (isPanning) {
      setIsPanning(false);
    }

    if (isDrawingPen) {
      setIsDrawingPen(false);
      const drawnPen = elements.find((el) => el.id === selectedPenId);
      if (drawnPen) {
        const elementsBeforePen = elements.filter((el) => el.id !== drawnPen.id);
        const command = new CreateElementCommand(elementsBeforePen, setElementsWithHistory, drawnPen);
        historyManagerRef.current.execute(command);
      }
    }

    if (isDragging && selectedElementId) {
      setIsDragging(false);
      if (dragElementsRef.current.size > 0) {
        const updatedMap = new Map<string, MindMapElement>();
        elements.forEach((el) => {
          if (dragElementsRef.current.has(el.id)) {
            updatedMap.set(el.id, el);
          }
        });
        const command = new DragElementsCommand(
          elements,
          setElementsWithHistory,
          dragElementsRef.current,
          updatedMap
        );
        historyManagerRef.current.execute(command);
        dragElementsRef.current.clear();
      }
    }
  };

  const handleDoubleClick = (e: MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    const pos = getMousePos(e, canvasRef.current, canvasState.zoom, canvasState.panOffset);
    const clickedElement = [...elements].reverse().find((el) => isPointOnElement(pos, el));

    if (clickedElement && clickedElement.type === 'neuron') {
      setEditingNeuron({
        elementId: clickedElement.id,
        value: clickedElement.text || '',
      });
      setFloatingInput((prev) => ({ ...prev, visible: false }));
    }
  };

  const handleWheel = (e: WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (!canvasRef.current) return;

    if (e.ctrlKey || e.metaKey) {
      const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
      const newZoom = Math.max(0.1, Math.min(5, canvasState.zoom * zoomFactor));

      const rect = canvasRef.current.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const worldX = (mouseX - canvasState.panOffset.x) / canvasState.zoom;
      const worldY = (mouseY - canvasState.panOffset.y) / canvasState.zoom;

      const newPanOffset = calculatePanOffset(mouseX, mouseY, worldX, worldY, newZoom);

      setCanvasState((prev) => ({
        ...prev,
        zoom: newZoom,
        panOffset: newPanOffset,
      }));
    } else {
      setCanvasState((prev) => ({
        ...prev,
        panOffset: {
          x: prev.panOffset.x - e.deltaX,
          y: prev.panOffset.y - e.deltaY,
        },
      }));
    }
  };

  // Selected element actions
  const handleDeleteSelected = useCallback(() => {
    const targetId = selectedElementId || selectedConnectionId || selectedPenId;
    if (!targetId) return;

    const targetElement = elements.find((el) => el.id === targetId);
    if (!targetElement) return;

    let command;
    if (targetElement.type === 'neuron') {
      command = new DeleteNeuronCommand(elements, setElementsWithHistory, targetElement);
    } else if (targetElement.type === 'connection') {
      command = new DeleteConnectionCommand(elements, setElementsWithHistory, targetElement);
    } else {
      command = new DeleteElementCommand(elements, setElementsWithHistory, targetElement);
    }

    historyManagerRef.current.execute(command);
    setSelectedElementId(null);
    setSelectedConnectionId(null);
    setSelectedPenId(null);
  }, [selectedElementId, selectedConnectionId, selectedPenId, elements, setElementsWithHistory]);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: globalThis.KeyboardEvent) => {
      // Ignore if user is currently typing in input/textarea
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          historyManagerRef.current.redo();
          updateHistoryState();
        } else {
          historyManagerRef.current.undo();
          updateHistoryState();
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        historyManagerRef.current.redo();
        updateHistoryState();
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedElementId) {
          e.preventDefault();
          handleDeleteSelected();
        }
        return;
      }

      if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        resetToFitContent();
        return;
      }

      if (e.key.toLowerCase() === 'c') {
        e.preventDefault();
        setIsConnectionMode((prev) => !prev);
        setConnectionFrom(null);
        return;
      }

      if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setCanvasState((prev) => ({
          ...prev,
          tool: prev.tool === 'pen' ? 'neuron' : 'pen',
        }));
        return;
      }

      if (e.key === 'Escape') {
        setSelectedElementId(null);
        setSelectedConnectionId(null);
        setSelectedPenId(null);
        setIsConnectionMode(false);
        setConnectionFrom(null);
        setFloatingInput((prev) => ({ ...prev, visible: false }));
        setEditingNeuron(null);
        setClearConfirmation(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedElementId, handleDeleteSelected, resetToFitContent, updateHistoryState]);

  const handleDuplicateSelected = () => {
    if (!selectedElementId) return;
    const target = elements.find((el) => el.id === selectedElementId);
    if (!target) return;

    const duplicate: MindMapElement = {
      ...target,
      id: `${target.type}_${Date.now()}`,
      x: target.x + 40,
      y: target.y + 40,
      connectedTo: [],
      animationState: initializeAnimationState(),
    };

    const command = new CreateElementCommand(elements, setElementsWithHistory, duplicate);
    historyManagerRef.current.execute(command);
    setSelectedElementId(duplicate.id);
  };

  const handleChangeSelectedColor = (color: string) => {
    const targetId = selectedElementId || selectedConnectionId || selectedPenId;
    if (!targetId) return;
    const target = elements.find((el) => el.id === targetId);
    if (!target) return;

    const updated = { ...target, color };
    const command = new UpdateElementCommand(elements, setElementsWithHistory, targetId, target, updated);
    historyManagerRef.current.execute(command);
    setCanvasState((prev) => ({ ...prev, color }));
  };

  const handleChangeSelectedStrokeWidth = (strokeWidth: number) => {
    const targetId = selectedElementId || selectedConnectionId || selectedPenId;
    if (!targetId) return;
    const target = elements.find((el) => el.id === targetId);
    if (!target) return;

    const updated = { ...target, strokeWidth };
    const command = new UpdateElementCommand(elements, setElementsWithHistory, targetId, target, updated);
    historyManagerRef.current.execute(command);
    setCanvasState((prev) => ({ ...prev, strokeWidth }));
  };

  const handleCycleArrowheads = () => {
    const targetId = selectedConnectionId || selectedElementId;
    if (!targetId) return;
    const target = elements.find((el) => el.id === targetId && el.type === 'connection');
    if (!target) return;

    let nextStart = target.startArrowhead;
    let nextEnd = target.endArrowhead;

    if (!nextStart && nextEnd === 'arrow') {
      nextStart = 'arrow';
      nextEnd = 'arrow';
    } else if (nextStart === 'arrow' && nextEnd === 'arrow') {
      nextStart = null;
      nextEnd = 'dot';
    } else if (nextEnd === 'dot') {
      nextStart = null;
      nextEnd = 'square';
    } else if (nextEnd === 'square') {
      nextStart = null;
      nextEnd = null;
    } else {
      nextStart = null;
      nextEnd = 'arrow';
    }

    const updated: MindMapElement = {
      ...target,
      startArrowhead: nextStart,
      endArrowhead: nextEnd,
    };

    const command = new UpdateElementCommand(elements, setElementsWithHistory, targetId, target, updated);
    historyManagerRef.current.execute(command);
  };

  const handleClearCanvas = () => {
    if (!clearConfirmation) {
      setClearConfirmation(true);
      return;
    }
    const command = new ClearAllCommand(elements, setElementsWithHistory);
    historyManagerRef.current.execute(command);
    setSelectedElementId(null);
    setSelectedConnectionId(null);
    setSelectedPenId(null);
    setClearConfirmation(false);
  };

  const selectedElement = elements.find(
    (el) => el.id === selectedElementId || el.id === selectedConnectionId || el.id === selectedPenId
  );

  return (
    <div className={cn('relative w-full h-full flex flex-col bg-background overflow-hidden', className)}>
      {/* Responsive Top Toolbar */}
      <CanvasToolbar
        onBack={onBack}
        mindMapName={mindMapName}
        canvasState={canvasState}
        onZoomReset={() => setCanvasState((prev) => ({ ...prev, zoom: 1 }))}
        onZoomChange={(zoom) => setCanvasState((prev) => ({ ...prev, zoom }))}
        onPanReset={resetToFitContent}
        onColorChange={(color) => setCanvasState((prev) => ({ ...prev, color }))}
        onToolChange={(tool) => setCanvasState((prev) => ({ ...prev, tool }))}
        onUndo={() => {
          historyManagerRef.current.undo();
          updateHistoryState();
        }}
        onRedo={() => {
          historyManagerRef.current.redo();
          updateHistoryState();
        }}
        onClear={handleClearCanvas}
        clearConfirmation={clearConfirmation}
        isConnectionMode={isConnectionMode}
        onToggleConnectionMode={() => {
          setIsConnectionMode((prev) => !prev);
          setConnectionFrom(null);
        }}
        canUndo={canUndo}
        canRedo={canRedo}
        savedColors={canvasState.savedColors}
        onSaveColor={(col) =>
          setCanvasState((prev) => ({
            ...prev,
            savedColors: Array.from(new Set([...(prev.savedColors || []), col])),
          }))
        }
        autosaveStatus={autosaveStatus}
        onManualSave={onManualSave}
        onExportJSON={handleExportJSON}
        onExportPNG={handleExportPNG}
        onImportJSON={handleImportJSON}
      />

      {/* Main Interactive HTML5 Canvas */}
      <div className="relative flex-1 w-full h-full cursor-crosshair">
        <canvas
          ref={canvasRef}
          onMouseDown={handlePointerDown}
          onMouseMove={handlePointerMove}
          onMouseUp={handlePointerUp}
          onDoubleClick={handleDoubleClick}
          onWheel={handleWheel}
          className="absolute inset-0 block w-full h-full touch-none"
        />

        {/* Floating text input on click */}
        {floatingInput.visible && (
          <FloatingTextInput
            position={floatingInput.position}
            value={floatingInput.value}
            onChange={(val) => setFloatingInput((prev) => ({ ...prev, value: val }))}
            onSubmit={(text) => {
              addTextElement(text, floatingInput.position);
              setFloatingInput({ visible: false, position: { x: 0, y: 0 }, value: '' });
            }}
            onCancel={() =>
              setFloatingInput({ visible: false, position: { x: 0, y: 0 }, value: '' })
            }
            zoom={canvasState.zoom}
            panOffset={canvasState.panOffset}
          />
        )}

        {/* Inline neuron text editing on double click */}
        {editingNeuron && (
          <EditNeuronInput
            element={elements.find((el) => el.id === editingNeuron.elementId)!}
            value={editingNeuron.value}
            onChange={(val) => setEditingNeuron((prev) => (prev ? { ...prev, value: val } : null))}
            onBlur={() => {
              const target = elements.find((el) => el.id === editingNeuron.elementId);
              if (target && target.text !== editingNeuron.value) {
                const updated = { ...target, text: editingNeuron.value };
                const command = new UpdateElementCommand(
                  elements,
                  setElementsWithHistory,
                  target.id,
                  target,
                  updated
                );
                historyManagerRef.current.execute(command);
              }
              setEditingNeuron(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                const target = elements.find((el) => el.id === editingNeuron.elementId);
                if (target && target.text !== editingNeuron.value) {
                  const updated = { ...target, text: editingNeuron.value };
                  const command = new UpdateElementCommand(
                    elements,
                    setElementsWithHistory,
                    target.id,
                    target,
                    updated
                  );
                  historyManagerRef.current.execute(command);
                }
                setEditingNeuron(null);
              } else if (e.key === 'Escape') {
                setEditingNeuron(null);
              }
            }}
            zoom={canvasState.zoom}
            panOffset={canvasState.panOffset}
          />
        )}

        {/* Floating Contextual Bottom Control Panel */}
        <BottomControlPanel
          selectedElement={selectedElement}
          selectedConnectionId={selectedConnectionId || undefined}
          selectedPenId={selectedPenId || undefined}
          isConnectionMode={isConnectionMode}
          onEdit={() => {
            if (selectedElement && selectedElement.type === 'neuron') {
              setEditingNeuron({
                elementId: selectedElement.id,
                value: selectedElement.text || '',
              });
            }
          }}
          onConnect={() => {
            if (selectedElement && selectedElement.type === 'neuron') {
              setIsConnectionMode(true);
              setConnectionFrom(selectedElement.id);
            }
          }}
          onDuplicate={handleDuplicateSelected}
          onDelete={handleDeleteSelected}
          onChangeColor={handleChangeSelectedColor}
          onChangeStrokeWidth={handleChangeSelectedStrokeWidth}
          onCycleArrowheads={handleCycleArrowheads}
          savedColors={canvasState.savedColors}
          onSaveColor={(col) =>
            setCanvasState((prev) => ({
              ...prev,
              savedColors: Array.from(new Set([...(prev.savedColors || []), col])),
            }))
          }
          isVisible={!!selectedElement}
        />
      </div>
    </div>
  );
}
