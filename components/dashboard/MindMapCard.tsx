'use client';

import { FC } from 'react';
import Link from 'next/link';
import {
  Calendar,
  Layers,
  MoreVertical,
  Pencil,
  Copy,
  Trash2,
  Download,
  Brain,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { MindMapSummary } from '@/lib/canvas/types';

interface MindMapCardProps {
  map: MindMapSummary;
  onRename: (map: MindMapSummary) => void;
  onDuplicate: (mapId: string) => void;
  onDelete: (mapId: string) => void;
  onExport: (mapId: string) => void;
}

export const MindMapCard: FC<MindMapCardProps> = ({
  map,
  onRename,
  onDuplicate,
  onDelete,
  onExport,
}) => {
  const formattedDate = new Date(map.updatedAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <Card className="group relative overflow-hidden transition-all duration-200 hover:shadow-lg hover:border-primary/50 hover:translate-y-[-2px] flex flex-col justify-between">
      <Link href={`/map/${map.id}`} className="absolute inset-0 z-0" aria-label={`Open ${map.name}`} />

      <CardHeader className="p-5 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0 group-hover:scale-105 transition-transform">
              <Brain className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <CardTitle className="text-base font-bold text-foreground group-hover:text-primary transition-colors line-clamp-1">
                {map.name}
              </CardTitle>
              <CardDescription className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Calendar className="w-3.5 h-3.5" />
                <span>Updated {formattedDate}</span>
              </CardDescription>
            </div>
          </div>

          {/* Context Popover Menu */}
          <div className="relative z-10">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-muted-foreground hover:text-foreground cursor-pointer"
                  onClick={(e) => e.stopPropagation()}
                >
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-44 p-1.5 rounded-xl shadow-lg border">
                <div className="space-y-0.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRename(map);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium rounded-lg hover:bg-muted text-foreground transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>Rename</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDuplicate(map.id);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium rounded-lg hover:bg-muted text-foreground transition-colors cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>Duplicate</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onExport(map.id);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium rounded-lg hover:bg-muted text-foreground transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>Export JSON</span>
                  </button>

                  <div className="my-1 border-t" />

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(map.id);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium rounded-lg hover:bg-destructive/10 text-destructive transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </CardHeader>

      <CardFooter className="p-5 pt-3 border-t bg-muted/20 flex items-center justify-between text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5" />
          <span>{map.elementCount} elements</span>
        </span>
        <span className="font-medium text-primary text-xs group-hover:underline">Open Map &rarr;</span>
      </CardFooter>
    </Card>
  );
};
