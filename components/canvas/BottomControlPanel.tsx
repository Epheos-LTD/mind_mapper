'use client';

import { FC, useState } from 'react';
import {
  Type,
  Link,
  Trash2,
  Copy,
  Palette,
  Ruler,
  ArrowLeftRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ColorPicker } from '@/components/ui/color-picker';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { MindMapElement } from '@/lib/canvas/types';
import { cn } from '@/lib/utils/cn';

interface BottomControlPanelProps {
  selectedElement?: MindMapElement;
  selectedConnectionId?: string;
  selectedPenId?: string;
  isConnectionMode: boolean;
  onEdit: () => void;
  onConnect: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onChangeColor: (color: string) => void;
  onChangeStrokeWidth: (width: number) => void;
  onCycleArrowheads?: () => void;
  savedColors?: string[];
  onSaveColor?: (color: string) => void;
  isVisible: boolean;
}

const STROKE_WIDTH_OPTIONS = [
  { label: 'Fine', value: 2 },
  { label: 'Medium', value: 3.5 },
  { label: 'Bold', value: 5 },
  { label: 'Heavy', value: 7 },
];

export const BottomControlPanel: FC<BottomControlPanelProps> = ({
  selectedElement,
  selectedConnectionId,
  selectedPenId,
  isConnectionMode,
  onEdit,
  onConnect,
  onDuplicate,
  onDelete,
  onChangeColor,
  onChangeStrokeWidth,
  onCycleArrowheads,
  savedColors = [],
  onSaveColor,
  isVisible,
}) => {
  const [strokePopoverOpen, setStrokePopoverOpen] = useState(false);

  if (!isVisible) return null;

  const isNeuron = selectedElement?.type === 'neuron';
  const isConnection = !!selectedConnectionId || selectedElement?.type === 'connection';
  const isPen = !!selectedPenId || selectedElement?.type === 'pen' || selectedElement?.type === 'path';

  const currentColor = selectedElement?.color || '#3b82f6';
  const currentStrokeWidth = selectedElement?.strokeWidth || 3.5;

  return (
    <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-40 bg-card/95 backdrop-blur-md border shadow-2xl rounded-2xl p-1.5 flex items-center gap-1">
      {/* Edit text (neurons only) */}
      {isNeuron && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onEdit}
          className="h-8 px-2.5 text-xs flex items-center gap-1.5 hover:bg-muted font-medium"
          title="Edit Text (Double Click)"
        >
          <Type className="w-4 h-4 text-primary" />
          <span className="hidden sm:inline">Edit</span>
        </Button>
      )}

      {/* Connect from here (neurons only) */}
      {isNeuron && (
        <Button
          variant={isConnectionMode ? 'default' : 'ghost'}
          size="sm"
          onClick={onConnect}
          className="h-8 px-2.5 text-xs flex items-center gap-1.5 font-medium"
          title="Connect (C)"
        >
          <Link className="w-4 h-4" />
          <span className="hidden sm:inline">Connect</span>
        </Button>
      )}

      {/* Cycle arrowheads (connections only) */}
      {isConnection && onCycleArrowheads && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onCycleArrowheads}
          className="h-8 px-2.5 text-xs flex items-center gap-1.5 font-medium"
          title="Cycle Arrowheads"
        >
          <ArrowLeftRight className="w-4 h-4 text-purple-500" />
          <span className="hidden sm:inline">Arrows</span>
        </Button>
      )}

      {/* Divider */}
      <div className="w-px h-5 bg-border mx-1" />

      {/* Color picker */}
      <ColorPicker
        value={currentColor}
        onChange={onChangeColor}
        savedColors={savedColors}
        onSaveColor={onSaveColor}
        trigger={
          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-2 flex items-center gap-1.5 cursor-pointer"
            title="Change Color"
          >
            <div
              className="w-4 h-4 rounded-full border shadow-xs"
              style={{ backgroundColor: currentColor }}
            />
            <span className="text-xs font-mono hidden sm:inline">{currentColor}</span>
          </Button>
        }
      />

      {/* Stroke width selector */}
      <Popover open={strokePopoverOpen} onOpenChange={setStrokePopoverOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-2 text-xs flex items-center gap-1"
            title="Stroke Width"
          >
            <Ruler className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="font-mono text-xs">{currentStrokeWidth}px</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-40 p-2 bg-popover rounded-xl shadow-lg border">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block px-2 py-1">
              Line Thickness
            </span>
            {STROKE_WIDTH_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChangeStrokeWidth(opt.value);
                  setStrokePopoverOpen(false);
                }}
                className={cn(
                  'w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs transition-colors cursor-pointer',
                  currentStrokeWidth === opt.value
                    ? 'bg-primary text-primary-foreground font-semibold'
                    : 'hover:bg-muted text-foreground'
                )}
              >
                <span>{opt.label}</span>
                <span className="font-mono opacity-80">{opt.value}px</span>
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>

      {/* Duplicate (neuron/pen) */}
      {(isNeuron || isPen) && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onDuplicate}
          className="h-8 px-2 text-xs hover:bg-muted text-muted-foreground hover:text-foreground"
          title="Duplicate (Ctrl+D)"
        >
          <Copy className="w-3.5 h-3.5" />
        </Button>
      )}

      {/* Delete element */}
      <Button
        variant="ghost"
        size="sm"
        onClick={onDelete}
        className="h-8 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
        title="Delete (Backspace/Delete)"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </Button>
    </div>
  );
};
