'use client';

import { FC } from 'react';
import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MindMapCanvasState } from '@/lib/canvas/types';
import { cn } from '@/lib/utils/cn';

interface ZoomControlsProps {
  canvasState: MindMapCanvasState;
  onZoomReset: () => void;
  onZoomChange: (zoom: number) => void;
  className?: string;
  size?: 'sm' | 'default';
}

export const ZoomControls: FC<ZoomControlsProps> = ({
  canvasState,
  onZoomReset,
  onZoomChange,
  className,
  size = 'default',
}) => {
  const zoomPercentage = Math.round(canvasState.zoom * 100);

  const handleZoomIn = () => {
    onZoomChange(Math.min(5, canvasState.zoom * 1.2));
  };

  const handleZoomOut = () => {
    onZoomChange(Math.max(0.1, canvasState.zoom / 1.2));
  };

  return (
    <div className={cn('flex items-center gap-1 bg-muted/40 p-1 rounded-lg border border-border/50', className)}>
      <Button
        variant="ghost"
        size="icon"
        onClick={handleZoomOut}
        className="h-7 w-7 text-muted-foreground hover:text-foreground"
        title="Zoom Out (-)"
      >
        <ZoomOut className="w-3.5 h-3.5" />
      </Button>

      <button
        type="button"
        onClick={onZoomReset}
        className="px-2 text-xs font-mono font-medium text-foreground hover:text-primary transition-colors cursor-pointer"
        title="Reset Zoom (100%)"
      >
        {zoomPercentage}%
      </button>

      <Button
        variant="ghost"
        size="icon"
        onClick={handleZoomIn}
        className="h-7 w-7 text-muted-foreground hover:text-foreground"
        title="Zoom In (+)"
      >
        <ZoomIn className="w-3.5 h-3.5" />
      </Button>
    </div>
  );
};
