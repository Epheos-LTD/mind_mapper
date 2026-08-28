'use client';

import { useState, type FC } from 'react';
import { Download, FileJson, Image as ImageIcon } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils/cn';

interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onExportJSON: () => void;
  onExportPNG: (options: { background: 'light' | 'dark' | 'transparent'; scale: number }) => void;
  mindMapName: string;
}

export const ExportDialog: FC<ExportDialogProps> = ({
  open,
  onOpenChange,
  onExportJSON,
  onExportPNG,
  mindMapName,
}) => {
  const [bgType, setBgType] = useState<'light' | 'dark' | 'transparent'>('light');
  const [scale, setScale] = useState<number>(2);

  const handlePNGDownload = () => {
    onExportPNG({ background: bgType, scale });
    onOpenChange(false);
  };

  const handleJSONDownload = () => {
    onExportJSON();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-card border">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Export Mind Map</DialogTitle>
          <DialogDescription>
            Download &ldquo;{mindMapName}&rdquo; as an image or JSON file.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-3">
          {/* PNG Section */}
          <div className="rounded-xl border p-4 bg-muted/20 space-y-3">
            <div className="flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-primary" />
              <h4 className="font-semibold text-sm">Image Export (PNG)</h4>
            </div>

            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Background Style</Label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'light', label: 'Light' },
                  { id: 'dark', label: 'Dark' },
                  { id: 'transparent', label: 'Transparent' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setBgType(item.id as 'light' | 'dark' | 'transparent')}
                    className={cn(
                      'flex items-center justify-center py-1.5 px-2 rounded-lg border text-xs font-medium transition-all cursor-pointer',
                      bgType === item.id
                        ? 'border-primary bg-primary/10 text-primary ring-1 ring-primary'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Resolution</Label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { scale: 1, label: 'Standard (1x)' },
                  { scale: 2, label: 'High-Res Retina (2x)' },
                ].map((item) => (
                  <button
                    key={item.scale}
                    type="button"
                    onClick={() => setScale(item.scale)}
                    className={cn(
                      'flex items-center justify-center py-1.5 px-2 rounded-lg border text-xs font-medium transition-all cursor-pointer',
                      scale === item.scale
                        ? 'border-primary bg-primary/10 text-primary ring-1 ring-primary'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <Button onClick={handlePNGDownload} className="w-full mt-2">
              <Download className="w-4 h-4 mr-2" />
              Download PNG
            </Button>
          </div>

          {/* JSON Section */}
          <div className="rounded-xl border p-4 bg-muted/20 flex items-center justify-between">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <FileJson className="w-5 h-5 text-amber-500" />
                <h4 className="font-semibold text-sm">JSON Data File</h4>
              </div>
              <p className="text-xs text-muted-foreground">
                Download raw mindmap data for backup or importing later.
              </p>
            </div>
            <Button variant="outline" onClick={handleJSONDownload} className="shrink-0">
              <Download className="w-4 h-4 mr-1.5" />
              Save JSON
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
