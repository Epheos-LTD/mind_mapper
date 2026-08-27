import { describe, it, expect } from 'vitest';
import {
  isPointInSquircle,
  calculateLineHeight,
  calculateNewZoom,
  calculatePanOffset,
  getThemeAwareColor,
  MIN_ZOOM,
  MAX_ZOOM,
} from '../lib/canvas/canvas-utils';

describe('canvas-utils', () => {
  describe('isPointInSquircle', () => {
    const squircleParams = {
      centerX: 100,
      centerY: 100,
      radiusX: 50,
      radiusY: 30,
      squircleFactor: 0.1,
    };

    it('returns true for center point', () => {
      expect(isPointInSquircle({ x: 100, y: 100 }, squircleParams)).toBe(true);
    });

    it('returns true for points well inside the squircle', () => {
      expect(isPointInSquircle({ x: 120, y: 110 }, squircleParams)).toBe(true);
      expect(isPointInSquircle({ x: 80, y: 90 }, squircleParams)).toBe(true);
    });

    it('returns false for points clearly outside', () => {
      expect(isPointInSquircle({ x: 200, y: 200 }, squircleParams)).toBe(false);
      expect(isPointInSquircle({ x: 100, y: 150 }, squircleParams)).toBe(false);
      expect(isPointInSquircle({ x: 160, y: 100 }, squircleParams)).toBe(false);
    });
  });

  describe('calculateLineHeight', () => {
    it('scales font size properly for readability', () => {
      expect(calculateLineHeight(16)).toBe(20);
      expect(calculateLineHeight(20)).toBe(25);
    });
  });

  describe('calculateNewZoom', () => {
    it('increases and decreases zoom proportionally', () => {
      expect(calculateNewZoom(1, 1.2)).toBeCloseTo(1.2);
      expect(calculateNewZoom(1, 0.8)).toBeCloseTo(0.8);
    });

    it('clamps zoom between MIN_ZOOM and MAX_ZOOM', () => {
      expect(calculateNewZoom(4.8, 2)).toBe(MAX_ZOOM);
      expect(calculateNewZoom(0.2, 0.1)).toBe(MIN_ZOOM);
    });
  });

  describe('calculatePanOffset', () => {
    it('calculates pan offset keeping world point anchored under cursor', () => {
      const offset = calculatePanOffset(200, 200, 100, 100, 2);
      expect(offset).toEqual({ x: 0, y: 0 });
    });
  });

  describe('getThemeAwareColor', () => {
    it('returns original color in light mode', () => {
      expect(getThemeAwareColor('#000000', 'light')).toBe('#000000');
      expect(getThemeAwareColor('#3b82f6', 'light')).toBe('#3b82f6');
    });

    it('inverts black/dark colors in dark mode', () => {
      expect(getThemeAwareColor('#000000', 'dark')).toBe('#ffffff');
      expect(getThemeAwareColor('black', 'dark')).toBe('#ffffff');
    });

    it('preserves colorful accents in dark mode', () => {
      expect(getThemeAwareColor('#3b82f6', 'dark')).toBe('#3b82f6');
      expect(getThemeAwareColor('#10b981', 'dark')).toBe('#10b981');
    });
  });
});
