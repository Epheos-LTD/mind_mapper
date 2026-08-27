'use client';

import { FC, useEffect, useRef } from 'react';
import { Point } from '@/lib/canvas/types';

interface FloatingTextInputProps {
  position: Point;
  value: string;
  onChange: (value: string) => void;
  onSubmit: (text: string) => void;
  onCancel: () => void;
  zoom: number;
  panOffset: Point;
}

export const FloatingTextInput: FC<FloatingTextInputProps> = ({
  position,
  value,
  onChange,
  onSubmit,
  onCancel,
  zoom,
  panOffset,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  const screenX = position.x * zoom + panOffset.x;
  const screenY = position.y * zoom + panOffset.y;

  return (
    <div
      className="fixed z-40 transform -translate-x-1/2 -translate-y-1/2"
      style={{
        left: `${screenX}px`,
        top: `${screenY}px`,
      }}
    >
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            if (value.trim()) onSubmit(value.trim());
            else onCancel();
          } else if (e.key === 'Escape') {
            onCancel();
          }
        }}
        onBlur={() => {
          if (value.trim()) onSubmit(value.trim());
          else onCancel();
        }}
        placeholder="Type idea..."
        className="w-44 h-10 px-3 text-center bg-background border-2 border-primary rounded-xl text-foreground font-semibold shadow-2xl focus:outline-none text-sm"
      />
    </div>
  );
};
