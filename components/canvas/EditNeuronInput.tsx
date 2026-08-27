'use client';

import { FC, useEffect, useRef } from 'react';
import { MindMapElement } from '@/lib/canvas/types';
import { getNeuronRenderMetrics } from '@/lib/canvas/canvas-utils';

interface EditNeuronInputProps {
  element: MindMapElement;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  zoom: number;
  panOffset: { x: number; y: number };
}

export const EditNeuronInput: FC<EditNeuronInputProps> = ({
  element,
  value,
  onChange,
  onBlur,
  onKeyDown,
  zoom,
  panOffset,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const metrics = getNeuronRenderMetrics(element);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.select();
    }
  }, []);

  const screenX = element.x * zoom + panOffset.x;
  const screenY = element.y * zoom + panOffset.y;
  const width = Math.max(140, metrics.width * zoom);
  const height = Math.max(60, metrics.height * zoom);

  return (
    <div
      className="fixed z-40"
      style={{
        left: `${screenX - width / 2}px`,
        top: `${screenY - height / 2}px`,
        width: `${width}px`,
        height: `${height}px`,
      }}
    >
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        className="w-full h-full p-2 text-center resize-none bg-background/95 border-2 border-primary rounded-xl text-foreground font-bold shadow-xl focus:outline-none"
        style={{
          fontSize: `${Math.max(12, metrics.fontSize * zoom)}px`,
          lineHeight: 1.25,
        }}
      />
    </div>
  );
};
