import { MindMapElement, Point, BoundingBox, RouteResult } from './types';
import { getNeuronRenderMetrics } from './canvas-utils';

export interface CollisionResult {
  isColliding: boolean;
  collisionPoint?: Point;
  elementId?: string;
}

export function calculateElementBounds(element: MindMapElement): BoundingBox {
  const padding = 6;

  switch (element.type) {
    case 'neuron': {
      const metrics = getNeuronRenderMetrics(element);
      return {
        x: element.x - metrics.width / 2 - padding,
        y: element.y - metrics.height / 2 - padding,
        width: metrics.width + padding * 2,
        height: metrics.height + padding * 2,
      };
    }

    case 'path':
    case 'pen': {
      if (element.points && element.points.length > 0) {
        const xs = element.points.map((p) => p.x);
        const ys = element.points.map((p) => p.y);
        const minX = Math.min(...xs) - padding;
        const maxX = Math.max(...xs) + padding;
        const minY = Math.min(...ys) - padding;
        const maxY = Math.max(...ys) + padding;
        return {
          x: minX,
          y: minY,
          width: maxX - minX,
          height: maxY - minY,
        };
      }
      break;
    }

    case 'connection': {
      if (element.points && element.points.length > 0) {
        const xs = element.points.map((p) => p.x);
        const ys = element.points.map((p) => p.y);
        const minX = Math.min(...xs) - 4;
        const maxX = Math.max(...xs) + 4;
        const minY = Math.min(...ys) - 4;
        const maxY = Math.max(...ys) + 4;
        return {
          x: minX,
          y: minY,
          width: maxX - minX,
          height: maxY - minY,
        };
      }
      break;
    }
  }

  return {
    x: element.x - 25,
    y: element.y - 25,
    width: 50,
    height: 50,
  };
}

function isPointInBounds(point: Point, bounds: BoundingBox): boolean {
  return (
    point.x >= bounds.x &&
    point.x <= bounds.x + bounds.width &&
    point.y >= bounds.y &&
    point.y <= bounds.y + bounds.height
  );
}

function lineSegmentsIntersect(p1: Point, p2: Point, p3: Point, p4: Point): boolean {
  const ccw = (A: Point, B: Point, C: Point) =>
    (C.y - A.y) * (B.x - A.x) > (B.y - A.y) * (C.x - A.x);

  return ccw(p1, p3, p4) !== ccw(p2, p3, p4) && ccw(p1, p2, p3) !== ccw(p1, p2, p4);
}

function lineIntersectsRect(p1: Point, p2: Point, rect: BoundingBox): boolean {
  if (isPointInBounds(p1, rect) || isPointInBounds(p2, rect)) {
    return true;
  }

  const edges = [
    { p1: { x: rect.x, y: rect.y }, p2: { x: rect.x + rect.width, y: rect.y } },
    { p1: { x: rect.x + rect.width, y: rect.y }, p2: { x: rect.x + rect.width, y: rect.y + rect.height } },
    { p1: { x: rect.x + rect.width, y: rect.y + rect.height }, p2: { x: rect.x, y: rect.y + rect.height } },
    { p1: { x: rect.x, y: rect.y + rect.height }, p2: { x: rect.x, y: rect.y } },
  ];

  for (const edge of edges) {
    if (lineSegmentsIntersect(p1, p2, edge.p1, edge.p2)) {
      return true;
    }
  }

  return false;
}

export function checkLineCollision(
  start: Point,
  end: Point,
  elements: MindMapElement[],
  ignoreElementIds: string[] = []
): CollisionResult {
  if (elements.length === 0) {
    return { isColliding: false };
  }

  for (const element of elements) {
    if (ignoreElementIds.includes(element.id)) continue;

    const bounds = calculateElementBounds(element);
    if (lineIntersectsRect(start, end, bounds)) {
      return {
        isColliding: true,
        elementId: element.id,
      };
    }
  }

  return { isColliding: false };
}

function calculateDistance(p1: Point, p2: Point): number {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export function calculateSmartRoute(
  start: Point,
  end: Point,
  elements: MindMapElement[],
  ignoreElementIds: string[] = []
): RouteResult {
  const directCollision = checkLineCollision(start, end, elements, ignoreElementIds);
  if (!directCollision.isColliding) {
    return {
      waypoints: [start, end],
      totalDistance: calculateDistance(start, end),
      isObstructed: false,
    };
  }

  const ignoreSet = new Set(ignoreElementIds);
  const obstacles = elements.filter(
    (el) => !ignoreSet.has(el.id) && checkLineCollision(start, end, [el]).isColliding
  );

  if (obstacles.length === 0) {
    return {
      waypoints: [start, end],
      totalDistance: calculateDistance(start, end),
      isObstructed: false,
    };
  }

  const route = findRouteAroundObstacles(start, end, obstacles);
  return {
    waypoints: route.waypoints,
    totalDistance: route.totalDistance,
    isObstructed: true,
  };
}

function findRouteAroundObstacles(
  start: Point,
  end: Point,
  obstacles: MindMapElement[]
): { waypoints: Point[]; totalDistance: number } {
  const waypoints: Point[] = [start];
  let currentPoint = start;

  const sortedObstacles = [...obstacles].sort((a, b) => {
    const distA = calculateDistance(start, { x: a.x, y: a.y });
    const distB = calculateDistance(start, { x: b.x, y: b.y });
    return distA - distB;
  });

  for (const obstacle of sortedObstacles) {
    const bounds = calculateElementBounds(obstacle);
    const waypoint = findWaypointAroundBounds(currentPoint, end, bounds);
    if (waypoint && calculateDistance(currentPoint, waypoint) > 20) {
      waypoints.push(waypoint);
      currentPoint = waypoint;
    }
  }

  waypoints.push(end);

  let totalDistance = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    totalDistance += calculateDistance(waypoints[i], waypoints[i + 1]);
  }

  return { waypoints, totalDistance };
}

function findWaypointAroundBounds(current: Point, end: Point, bounds: BoundingBox): Point | null {
  const aboveY = bounds.y - 30;
  if (current.y > aboveY) {
    const waypoint1 = {
      x: Math.min(Math.max(current.x, bounds.x - 50), bounds.x + bounds.width + 50),
      y: aboveY,
    };
    return waypoint1;
  }

  const rightX = bounds.x + bounds.width + 30;
  if (current.x < rightX) {
    const waypoint1 = {
      x: rightX,
      y: Math.min(Math.max(current.y, bounds.y - 50), bounds.y + bounds.height + 50),
    };
    return waypoint1;
  }

  const belowY = bounds.y + bounds.height + 30;
  if (current.y < belowY) {
    const waypoint1 = {
      x: Math.min(Math.max(current.x, bounds.x - 50), bounds.x + bounds.width + 50),
      y: belowY,
    };
    return waypoint1;
  }

  const leftX = bounds.x - 30;
  if (current.x > leftX) {
    const waypoint1 = {
      x: leftX,
      y: Math.min(Math.max(current.y, bounds.y - 50), bounds.y + bounds.height + 50),
    };
    return waypoint1;
  }

  return null;
}
