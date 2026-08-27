import { describe, it, expect, vi } from 'vitest';
import {
  HistoryManager,
  CreateElementCommand,
  DeleteElementCommand,
  UpdateElementCommand,
} from '../lib/canvas/history-manager';
import { MindMapElement } from '../lib/canvas/types';

describe('HistoryManager', () => {
  it('executes commands and supports undo/redo', () => {
    const history = new HistoryManager();
    let currentElements: MindMapElement[] = [];
    const setElements = vi.fn((els: MindMapElement[]) => {
      currentElements = els;
    });

    const el1: MindMapElement = {
      id: 'node-1',
      type: 'neuron',
      x: 100,
      y: 100,
      color: '#3b82f6',
      strokeWidth: 3,
      text: 'Node 1',
    };

    // 1. Create Element
    const createCmd = new CreateElementCommand(currentElements, setElements, el1);
    history.execute(createCmd);

    expect(setElements).toHaveBeenCalledWith([el1]);
    expect(history.canUndo()).toBe(true);
    expect(history.canRedo()).toBe(false);

    // 2. Undo
    history.undo();
    expect(setElements).toHaveBeenLastCalledWith([]);
    expect(history.canUndo()).toBe(false);
    expect(history.canRedo()).toBe(true);

    // 3. Redo
    history.redo();
    expect(setElements).toHaveBeenLastCalledWith([el1]);
    expect(history.canUndo()).toBe(true);
  });

  it('handles update and delete commands properly', () => {
    const history = new HistoryManager();
    const el1: MindMapElement = {
      id: 'node-1',
      type: 'neuron',
      x: 100,
      y: 100,
      color: '#3b82f6',
      strokeWidth: 3,
      text: 'Original Text',
    };

    let elements = [el1];
    const setElements = (els: MindMapElement[]) => {
      elements = els;
    };

    const updatedEl1 = { ...el1, text: 'Updated Text' };
    const updateCmd = new UpdateElementCommand(elements, setElements, el1.id, el1, updatedEl1);
    history.execute(updateCmd);

    expect(elements[0].text).toBe('Updated Text');

    history.undo();
    expect(elements[0].text).toBe('Original Text');
  });
});
