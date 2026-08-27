import { describe, it, expect } from 'vitest';
import {
  calculateLineTangent,
  calculateQuadraticTangent,
  calculateArrowPoints,
  isPathMostlyStraight,
} from '../lib/canvas/arrow-utils';

describe('arrow-utils', () => {
  describe('calculateLineTangent', () => {
    it('calculates unit direction vector for horizontal line', () => {
      const tangent = calculateLineTangent([
        { x: 0, y: 0 },
        { x: 100, y: 0 },
      ]);
      expect(tangent.x).toBeCloseTo(1);
      expect(tangent.y).toBeCloseTo(0);
    });

    it('calculates unit direction vector for vertical line', () => {
      const tangent = calculateLineTangent([
        { x: 0, y: 0 },
        { x: 0, y: 100 },
      ]);
      expect(tangent.x).toBeCloseTo(0);
      expect(tangent.y).toBeCloseTo(1);
    });
  });

  describe('isPathMostlyStraight', () => {
    it('returns true for 2 points', () => {
      expect(
        isPathMostlyStraight([
          { x: 0, y: 0 },
          { x: 100, y: 100 },
        ])
      ).toBe(true);
    });

    it('returns true for linear collinear points', () => {
      expect(
        isPathMostlyStraight([
          { x: 0, y: 0 },
          { x: 50, y: 50 },
          { x: 100, y: 100 },
        ])
      ).toBe(true);
    });
  });

  describe('calculateArrowPoints', () => {
    it('generates equilateral/isosceles arrow tip and wings', () => {
      const points = calculateArrowPoints(100, 100, 1, 0, {
        strokeWidth: 3,
        color: '#3b82f6',
      });

      expect(points.tip).toEqual({ x: 100, y: 100 });
      expect(points.left.x).toBeLessThan(100);
      expect(points.right.x).toBeLessThan(100);
      expect(points.left.y).toBeGreaterThan(100);
      expect(points.right.y).toBeLessThan(100);
    });
  });
});
