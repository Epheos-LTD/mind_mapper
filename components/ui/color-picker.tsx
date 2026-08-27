'use client';

import { useState, useCallback, type ReactNode, type ChangeEvent } from 'react';
import { Check, Pencil, Eraser } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils/cn';

const PRESET_COLORS = [
  '#000000',
  '#f5f5f5',
  '#3b82f6',
  '#10b981',
  '#ef4444',
  '#f59e0b',
  '#8b5cf6',
  '#ec4899',
  '#06b6d4',
  '#84cc16',
  '#f97316',
  '#64748b',
  '#1e40af',
  '#047857',
  '#b91c1c',
  '#b45309',
  '#6d28d9',
  '#be185d',
];

interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
  savedColors?: string[];
  onSaveColor?: (color: string) => void;
  className?: string;
  trigger?: ReactNode;
}

export function ColorPicker({
  value,
  onChange,
  savedColors = [],
  onSaveColor,
  className,
  trigger,
}: ColorPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isHexEditing, setIsHexEditing] = useState(false);
  const [hexInput, setHexInput] = useState(value);

  const handleColorSelect = useCallback(
    (color: string) => {
      onChange(color);
      setHexInput(color);
      if (onSaveColor && !savedColors.includes(color)) {
        onSaveColor(color);
      }
    },
    [onChange, onSaveColor, savedColors]
  );

  const handleHexSubmit = () => {
    let cleanHex = hexInput.trim();
    if (!cleanHex.startsWith('#')) {
      cleanHex = `#${cleanHex}`;
    }
    if (/^#[0-9A-Fa-f]{6}$/.test(cleanHex) || /^#[0-9A-Fa-f]{3}$/.test(cleanHex)) {
      handleColorSelect(cleanHex);
      setIsHexEditing(false);
    }
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        {trigger || (
          <Button
            variant="outline"
            size="sm"
            className={cn('flex items-center gap-2 px-2.5 h-8', className)}
            title="Pick color"
          >
            <div
              className="w-4 h-4 rounded-full border shadow-xs"
              style={{ backgroundColor: value }}
            />
            <span className="text-xs font-mono uppercase">{value}</span>
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-64 p-3 bg-popover rounded-xl shadow-lg border">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Palette
            </span>
            <div
              className="w-5 h-5 rounded-md border shadow-xs"
              style={{ backgroundColor: value }}
            />
          </div>

          {/* Preset grid */}
          <div className="grid grid-cols-6 gap-1.5">
            {PRESET_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                className={cn(
                  'w-7 h-7 rounded-md border transition-transform hover:scale-110 flex items-center justify-center cursor-pointer',
                  value.toLowerCase() === color.toLowerCase()
                    ? 'ring-2 ring-primary ring-offset-1 scale-105'
                    : 'border-border'
                )}
                style={{ backgroundColor: color }}
                onClick={() => handleColorSelect(color)}
              >
                {value.toLowerCase() === color.toLowerCase() && (
                  <Check
                    className={cn(
                      'w-3.5 h-3.5',
                      color === '#ffffff' || color === '#f5f5f5' ? 'text-black' : 'text-white'
                    )}
                  />
                )}
              </button>
            ))}
          </div>

          {/* Saved Colors */}
          {savedColors.length > 0 && (
            <div>
              <span className="text-xs font-medium text-muted-foreground mb-1.5 block">
                Saved Colors
              </span>
              <div className="flex flex-wrap gap-1.5">
                {savedColors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className="w-6 h-6 rounded-md border border-border transition-transform hover:scale-110 cursor-pointer"
                    style={{ backgroundColor: color }}
                    onClick={() => handleColorSelect(color)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Custom Hex input */}
          <div className="pt-2 border-t flex items-center gap-1.5">
            <Input
              value={hexInput}
              onChange={(e) => setHexInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleHexSubmit();
              }}
              placeholder="#3b82f6"
              className="h-7 text-xs font-mono uppercase"
            />
            <Button size="sm" variant="secondary" className="h-7 px-2 text-xs" onClick={handleHexSubmit}>
              Apply
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
