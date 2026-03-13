"use client";

import { create } from "zustand";
import { db } from "@/lib/db";
import { fetchEventsByRelayAndDate } from "@/lib/nostr";
import type { GameState, SavedCard, Stack } from "@/types";

const DEFAULT_RELAY = "wss://relay.damus.io";

function makeStackId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `stack-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

const defaultDate = new Date();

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

  setRelay: (relay) => set({ relay }),
  setDate: (date) => set({ date }),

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
    });
    try {
      const events = await fetchEventsByRelayAndDate(relay, date);
      set({
        status: "idle",
        events,
        currentIndex: 0,
        deckCount: events.length,
      });
    } catch (error) {
      set({
        status: "error",
        error: error instanceof Error ? error.message : "Failed to fetch events",
      });
    }
  },

  drawCard: () => {
    const { events, currentIndex, isDrawing } = get();
    if (isDrawing || currentIndex >= events.length) {
      return;
    }
    set({
      drawnCard: events[currentIndex],
      currentIndex: currentIndex + 1,
      isDrawing: true,
      deckCount: events.length - (currentIndex + 1),
      discardAnimating: false,
    });
  },

  saveCard: async (position = { x: 0, y: 0 }) => {
    const { drawnCard, savedCards } = get();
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
    window.setTimeout(() => {
      set({ drawnCard: null, isDrawing: false, discardAnimating: false });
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
