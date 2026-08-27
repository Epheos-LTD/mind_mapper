'use client';

import { FC, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TemplatePicker } from './TemplatePicker';
import { TemplateDefinition } from '@/lib/storage/initial-templates';

interface CreateMapDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (name: string, template: TemplateDefinition | null) => Promise<void>;
}

export const CreateMapDialog: FC<CreateMapDialogProps> = ({
  open,
  onOpenChange,
  onCreate,
}) => {
  const [name, setName] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateDefinition | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const finalName = name.trim() || selectedTemplate?.name || 'Untitled Mind Map';
    setIsSubmitting(true);
    try {
      await onCreate(finalName, selectedTemplate);
      setName('');
      setSelectedTemplate(null);
      onOpenChange(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl bg-card border">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Create New Mind Map</DialogTitle>
          <DialogDescription>
            Give your map a title and pick an optional starter template.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 py-2">
          <div className="space-y-2">
            <Label htmlFor="mapName" className="text-sm font-medium">
              Mind Map Name
            </Label>
            <Input
              id="mapName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={selectedTemplate ? selectedTemplate.name : 'e.g. Q4 Product Roadmap, Idea Sandbox...'}
              className="h-10 text-sm"
              autoFocus
            />
          </div>

          <TemplatePicker
            selectedTemplateId={selectedTemplate ? selectedTemplate.id : null}
            onSelectTemplate={(tmpl) => {
              setSelectedTemplate(tmpl);
              if (tmpl && !name) {
                setName(tmpl.name);
              }
            }}
          />

          <div className="flex items-center justify-end gap-2 pt-2 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Creating...' : 'Create Mind Map'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
