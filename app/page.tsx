'use client';

import { useState, useEffect, useMemo, useCallback, ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus,
  Search,
  Upload,
  Brain,
  Moon,
  Sun,
  Laptop,
  Sparkles,
  ArrowUpDown,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { MindMapCard } from '@/components/dashboard/MindMapCard';
import { CreateMapDialog } from '@/components/dashboard/CreateMapDialog';
import { useTheme } from '@/components/theme/theme-provider';
import { localStorageAdapter } from '@/lib/storage/local-storage';
import { INITIAL_TEMPLATES, TemplateDefinition } from '@/lib/storage/initial-templates';
import { parseMindMapJSON } from '@/lib/utils/import-utils';
import { exportMindMapToJSON } from '@/lib/utils/export-utils';
import { MindMapSummary } from '@/lib/canvas/types';

export default function DashboardPage() {
  const router = useRouter();
  const { setTheme, resolvedTheme } = useTheme();

  const [maps, setMaps] = useState<MindMapSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'updated' | 'name' | 'elements'>('updated');

  // Modals state
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [renameDialogOpen, setRenameDialogOpen] = useState(false);
  const [mapToRename, setMapToRename] = useState<MindMapSummary | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [mapToDeleteId, setMapToDeleteId] = useState<string | null>(null);

  const loadMaps = useCallback(async () => {
    setLoading(true);
    try {
      const list = await localStorageAdapter.listMaps();
      setMaps(list);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    localStorageAdapter.listMaps().then((list) => {
      if (mounted) {
        setMaps(list);
        setLoading(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Filter & Sort
  const filteredMaps = useMemo(() => {
    const result = maps.filter((m) =>
      m.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    if (sortBy === 'name') {
      result.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'elements') {
      result.sort((a, b) => b.elementCount - a.elementCount);
    } else {
      result.sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
    }

    return result;
  }, [maps, searchQuery, sortBy]);

  // Actions
  const handleCreateMap = async (name: string, template: TemplateDefinition | null) => {
    const created = await localStorageAdapter.createMap({
      name,
      elements: template ? template.data : undefined,
    });
    router.push(`/map/${created.id}`);
  };

  const handleDuplicateMap = async (mapId: string) => {
    await localStorageAdapter.duplicateMap(mapId);
    loadMaps();
  };

  const handleExportMap = async (mapId: string) => {
    const fullMap = await localStorageAdapter.getMap(mapId);
    if (fullMap) {
      exportMindMapToJSON(fullMap.elements, fullMap.name);
    }
  };

  const handleImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const content = event.target?.result as string;
      const result = parseMindMapJSON(content);
      if (result.success && result.data) {
        const created = await localStorageAdapter.createMap({
          name: result.name || file.name.replace(/\.(json|mindmap)$/, ''),
          elements: result.data,
        });
        router.push(`/map/${created.id}`);
      } else {
        alert(result.error || 'Failed to import mind map');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleRenameConfirm = async () => {
    if (!mapToRename || !renameValue.trim()) return;
    await localStorageAdapter.updateMap(mapToRename.id, {
      name: renameValue.trim(),
    });
    setRenameDialogOpen(false);
    loadMaps();
  };

  const handleDeleteConfirm = async () => {
    if (!mapToDeleteId) return;
    await localStorageAdapter.deleteMap(mapToDeleteId);
    setDeleteConfirmOpen(false);
    setMapToDeleteId(null);
    loadMaps();
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Top Header */}
      <header className="border-b bg-card/80 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center text-primary-foreground shadow-md shadow-primary/20">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold text-base tracking-tight">MindMapper</span>
              <span className="text-[10px] ml-2 px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-mono font-medium">
                Local-First
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Theme selector */}
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground">
                  {resolvedTheme === 'dark' ? (
                    <Moon className="w-4 h-4" />
                  ) : (
                    <Sun className="w-4 h-4" />
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-36 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium rounded-lg hover:bg-muted text-foreground cursor-pointer"
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium rounded-lg hover:bg-muted text-foreground cursor-pointer"
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>Dark</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('system')}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium rounded-lg hover:bg-muted text-foreground cursor-pointer"
                >
                  <Laptop className="w-3.5 h-3.5" />
                  <span>System</span>
                </button>
              </PopoverContent>
            </Popover>

            {/* Import Button */}
            <label className="cursor-pointer">
              <input
                type="file"
                accept=".json,.mindmap"
                onChange={handleImportFile}
                className="hidden"
              />
              <div className="inline-flex items-center justify-center h-9 px-3 rounded-lg border border-input bg-background shadow-xs hover:bg-accent text-xs font-medium transition-colors cursor-pointer text-muted-foreground hover:text-foreground">
                <Upload className="w-4 h-4 mr-1.5" />
                <span className="hidden sm:inline">Import</span>
              </div>
            </label>

            {/* New Map CTA */}
            <Button
              onClick={() => setCreateDialogOpen(true)}
              className="h-9 px-3.5 text-xs font-semibold shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4 mr-1" />
              <span>New Map</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Hero Banner with Quick Templates */}
        <section className="rounded-2xl border bg-gradient-to-br from-primary/5 via-card to-card p-6 sm:p-8 relative overflow-hidden shadow-xs">
          <div className="max-w-2xl space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Visual Brainstorming & Neural Mind Mapping
            </h1>
            <p className="text-sm text-muted-foreground">
              Organize your thoughts into synaptic neurons, connect concepts with smart curves, and annotate freely with pen tools. 100% private and stored in your browser.
            </p>
          </div>

          {/* Quick template triggers */}
          <div className="mt-6 pt-6 border-t grid grid-cols-1 sm:grid-cols-3 gap-3">
            {INITIAL_TEMPLATES.map((tmpl) => (
              <button
                key={tmpl.id}
                type="button"
                onClick={() => handleCreateMap(tmpl.name, tmpl)}
                className="p-3 rounded-xl border bg-card/60 hover:bg-card hover:border-primary/40 hover:shadow-sm text-left transition-all cursor-pointer flex items-center justify-between group"
              >
                <div>
                  <h4 className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
                    {tmpl.name}
                  </h4>
                  <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                    {tmpl.description}
                  </p>
                </div>
                <Sparkles className="w-3.5 h-3.5 text-primary opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-2" />
              </button>
            ))}
          </div>
        </section>

        {/* Mind Maps Section */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <h2 className="text-lg font-bold">Your Mind Maps</h2>

            {/* Filter and Sort bar */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search maps..."
                  className="pl-9 h-9 text-xs"
                />
              </div>

              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="h-9 px-2.5 text-xs text-muted-foreground">
                    <ArrowUpDown className="w-3.5 h-3.5 mr-1" />
                    <span className="capitalize">{sortBy}</span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-40 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setSortBy('updated')}
                    className="w-full text-left px-2.5 py-1.5 text-xs font-medium rounded-lg hover:bg-muted text-foreground cursor-pointer"
                  >
                    Recently Updated
                  </button>
                  <button
                    type="button"
                    onClick={() => setSortBy('name')}
                    className="w-full text-left px-2.5 py-1.5 text-xs font-medium rounded-lg hover:bg-muted text-foreground cursor-pointer"
                  >
                    Name (A-Z)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSortBy('elements')}
                    className="w-full text-left px-2.5 py-1.5 text-xs font-medium rounded-lg hover:bg-muted text-foreground cursor-pointer"
                  >
                    Element Count
                  </button>
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {/* Maps Grid */}
          {loading ? (
            <div className="p-12 text-center text-sm text-muted-foreground">Loading mind maps...</div>
          ) : filteredMaps.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredMaps.map((map) => (
                <MindMapCard
                  key={map.id}
                  map={map}
                  onRename={(m) => {
                    setMapToRename(m);
                    setRenameValue(m.name);
                    setRenameDialogOpen(true);
                  }}
                  onDuplicate={handleDuplicateMap}
                  onDelete={(id) => {
                    setMapToDeleteId(id);
                    setDeleteConfirmOpen(true);
                  }}
                  onExport={handleExportMap}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed p-12 text-center space-y-3 bg-muted/10">
              <Brain className="w-12 h-12 text-muted-foreground/40 mx-auto" />
              <div className="space-y-1">
                <h3 className="text-base font-semibold">No mind maps found</h3>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  {searchQuery
                    ? `No mind maps match "${searchQuery}". Try a different search.`
                    : 'Get started by creating your first mind map or loading a starter template.'}
                </p>
              </div>
              <Button onClick={() => setCreateDialogOpen(true)} size="sm" className="mt-2">
                <Plus className="w-4 h-4 mr-1" />
                Create New Map
              </Button>
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t py-6 text-center text-xs text-muted-foreground mt-auto bg-card/40">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>MindMapper - Apache 2.0 Open Source Project</span>
          <span>Zero telemetry. 100% local in your browser.</span>
        </div>
      </footer>

      {/* Modals */}
      <CreateMapDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onCreate={handleCreateMap}
      />

      {/* Rename Dialog */}
      <Dialog open={renameDialogOpen} onOpenChange={setRenameDialogOpen}>
        <DialogContent className="max-w-md bg-card border">
          <DialogHeader>
            <DialogTitle>Rename Mind Map</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="renameInput">Title</Label>
              <Input
                id="renameInput"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleRenameConfirm();
                }}
                autoFocus
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setRenameDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleRenameConfirm} disabled={!renameValue.trim()}>
                Rename
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Alert */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Mind Map?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The mind map and all its contents will be permanently deleted from your browser storage.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
