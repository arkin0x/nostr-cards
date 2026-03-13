export type ResourceType =
  | "void"
  | "bit"
  | "heat"
  | "crypt"
  | "life"
  | "ice"
  | "entropy"
  | "spirit";

export interface NostrEvent {
  id: string;
  pubkey: string;
  kind: number;
  created_at: number;
  content: string;
  tags: string[][];
  sig: string;
}

export interface EventMetadata {
  name?: string;
  display_name?: string;
  about?: string;
  picture?: string;
  nip05?: string;
}

export interface CardCost {
  [key: string]: number;
}

export interface CardStats {
  power: number;
  cost: CardCost;
  dominantResource: ResourceType;
}

export interface SavedCard {
  id: string;
  kind: number;
  eventData: NostrEvent;
  positionX: number;
  positionY: number;
  stackId: string | null;
  savedAt: Date;
}

export interface Stack {
  id: string;
  cardIds: string[];
  positionX: number;
  positionY: number;
}

export interface SettingRecord {
  key: string;
  value: string;
}

export interface DeckRecord {
  id?: number;
  name: string;
  cardIds: string[];
}
export type DeckFilterKind = "all" | 0 | 1 | 7;

export interface GameState {
  relay: string;
  date: Date;
  events: NostrEvent[];
  currentIndex: number;
  drawnCard: NostrEvent | null;
  savedCards: SavedCard[];
  stacks: Stack[];
  isDrawing: boolean;
  status: "idle" | "loading" | "error";
  error: string | null;
  discardAnimating: boolean;
  deckCount: number;
  filterKind: DeckFilterKind;
  dayComplete: boolean;
  discardedForDay: NostrEvent[];
  setRelay: (relay: string) => void;
  setDate: (date: Date) => void;
  setFilterKind: (filterKind: DeckFilterKind) => void;
  loadSavedCards: () => Promise<void>;
  fetchEvents: () => Promise<void>;
  drawCard: () => void;
  reshuffleDay: () => void;
  saveCard: (position?: { x: number; y: number }) => Promise<void>;
  discardCard: () => void;
  moveCard: (id: string, position: { x: number; y: number }) => Promise<void>;
  moveStack: (
    stackId: string,
    position: { x: number; y: number },
  ) => Promise<void>;
  addToStack: (cardId: string, targetCardId: string) => Promise<void>;
  removeFromStack: (cardId: string) => Promise<void>;
  deleteCard: (id: string) => Promise<void>;
}
