'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Brain, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MindMapperCanvas } from '@/components/canvas/MindMapperCanvas';
import { useTheme } from '@/components/theme/theme-provider';
import { localStorageAdapter } from '@/lib/storage/local-storage';
import { MindMapData, MindMapSceneData, MindMapperCanvasRef, AutosaveStatus } from '@/lib/canvas/types';

export default function MindMapEditorPage() {
  const params = useParams();
  const router = useRouter();
  const mindMapId = params.id as string;

  const { resolvedTheme } = useTheme();
  const canvasRef = useRef<MindMapperCanvasRef>(null);

  const [mapData, setMapData] = useState<MindMapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const [autosaveStatus, setAutosaveStatus] = useState<AutosaveStatus>({
    isSaving: false,
    lastSaved: new Date(),
    isError: false,
    errorMessage: '',
  });

  const autosaveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Load map on mount
  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const data = await localStorageAdapter.getMap(mindMapId);
        if (!data) {
          setError(`Mind map with ID "${mindMapId}" was not found.`);
        } else {
          setMapData(data);
          setAutosaveStatus((prev) => ({ ...prev, lastSaved: new Date(data.updatedAt) }));
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load mind map');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [mindMapId]);

  // Unsaved changes beforeunload warning
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = 'You have unsaved changes. Are you sure you want to leave?';
        return e.returnValue;
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  // Perform save
  const performSave = useCallback(
    async (sceneData?: MindMapSceneData) => {
      if (!mapData) return;
      const dataToSave = sceneData || (canvasRef.current ? canvasRef.current.getCanvasData() : mapData.elements);

      setAutosaveStatus((prev) => ({ ...prev, isSaving: true, isError: false }));

      try {
        const updated = await localStorageAdapter.updateMap(mindMapId, {
          elements: dataToSave,
        });
        setMapData(updated);
        setAutosaveStatus({
          isSaving: false,
          lastSaved: new Date(),
          isError: false,
          errorMessage: '',
        });
        setHasUnsavedChanges(false);
      } catch (err: unknown) {
        setAutosaveStatus({
          isSaving: false,
          lastSaved: new Date(),
          isError: true,
          errorMessage: err instanceof Error ? err.message : 'Auto-save failed',
        });
      }
    },
    [mapData, mindMapId]
  );

  // Handle scene change with debounced auto-save
  const handleSceneChange = useCallback(() => {
    setHasUnsavedChanges(true);

    if (autosaveTimeoutRef.current) {
      clearTimeout(autosaveTimeoutRef.current);
    }

    autosaveTimeoutRef.current = setTimeout(() => {
      if (canvasRef.current) {
        const currentScene = canvasRef.current.getCanvasData();
        performSave(currentScene);
      }
    }, 1500);
  }, [performSave]);

  const handleBack = () => {
    if (hasUnsavedChanges && canvasRef.current) {
      performSave();
    }
    router.push('/');
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-background flex items-center justify-center">
        <div className="text-center space-y-3">
          <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground font-medium">Loading canvas...</p>
        </div>
      </div>
    );
  }

  if (error || !mapData) {
    return (
      <div className="fixed inset-0 bg-background flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center space-y-4 p-8 rounded-2xl border bg-card shadow-lg">
          <Brain className="w-12 h-12 text-destructive mx-auto" />
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-foreground">Mind Map Not Found</h2>
            <p className="text-sm text-muted-foreground">
              {error || 'The requested mind map could not be loaded.'}
            </p>
          </div>
          <Button onClick={() => router.push('/')} className="mt-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-background overflow-hidden">
      <MindMapperCanvas
        ref={canvasRef}
        initialData={mapData.elements}
        onSceneChange={handleSceneChange}
        onBack={handleBack}
        mindMapName={mapData.name}
        autosaveStatus={autosaveStatus}
        onManualSave={() => performSave()}
        theme={resolvedTheme}
        className="w-full h-full"
      />
    </div>
  );
}
