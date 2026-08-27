'use client';

import { forwardRef } from 'react';
import CustomCanvas from './CustomCanvas';
import {
  MindMapperCanvasRef,
  MindMapSceneData,
  MindMapElement,
  MindMapCanvasState,
  AutosaveStatus,
  SceneChangeHandler,
} from '@/lib/canvas/types';

interface MindMapperCanvasProps {
  onSceneChange?: SceneChangeHandler;
  className?: string;
  theme?: 'light' | 'dark' | 'system';
  initialData?: {
    elements?: readonly MindMapElement[];
    canvasState?: Partial<MindMapCanvasState>;
  };
  onBack?: () => void;
  mindMapName?: string;
  autosaveStatus?: AutosaveStatus;
  onManualSave?: () => void;
}

export const MindMapperCanvas = forwardRef<MindMapperCanvasRef, MindMapperCanvasProps>(
  (
    {
      onSceneChange,
      className,
      theme = 'light',
      initialData,
      onBack,
      mindMapName,
      autosaveStatus,
      onManualSave,
    },
    ref
  ) => {
    return (
      <CustomCanvas
        apiRef={ref as any}
        onSceneChange={onSceneChange ? (elements, state) => onSceneChange(elements, { panOffset: state.panOffset }) : undefined}
        theme={theme}
        className={className}
        initialData={initialData}
        onBack={onBack}
        mindMapName={mindMapName}
        autosaveStatus={autosaveStatus}
        onManualSave={onManualSave}
      />
    );
  }
);

MindMapperCanvas.displayName = 'MindMapperCanvas';

export default MindMapperCanvas;
