'use client';

import { FC } from 'react';
import { CheckCircle2, Loader2, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

interface AutosaveIndicatorProps {
  isSaving: boolean;
  lastSaved: Date;
  isError: boolean;
  errorMessage?: string;
  className?: string;
  onManualSave?: () => void;
}

export const AutosaveIndicator: FC<AutosaveIndicatorProps> = ({
  isSaving,
  lastSaved,
  isError,
  errorMessage,
  className,
  onManualSave,
}) => {
  return (
    <div className={cn('flex items-center gap-1.5 text-xs select-none', className)}>
      {isSaving ? (
        <span className="flex items-center gap-1 text-blue-500">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          <span className="hidden sm:inline font-medium">Saving...</span>
        </span>
      ) : isError ? (
        <span className="flex items-center gap-1 text-destructive" title={errorMessage}>
          <AlertCircle className="w-3.5 h-3.5" />
          <span className="hidden sm:inline font-medium">Save failed</span>
          {onManualSave && (
            <button
              type="button"
              onClick={onManualSave}
              className="underline hover:text-destructive-foreground ml-1 cursor-pointer"
            >
              Retry
            </button>
          )}
        </span>
      ) : (
        <span
          className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400"
          title={`Last saved: ${lastSaved.toLocaleTimeString()}`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline text-muted-foreground font-medium">
            Saved
          </span>
        </span>
      )}
    </div>
  );
};

export default AutosaveIndicator;
