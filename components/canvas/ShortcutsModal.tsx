'use client';

import { FC } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

interface ShortcutsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SHORTCUT_GROUPS = [
  {
    category: 'Tools & Modes',
    items: [
      { key: 'N', desc: 'Toggle Pen Tool / Neuron Mode' },
      { key: 'C', desc: 'Toggle Connection Mode' },
      { key: 'Space + Drag', desc: 'Pan Canvas' },
      { key: 'Double Click', desc: 'Edit Neuron Text' },
    ],
  },
  {
    category: 'Navigation & View',
    items: [
      { key: 'F', desc: 'Center & Fit to Content' },
      { key: 'Ctrl + Scroll', desc: 'Zoom In / Out' },
      { key: '+ / -', desc: 'Zoom In / Out' },
      { key: '0', desc: 'Reset Zoom to 100%' },
    ],
  },
  {
    category: 'Editing & History',
    items: [
      { key: 'Ctrl + Z', desc: 'Undo' },
      { key: 'Ctrl + Y / Ctrl+Shift+Z', desc: 'Redo' },
      { key: 'Delete / Backspace', desc: 'Delete Selected Element' },
      { key: 'X', desc: 'Clear Canvas (Press twice)' },
      { key: 'Escape', desc: 'Deselect / Cancel Action' },
    ],
  },
];

export const ShortcutsModal: FC<ShortcutsModalProps> = ({ open, onOpenChange }) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-card border">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Keyboard Shortcuts</DialogTitle>
          <DialogDescription>
            Quick commands to speed up your brainstorming workflow.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.category} className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {group.category}
              </h4>
              <div className="rounded-lg border bg-muted/30 divide-y divide-border/60">
                {group.items.map((item) => (
                  <div key={item.desc} className="flex items-center justify-between px-3 py-2 text-sm">
                    <span className="text-foreground">{item.desc}</span>
                    <kbd className="px-2 py-0.5 text-xs font-mono font-medium bg-background border rounded shadow-xs text-muted-foreground">
                      {item.key}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};
