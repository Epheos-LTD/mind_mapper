import { MindMapSceneData, MindMapElement } from '../canvas/types';
import { getNeuronRenderMetrics, drawSquircle, getNeuronSquircleDimensions, drawWrappedText, getThemeAwareColor } from '../canvas/canvas-utils';
import { drawEnhancedArrow } from '../canvas/arrow-utils';

export interface PNGExportOptions {
  background?: 'light' | 'dark' | 'transparent';
  scale?: number;
  padding?: number;
}

export function exportMindMapToJSON(data: MindMapSceneData, name: string = 'mindmap'): void {
  const exportPayload = {
    version: '1.0.0',
    name: name.trim() || 'Untitled Mind Map',
    exportedAt: new Date().toISOString(),
    elements: data.elements,
    canvasState: data.canvasState,
    appState: data.appState,
  };

  const jsonString = JSON.stringify(exportPayload, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const sanitizedName = (name || 'mindmap')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .replace(/_+/g, '_');

  const link = document.createElement('a');
  link.href = url;
  link.download = `${sanitizedName}.mindmap.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportMindMapToPNG(
  data: MindMapSceneData,
  name: string = 'mindmap',
  options: PNGExportOptions = {}
): Promise<string> {
  return new Promise((resolve, reject) => {
    try {
      const {
        background = 'light',
        scale = 2,
        padding = 60,
      } = options;

      const elements = data.elements || [];
      if (elements.length === 0) {
        throw new Error('Canvas is empty. Add elements before exporting.');
      }

      // Calculate content bounding box
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;

      elements.forEach((el) => {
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
        } else {
          minX = Math.min(minX, el.x - 30);
          minY = Math.min(minY, el.y - 30);
          maxX = Math.max(maxX, el.x + 30);
          maxY = Math.max(maxY, el.y + 30);
        }
      });

      if (!isFinite(minX) || !isFinite(minY)) {
        minX = 0;
        minY = 0;
        maxX = 800;
        maxY = 600;
      }

      const contentWidth = Math.max(200, maxX - minX);
      const contentHeight = Math.max(150, maxY - minY);

      const canvasWidth = (contentWidth + padding * 2) * scale;
      const canvasHeight = (contentHeight + padding * 2) * scale;

      const canvas = document.createElement('canvas');
      canvas.width = canvasWidth;
      canvas.height = canvasHeight;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Could not initialize canvas context for export.');
      }

      ctx.scale(scale, scale);

      // Background fill
      if (background === 'light') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvasWidth / scale, canvasHeight / scale);
      } else if (background === 'dark') {
        ctx.fillStyle = '#090d16';
        ctx.fillRect(0, 0, canvasWidth / scale, canvasHeight / scale);
      }

      // Translate context so content is centered with padding
      ctx.translate(padding - minX, padding - minY);

      const renderTheme = background === 'dark' ? 'dark' : 'light';

      // 1. Draw connections
      elements.forEach((el) => {
        if (el.type === 'connection' && el.points && el.points.length >= 2) {
          const color = getThemeAwareColor(el.color, renderTheme);
          ctx.strokeStyle = color;
          ctx.lineWidth = el.strokeWidth || 3;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';

          ctx.beginPath();
          ctx.moveTo(el.points[0].x, el.points[0].y);
          for (let i = 1; i < el.points.length; i++) {
            ctx.lineTo(el.points[i].x, el.points[i].y);
          }
          ctx.stroke();

          drawEnhancedArrow(ctx, el.points as any, {
            strokeWidth: el.strokeWidth || 3,
            color,
            startArrowheadType: el.startArrowhead,
            endArrowheadType: el.endArrowhead,
          });
        }
      });

      // 2. Draw freehand pen paths
      elements.forEach((el) => {
        if ((el.type === 'path' || el.type === 'pen') && el.points && el.points.length >= 2) {
          const color = getThemeAwareColor(el.color, renderTheme);
          ctx.strokeStyle = color;
          ctx.lineWidth = el.strokeWidth || 3;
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

      // 3. Draw neurons
      elements.forEach((el) => {
        if (el.type === 'neuron') {
          const metrics = getNeuronRenderMetrics(el);
          const color = getThemeAwareColor(el.color, renderTheme);
          const squircleDims = getNeuronSquircleDimensions(metrics.width, metrics.height);

          // Fill
          const fillColor = renderTheme === 'dark' ? '#131b2e' : '#ffffff';
          ctx.fillStyle = el.fillColor ? getThemeAwareColor(el.fillColor, renderTheme) : fillColor;
          drawSquircle(ctx, {
            centerX: el.x,
            centerY: el.y,
            radiusX: squircleDims.width,
            radiusY: squircleDims.height,
            squircleFactor: 0.1,
          });
          ctx.fill();

          // Stroke border
          ctx.strokeStyle = color;
          ctx.lineWidth = el.strokeWidth || 3;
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
        }
      });

      const dataUrl = canvas.toDataURL('image/png');

      const sanitizedName = (name || 'mindmap')
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '_')
        .replace(/_+/g, '_');

      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `${sanitizedName}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      resolve(dataUrl);
    } catch (err) {
      reject(err);
    }
  });
}
