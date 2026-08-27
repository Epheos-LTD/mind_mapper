import { MindMapElement } from './types';
import { removeConnectionFromArrays } from './canvas-utils';

export interface Command {
  execute(): void;
  undo(): void;
  description: string;
}

export abstract class ElementCommand implements Command {
  abstract execute(): void;
  abstract description: string;

  protected elements: MindMapElement[];
  protected setElements: (elements: MindMapElement[]) => void;

  constructor(elements: MindMapElement[], setElements: (elements: MindMapElement[]) => void) {
    this.elements = [...elements];
    this.setElements = setElements;
  }

  undo(): void {
    this.setElements(this.elements);
  }
}

export class CreateElementCommand extends ElementCommand {
  private newElement: MindMapElement;

  constructor(
    elements: MindMapElement[],
    setElements: (elements: MindMapElement[]) => void,
    newElement: MindMapElement
  ) {
    super(elements, setElements);
    this.newElement = { ...newElement };
  }

  execute(): void {
    this.setElements([...this.elements, this.newElement]);
  }

  get description(): string {
    return `Create ${this.newElement.type}`;
  }
}

export class DeleteElementCommand extends ElementCommand {
  private deletedElement: MindMapElement;

  constructor(
    elements: MindMapElement[],
    setElements: (elements: MindMapElement[]) => void,
    deletedElement: MindMapElement
  ) {
    super(elements, setElements);
    this.deletedElement = { ...deletedElement };
  }

  execute(): void {
    this.setElements(this.elements.filter((el) => el.id !== this.deletedElement.id));
  }

  get description(): string {
    return `Delete ${this.deletedElement.type}`;
  }
}

export class DeleteConnectionCommand extends ElementCommand {
  private deletedConnection: MindMapElement;
  private fromId: string;
  private toId: string;

  constructor(
    elements: MindMapElement[],
    setElements: (elements: MindMapElement[]) => void,
    deletedConnection: MindMapElement
  ) {
    super(elements, setElements);
    this.deletedConnection = { ...deletedConnection };

    if (deletedConnection.startBinding && deletedConnection.endBinding) {
      this.fromId = deletedConnection.startBinding.elementId;
      this.toId = deletedConnection.endBinding.elementId;
    } else {
      this.fromId = '';
      this.toId = '';
    }
  }

  execute(): void {
    const elementsWithoutConnection = this.elements.filter(
      (el) => el.id !== this.deletedConnection.id
    );

    if (this.fromId && this.toId) {
      const updatedElements = removeConnectionFromArrays(
        this.fromId,
        this.toId,
        elementsWithoutConnection
      );
      this.setElements(updatedElements);
    } else {
      this.setElements(elementsWithoutConnection);
    }
  }

  get description(): string {
    return 'Delete connection';
  }
}

export class DeleteNeuronCommand extends ElementCommand {
  private deletedNeuron: MindMapElement;
  private deletedConnections: MindMapElement[];

  constructor(
    elements: MindMapElement[],
    setElements: (elements: MindMapElement[]) => void,
    deletedNeuron: MindMapElement
  ) {
    super(elements, setElements);
    this.deletedNeuron = { ...deletedNeuron };

    this.deletedConnections = elements
      .filter(
        (el) =>
          el.type === 'connection' &&
          el.startBinding &&
          el.endBinding &&
          (el.startBinding.elementId === deletedNeuron.id ||
            el.endBinding.elementId === deletedNeuron.id)
      )
      .map((el) => ({ ...el }));
  }

  execute(): void {
    const elementsToKeep = this.elements.filter(
      (el) =>
        el.id !== this.deletedNeuron.id &&
        !this.deletedConnections.some((conn) => conn.id === el.id)
    );

    let updatedElements = elementsToKeep;
    this.deletedConnections.forEach((connection) => {
      if (connection.startBinding && connection.endBinding) {
        const fromId = connection.startBinding.elementId;
        const toId = connection.endBinding.elementId;
        updatedElements = removeConnectionFromArrays(fromId, toId, updatedElements);
      }
    });

    this.setElements(updatedElements);
  }

  get description(): string {
    return 'Delete neuron';
  }
}

export class UpdateElementCommand extends ElementCommand {
  private elementId: string;
  private newElement: MindMapElement;

  constructor(
    elements: MindMapElement[],
    setElements: (elements: MindMapElement[]) => void,
    elementId: string,
    _oldElement: MindMapElement,
    newElement: MindMapElement
  ) {
    super(elements, setElements);
    this.elementId = elementId;
    this.newElement = { ...newElement };
  }

  execute(): void {
    const newElements = this.elements.map((el) =>
      el.id === this.elementId ? this.newElement : el
    );
    this.setElements(newElements);
  }

  get description(): string {
    return `Update ${this.newElement.type}`;
  }
}

export class DragElementsCommand extends ElementCommand {
  private newElementsMap: Map<string, MindMapElement>;

  constructor(
    elements: MindMapElement[],
    setElements: (elements: MindMapElement[]) => void,
    _oldElements: Map<string, MindMapElement>,
    newElements: Map<string, MindMapElement>
  ) {
    super(elements, setElements);
    this.newElementsMap = new Map(newElements);
  }

  execute(): void {
    const newElements = this.elements.map((el) => {
      const updated = this.newElementsMap.get(el.id);
      return updated || el;
    });
    this.setElements(newElements);
  }

  get description(): string {
    return 'Drag elements';
  }
}

export class ClearAllCommand extends ElementCommand {
  execute(): void {
    this.setElements([]);
  }

  get description(): string {
    return 'Clear all elements';
  }
}

export class HistoryManager {
  private commands: Command[] = [];
  private currentIndex: number = -1;
  private maxHistorySize: number = 50;

  execute(command: Command): void {
    this.commands = this.commands.slice(0, this.currentIndex + 1);
    command.execute();
    this.commands.push(command);
    this.currentIndex++;

    if (this.commands.length > this.maxHistorySize) {
      this.commands.shift();
      this.currentIndex--;
    }
  }

  undo(): boolean {
    if (this.canUndo()) {
      this.commands[this.currentIndex].undo();
      this.currentIndex--;
      return true;
    }
    return false;
  }

  redo(): boolean {
    if (this.canRedo()) {
      this.currentIndex++;
      this.commands[this.currentIndex].execute();
      return true;
    }
    return false;
  }

  canUndo(): boolean {
    return this.currentIndex >= 0;
  }

  canRedo(): boolean {
    return this.currentIndex < this.commands.length - 1;
  }

  clear(): void {
    this.commands = [];
    this.currentIndex = -1;
  }

  getHistoryState(): { commands: string[]; currentIndex: number } {
    return {
      commands: this.commands.map((cmd) => cmd.description),
      currentIndex: this.currentIndex,
    };
  }
}
