import { Point, ArrowheadType } from './types';

export interface ArrowConfig {
  strokeWidth: number;
  color: string;
  arrowheadType?: ArrowheadType;
  startArrowheadType?: ArrowheadType;
  endArrowheadType?: ArrowheadType;
}

export interface ArrowPoints {
  tip: Point;
  left: Point;
  right: Point;
}

/**
 * Check if a path is mostly straight by analyzing angular deviation
 */
export function isPathMostlyStraight(points: Point[]): boolean {
  if (points.length < 3) return true;

  const startPoint = points[0];
  const endPoint = points[points.length - 1];
  const overallDx = endPoint.x - startPoint.x;
  const overallDy = endPoint.y - startPoint.y;
  const overallAngle = Math.atan2(overallDy, overallDx);

  let maxDeviation = 0;
  for (let i = 1; i < points.length; i++) {
    const segmentDx = points[i].x - points[i - 1].x;
    const segmentDy = points[i].y - points[i - 1].y;
    const segmentAngle = Math.atan2(segmentDy, segmentDx);

    let angleDiff = segmentAngle - overallAngle;
    while (angleDiff > Math.PI) angleDiff -= 2 * Math.PI;
    while (angleDiff < -Math.PI) angleDiff += 2 * Math.PI;
    angleDiff = Math.abs(angleDiff);

    maxDeviation = Math.max(maxDeviation, angleDiff);
  }

  const angleThreshold = Math.PI / 2;
  return maxDeviation < angleThreshold;
}

/**
 * Calculate tangent for a straight line
 */
export function calculateLineTangent(points: Point[]): Point {
  if (points.length < 2) {
    return { x: 1, y: 0 };
  }

  const start = points[points.length - 2];
  const end = points[points.length - 1];

  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.sqrt(dx * dx + dy * dy);

  if (length === 0) {
    return { x: 1, y: 0 };
  }

  return {
    x: dx / length,
    y: dy / length,
  };
}

/**
 * Calculate a stable direction for arrow placement
 */
export function calculateQuadraticTangent(points: Point[]): Point {
  if (points.length < 2) {
    return { x: 1, y: 0 };
  }

  if (isPathMostlyStraight(points)) {
    return calculateLineTangent(points);
  }

  if (points.length >= 3) {
    const controlPoint = points[points.length - 2];
    const endPoint = points[points.length - 1];

    const dx = endPoint.x - controlPoint.x;
    const dy = endPoint.y - controlPoint.y;

    const length = Math.sqrt(dx * dx + dy * dy);
    if (length > 0) {
      return { x: dx / length, y: dy / length };
    }
  }

  return calculateLineTangent(points);
}

/**
 * Calculate arrow points based on tip position, direction, and configuration
 */
export function calculateArrowPoints(
  tipX: number,
  tipY: number,
  directionX: number,
  directionY: number,
  config: ArrowConfig
): ArrowPoints {
  const arrowLength = Math.max(8, config.strokeWidth * 3.5);
  const arrowWidth = Math.max(5, config.strokeWidth * 2.2);

  const perpX = -directionY;
  const perpY = directionX;

  const tip = { x: tipX, y: tipY };

  const left = {
    x: tipX - directionX * arrowLength + perpX * arrowWidth,
    y: tipY - directionY * arrowLength + perpY * arrowWidth,
  };

  const right = {
    x: tipX - directionX * arrowLength - perpX * arrowWidth,
    y: tipY - directionY * arrowLength - perpY * arrowWidth,
  };

  return { tip, left, right };
}

/**
 * Draw different types of arrowheads
 */
export function drawArrowhead(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  direction: Point,
  config: ArrowConfig,
  type: ArrowheadType
): void {
  if (!type) return;

  ctx.save();
  ctx.strokeStyle = config.color;
  ctx.fillStyle = config.color;
  ctx.lineWidth = config.strokeWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (type) {
    case 'arrow': {
      const arrowPoints = calculateArrowPoints(x, y, direction.x, direction.y, config);
      ctx.beginPath();
      ctx.moveTo(arrowPoints.tip.x, arrowPoints.tip.y);
      ctx.lineTo(arrowPoints.left.x, arrowPoints.left.y);
      ctx.moveTo(arrowPoints.tip.x, arrowPoints.tip.y);
      ctx.lineTo(arrowPoints.right.x, arrowPoints.right.y);
      ctx.stroke();
      break;
    }

    case 'dot': {
      const radius = Math.max(3, config.strokeWidth * 1.5);
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, 2 * Math.PI);
      ctx.fill();
      break;
    }

    case 'square': {
      const size = Math.max(6, config.strokeWidth * 2.2);
      const halfSize = size / 2;
      ctx.beginPath();
      ctx.rect(x - halfSize, y - halfSize, size, size);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

/**
 * Enhanced arrow drawing with full bidirectional support
 */
export function drawEnhancedArrow(
  ctx: CanvasRenderingContext2D,
  points: Point[],
  config: ArrowConfig
): void {
  if (points.length < 2) return;

  const isCurved = points.length >= 3;

  // Calculate end direction and draw end arrowhead
  const endTip = points[points.length - 1];
  const endDirection = isCurved
    ? calculateQuadraticTangent(points)
    : calculateLineTangent(points);

  const endArrowheadType = config.endArrowheadType || config.arrowheadType;
  if (endArrowheadType) {
    drawArrowhead(ctx, endTip.x, endTip.y, endDirection, config, endArrowheadType);
  }

  // Draw start arrowhead if specified
  if (config.startArrowheadType) {
    const startTip = points[0];
    let startDirection: Point;
    if (isCurved) {
      const reversedPoints = [...points].reverse();
      startDirection = calculateQuadraticTangent(reversedPoints);
    } else {
      startDirection = { x: -endDirection.x, y: -endDirection.y };
    }
    drawArrowhead(ctx, startTip.x, startTip.y, startDirection, config, config.startArrowheadType);
  }
}
