"use client";

import { create } from "zustand";
import { db } from "@/lib/db";
import { fetchEventsByRelayAndDate } from "@/lib/nostr";
import type { DeckFilterKind, GameState, SavedCard, Stack } from "@/types";
const DEFAULT_RELAY = "wss://cyberspace.nostr1.com";
const DEFAULT_RELAY = "wss://relay.damus.io";

function makeStackId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `stack-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

const defaultDate = new Date();

function getDayStamp(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getDayCompletionStorageKey(relay: string, date: Date) {
  return `nostr-cards:day-complete:${relay}:${getDayStamp(date)}`;
}

function readDayCompletion(relay: string, date: Date) {
  if (typeof window === "undefined") {
    return false;
  }
  return window.localStorage.getItem(getDayCompletionStorageKey(relay, date)) === "1";
}

function writeDayCompletion(relay: string, date: Date, complete: boolean) {
  if (typeof window === "undefined") {
    return;
  }
  const key = getDayCompletionStorageKey(relay, date);
  if (complete) {
    window.localStorage.setItem(key, "1");
    return;
  }
  window.localStorage.removeItem(key);
}

function getRemainingDeckCount(
  events: GameState["events"],
  currentIndex: number,
  filterKind: DeckFilterKind,
) {
  return events.slice(currentIndex).filter((event) => filterKind === "all" || event.kind === filterKind)
    .length;
}

export const useGameStore = create<GameState>((set, get) => ({
  relay: DEFAULT_RELAY,
  date: defaultDate,
  events: [],
  currentIndex: 0,
  drawnCard: null,
  savedCards: [],
  stacks: [],
  isDrawing: false,
  status: "idle",
  error: null,
  discardAnimating: false,
  deckCount: 0,
  filterKind: "all",
  dayComplete: false,
  discardedForDay: [],

  setRelay: (relay) => set({ relay, dayComplete: false, discardedForDay: [] }),
  setDate: (date) => set({ date, dayComplete: false, discardedForDay: [] }),
  setFilterKind: (filterKind) =>
    set((state) => ({
      filterKind,
      deckCount: getRemainingDeckCount(state.events, state.currentIndex, filterKind),
    })),

  loadSavedCards: async () => {
    const cards = await db.savedCards.toArray();
    const stacksMap = new Map<string, Stack>();
    cards.forEach((card) => {
      if (!card.stackId) {
        return;
      }
      const stack = stacksMap.get(card.stackId) ?? {
        id: card.stackId,
        cardIds: [],
        positionX: card.positionX,
        positionY: card.positionY,
      };
      stack.cardIds.push(card.id);
      if (stack.cardIds.length === 1) {
        stack.positionX = card.positionX;
        stack.positionY = card.positionY;
      }
      stacksMap.set(card.stackId, stack);
    });
    set({ savedCards: cards, stacks: [...stacksMap.values()] });
  },

  fetchEvents: async () => {
    const { relay, date } = get();
    set({
      status: "loading",
      error: null,
      events: [],
      currentIndex: 0,
      drawnCard: null,
      deckCount: 0,
      filterKind: "all",
      dayComplete: false,
      discardedForDay: [],
    });
    try {
      const events = await fetchEventsByRelayAndDate(relay, date);
      set({
        status: "idle",
        events,
        currentIndex: 0,
        deckCount: getRemainingDeckCount(events, 0, "all"),
        dayComplete: readDayCompletion(relay, date),
      });
    } catch (error) {
      set({
        status: "error",
        error: error instanceof Error ? error.message : "Failed to fetch events",
        dayComplete: false,
      });
    }
  },

  drawCard: () => {
    const { events, currentIndex, filterKind, relay, date } = get();
    const nextIndex = events.findIndex(
      (event, idx) => idx >= currentIndex && (filterKind === "all" || event.kind === filterKind),
    );
    if (nextIndex === -1) {
      writeDayCompletion(relay, date, true);
      set({ deckCount: 0, dayComplete: true });
      return;
    }
    const nextDeckCount = getRemainingDeckCount(events, nextIndex + 1, filterKind);
    const nextDayComplete = nextDeckCount <= 0;
    if (nextDayComplete) {
      writeDayCompletion(relay, date, true);
    }
    set({
      drawnCard: events[nextIndex],
      currentIndex: nextIndex + 1,
      isDrawing: true,
      deckCount: nextDeckCount,
      dayComplete: nextDayComplete,
      discardAnimating: false,
    });
  },

  reshuffleDay: () => {
    const { discardedForDay, savedCards, filterKind, relay, date } = get();
    const collectedIds = new Set(savedCards.map((card) => card.id));
    const reshuffled = discardedForDay.filter((event) => !collectedIds.has(event.id));
    const nextDeckCount = getRemainingDeckCount(reshuffled, 0, filterKind);
    writeDayCompletion(relay, date, false);
    set({
      events: reshuffled,
      currentIndex: 0,
      drawnCard: null,
      isDrawing: false,
      discardAnimating: false,
      deckCount: nextDeckCount,
      dayComplete: false,
    });
  },

  saveCard: async (position = { x: 0, y: 0 }) => {
    const { drawnCard, savedCards, discardedForDay } = get();
    if (!drawnCard) {
      return;
    }
    const card: SavedCard = {
      id: drawnCard.id,
      kind: drawnCard.kind,
      eventData: drawnCard,
      positionX: position.x,
      positionY: position.y,
      stackId: null,
      savedAt: new Date(),
    };
    await db.savedCards.put(card);
    set({
      savedCards: [...savedCards.filter((c) => c.id !== card.id), card],
      discardedForDay: discardedForDay.filter((entry) => entry.id !== card.id),
      drawnCard: null,
      isDrawing: false,
      discardAnimating: false,
    });
  },

  discardCard: () => {
    const { drawnCard } = get();
    if (!drawnCard) {
      return;
    }
    set({ discardAnimating: true });
    const discarded = drawnCard;
    window.setTimeout(() => {
      set((state) => ({
        drawnCard: null,
        isDrawing: false,
        discardAnimating: false,
        discardedForDay: state.discardedForDay.some((entry) => entry.id === discarded.id)
          ? state.discardedForDay
          : [...state.discardedForDay, discarded],
      }));
    }, 420);
  },

  moveCard: async (id, position) => {
    const { savedCards } = get();
    const updated = savedCards.map((card) =>
      card.id === id
        ? { ...card, positionX: position.x, positionY: position.y, stackId: null }
        : card,
    );
    set({ savedCards: updated });
    const changed = updated.find((card) => card.id === id);
    if (changed) {
      await db.savedCards.put(changed);
    }
  },

  moveStack: async (stackId, position) => {
    const { stacks, savedCards } = get();
    const stack = stacks.find((entry) => entry.id === stackId);
    if (!stack) {
      return;
    }
    const movedStacks = stacks.map((entry) =>
      entry.id === stackId
        ? { ...entry, positionX: position.x, positionY: position.y }
        : entry,
    );
    const movedCards = savedCards.map((card) => {
      const offsetIndex = stack.cardIds.indexOf(card.id);
      if (offsetIndex === -1) {
        return card;
      }
      return {
        ...card,
        positionX: position.x + offsetIndex * 0.07,
        positionY: position.y - offsetIndex * 0.07,
      };
    });
    set({ stacks: movedStacks, savedCards: movedCards });
    await Promise.all(
      movedCards
        .filter((card) => card.stackId === stackId)
        .map((card) => db.savedCards.put(card)),
    );
  },

  addToStack: async (cardId, targetCardId) => {
    const { savedCards, stacks } = get();
    if (cardId === targetCardId) {
      return;
    }
    const card = savedCards.find((entry) => entry.id === cardId);
    const target = savedCards.find((entry) => entry.id === targetCardId);
    if (!card || !target) {
      return;
    }

    const existingTargetStack = target.stackId
      ? stacks.find((entry) => entry.id === target.stackId)
      : null;

    const stackId = existingTargetStack?.id ?? makeStackId();
    const baseX = existingTargetStack?.positionX ?? target.positionX;
    const baseY = existingTargetStack?.positionY ?? target.positionY;
    const cardIds = existingTargetStack
      ? [...existingTargetStack.cardIds]
      : [target.id];

    if (!cardIds.includes(card.id)) {
      cardIds.push(card.id);
    }

    const newStack: Stack = {
      id: stackId,
      cardIds,
      positionX: baseX,
      positionY: baseY,
    };

    const newStacks = [
      ...stacks.filter((entry) => entry.id !== stackId),
      newStack,
    ];
    const newCards = savedCards.map((entry) => {
      const index = cardIds.indexOf(entry.id);
      if (index === -1) {
        return entry;
      }
      return {
        ...entry,
        stackId,
        positionX: baseX + index * 0.07,
        positionY: baseY - index * 0.07,
      };
    });

    set({ stacks: newStacks, savedCards: newCards });
    await Promise.all(
      newCards
        .filter((entry) => entry.stackId === stackId)
        .map((entry) => db.savedCards.put(entry)),
    );
  },

  removeFromStack: async (cardId) => {
    const { stacks, savedCards } = get();
    const card = savedCards.find((entry) => entry.id === cardId);
    if (!card?.stackId) {
      return;
    }
    const stack = stacks.find((entry) => entry.id === card.stackId);
    if (!stack) {
      return;
    }
    const remaining = stack.cardIds.filter((id) => id !== cardId);
    const newStacks =
      remaining.length <= 1
        ? stacks.filter((entry) => entry.id !== stack.id)
        : stacks.map((entry) =>
            entry.id === stack.id ? { ...entry, cardIds: remaining } : entry,
          );

    const nextCards = savedCards.map((entry) => {
      if (entry.id === cardId) {
        return { ...entry, stackId: null };
      }
      if (entry.stackId !== stack.id) {
        return entry;
      }
      if (remaining.length <= 1) {
        return { ...entry, stackId: null };
      }
      const index = remaining.indexOf(entry.id);
      return {
        ...entry,
        positionX: stack.positionX + index * 0.07,
        positionY: stack.positionY - index * 0.07,
      };
    });

    set({ stacks: newStacks, savedCards: nextCards });
    await Promise.all(
      nextCards
        .filter((entry) => entry.id === cardId || entry.stackId === stack.id)
        .map((entry) => db.savedCards.put(entry)),
    );
  },

  deleteCard: async (id) => {
    const { savedCards } = get();
    await db.savedCards.delete(id);
    set({ savedCards: savedCards.filter((card) => card.id !== id) });
  },
}));
