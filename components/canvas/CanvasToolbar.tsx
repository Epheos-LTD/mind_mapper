'use client';

import { FC, ChangeEvent, useState } from 'react';
import {
  ArrowLeft,
  Undo,
  Redo,
  Focus,
  Trash2,
  Check,
  Link,
  Pen,
  Download,
  Upload,
  HelpCircle,
  Brain,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ColorPicker } from '@/components/ui/color-picker';
import { ZoomControls } from './ZoomControls';
import { AutosaveIndicator } from './AutosaveIndicator';
import { ShortcutsModal } from './ShortcutsModal';
import { ExportDialog } from './ExportDialog';
import { MindMapCanvasState, CanvasTool, AutosaveStatus } from '@/lib/canvas/types';
import { cn } from '@/lib/utils/cn';

interface CanvasToolbarProps {
  onBack?: () => void;
  mindMapName?: string;
  canvasState: MindMapCanvasState;
  onZoomReset: () => void;
  onZoomChange: (zoom: number) => void;
  onPanReset: () => void;
  onColorChange: (color: string) => void;
  onStrokeWidthChange: (width: number) => void;
  onToolChange: (tool: CanvasTool) => void;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
  clearConfirmation: boolean;
  isConnectionMode: boolean;
  onToggleConnectionMode: () => void;
  canUndo: boolean;
  canRedo: boolean;
  savedColors?: string[];
  onSaveColor?: (color: string) => void;
  autosaveStatus?: AutosaveStatus;
  onManualSave?: () => void;
  onExportJSON: () => void;
  onExportPNG: (options: { background: 'light' | 'dark' | 'transparent'; scale: number }) => void;
  onImportJSON: (e: ChangeEvent<HTMLInputElement>) => void;
}

export const CanvasToolbar: FC<CanvasToolbarProps> = ({
  onBack,
  mindMapName = 'Untitled Mind Map',
  canvasState,
  onZoomReset,
  onZoomChange,
  onPanReset,
  onColorChange,
  onStrokeWidthChange,
  onToolChange,
  onUndo,
  onRedo,
  onClear,
  clearConfirmation,
  isConnectionMode,
  onToggleConnectionMode,
  canUndo,
  canRedo,
  savedColors = [],
  onSaveColor,
  autosaveStatus,
  onManualSave,
  onExportJSON,
  onExportPNG,
  onImportJSON,
}) => {
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  return (
    <header className="flex flex-col gap-2 p-2.5 bg-card/90 backdrop-blur-md border-b shadow-xs select-none">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        {/* Left Section: Back, Map Name, Autosave */}
        <div className="flex items-center gap-2.5">
          {onBack && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onBack}
              className="h-8 px-2 text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
              title="Back to Dashboard"
            >
              <ArrowLeft className="h-4 w-4 mr-1" />
              <span className="hidden sm:inline text-xs font-medium">Dashboard</span>
            </Button>
          )}

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 bg-muted/50 rounded-lg px-2.5 py-1 border border-border/40 max-w-44 sm:max-w-64">
              <Brain className="w-3.5 h-3.5 text-primary shrink-0" />
              <span className="text-xs font-semibold truncate text-foreground">
                {mindMapName}
              </span>
            </div>

            {autosaveStatus && (
              <AutosaveIndicator
                isSaving={autosaveStatus.isSaving}
                lastSaved={autosaveStatus.lastSaved}
                isError={autosaveStatus.isError}
                errorMessage={autosaveStatus.errorMessage}
                onManualSave={onManualSave}
              />
            )}
          </div>
        </div>

        {/* Center Section: Core Tools */}
        <div className="flex items-center gap-1.5 bg-muted/40 p-1 rounded-xl border border-border/50">
          {/* Neuron / Select tool */}
          <Button
            variant={canvasState.tool === 'neuron' && !isConnectionMode ? 'default' : 'ghost'}
            size="sm"
            onClick={() => {
              if (isConnectionMode) onToggleConnectionMode();
              onToolChange('neuron');
            }}
            className={cn('h-7 px-2.5 text-xs font-medium cursor-pointer')}
            title="Neuron Mode"
          >
            Neuron
          </Button>

          {/* Pen tool toggle */}
          <Button
            variant={canvasState.tool === 'pen' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => {
              if (isConnectionMode) onToggleConnectionMode();
              onToolChange(canvasState.tool === 'pen' ? 'neuron' : 'pen');
            }}
            className={cn('h-7 px-2.5 text-xs font-medium cursor-pointer flex items-center gap-1')}
            title="Pen Tool (N)"
          >
            <Pen className="w-3 h-3" />
            <span>Pen</span>
          </Button>

          {/* Connection tool toggle */}
          <Button
            variant={isConnectionMode ? 'default' : 'ghost'}
            size="sm"
            onClick={onToggleConnectionMode}
            className={cn('h-7 px-2.5 text-xs font-medium cursor-pointer flex items-center gap-1')}
            title="Connection Mode (C)"
          >
            <Link className="w-3 h-3" />
            <span>Connect</span>
          </Button>

          <div className="w-px h-4 bg-border/60 mx-0.5" />

          {/* Undo / Redo */}
          <Button
            variant="ghost"
            size="icon"
            onClick={onUndo}
            disabled={!canUndo}
            className="h-7 w-7 text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
            title="Undo (Ctrl+Z)"
          >
            <Undo className="w-3.5 h-3.5" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={onRedo}
            disabled={!canRedo}
            className="h-7 w-7 text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
            title="Redo (Ctrl+Y)"
          >
            <Redo className="w-3.5 h-3.5" />
          </Button>

          <div className="w-px h-4 bg-border/60 mx-0.5" />

          {/* Global Color picker */}
          <ColorPicker
            value={canvasState.color}
            onChange={onColorChange}
            savedColors={savedColors}
            onSaveColor={onSaveColor}
          />
        </div>

        {/* Right Section: Zoom, Actions, Export, Shortcuts */}
        <div className="flex items-center gap-1.5 ml-auto">
          <ZoomControls
            canvasState={canvasState}
            onZoomReset={onZoomReset}
            onZoomChange={onZoomChange}
            size="sm"
          />

          <Button
            variant="outline"
            size="icon"
            onClick={onPanReset}
            className="h-8 w-8 text-muted-foreground hover:text-foreground cursor-pointer"
            title="Center & Fit Content (F)"
          >
            <Focus className="w-3.5 h-3.5" />
          </Button>

          <Button
            variant="outline"
            size="icon"
            onClick={onClear}
            className={cn(
              'h-8 w-8 transition-colors cursor-pointer',
              clearConfirmation
                ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90 border-destructive'
                : 'text-muted-foreground hover:text-destructive'
            )}
            title={clearConfirmation ? 'Click again to confirm clear' : 'Clear Canvas (X)'}
          >
            {clearConfirmation ? <Check className="w-3.5 h-3.5" /> : <Trash2 className="w-3.5 h-3.5" />}
          </Button>

          <div className="w-px h-5 bg-border/60 mx-1" />

          {/* Import JSON button */}
          <label className="cursor-pointer">
            <input
              type="file"
              accept=".json,.mindmap"
              onChange={onImportJSON}
              className="hidden"
            />
            <div
              className="inline-flex items-center justify-center h-8 px-2.5 rounded-lg border border-input bg-background shadow-xs hover:bg-accent text-xs font-medium transition-colors cursor-pointer text-muted-foreground hover:text-foreground"
              title="Import Mind Map JSON"
            >
              <Upload className="w-3.5 h-3.5 mr-1" />
              <span className="hidden md:inline">Import</span>
            </div>
          </label>

          {/* Export Button */}
          <Button
            variant="default"
            size="sm"
            onClick={() => setExportOpen(true)}
            className="h-8 px-2.5 text-xs font-medium cursor-pointer shadow-sm"
          >
            <Download className="w-3.5 h-3.5 mr-1" />
            <span>Export</span>
          </Button>

          {/* Shortcuts Info */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShortcutsOpen(true)}
            className="h-8 w-8 text-muted-foreground hover:text-foreground cursor-pointer"
            title="Keyboard Shortcuts (?)"
          >
            <HelpCircle className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <ShortcutsModal open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
      <ExportDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        onExportJSON={onExportJSON}
        onExportPNG={onExportPNG}
        mindMapName={mindMapName}
      />
    </header>
  );
};
