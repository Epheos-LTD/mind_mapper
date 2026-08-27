'use client';

import { FC } from 'react';
import { INITIAL_TEMPLATES, TemplateDefinition } from '@/lib/storage/initial-templates';
import { cn } from '@/lib/utils/cn';

interface TemplatePickerProps {
  selectedTemplateId: string | null;
  onSelectTemplate: (template: TemplateDefinition | null) => void;
}

export const TemplatePicker: FC<TemplatePickerProps> = ({
  selectedTemplateId,
  onSelectTemplate,
}) => {
  return (
    <div className="space-y-3">
      <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block">
        Start with a Template
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => onSelectTemplate(null)}
          className={cn(
            'p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between h-28',
            selectedTemplateId === null
              ? 'border-primary bg-primary/5 ring-2 ring-primary/40 shadow-xs'
              : 'border-border bg-card hover:bg-muted/40 hover:border-border/80'
          )}
        >
          <div>
            <h4 className="font-semibold text-sm text-foreground">Blank Canvas</h4>
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
              Start fresh with an empty canvas.
            </p>
          </div>
          <span className="text-[10px] font-mono uppercase text-muted-foreground font-medium">
            0 Elements
          </span>
        </button>

        {INITIAL_TEMPLATES.map((tmpl) => (
          <button
            key={tmpl.id}
            type="button"
            onClick={() => onSelectTemplate(tmpl)}
            className={cn(
              'p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between h-28',
              selectedTemplateId === tmpl.id
                ? 'border-primary bg-primary/5 ring-2 ring-primary/40 shadow-xs'
                : 'border-border bg-card hover:bg-muted/40 hover:border-border/80'
            )}
          >
            <div>
              <h4 className="font-semibold text-sm text-foreground">{tmpl.name}</h4>
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                {tmpl.description}
              </p>
            </div>
            <span className="text-[10px] font-mono uppercase text-muted-foreground font-medium">
              {tmpl.data.elements.length} Elements
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
