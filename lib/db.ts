import Dexie, { type EntityTable } from "dexie";
import type { DeckRecord, SavedCard, SettingRecord } from "@/types";

export const db = new Dexie("NostrDeckDB") as Dexie & {
  savedCards: EntityTable<SavedCard, "id">;
  decks: EntityTable<DeckRecord, "id">;
  settings: EntityTable<SettingRecord, "key">;
};

db.version(1).stores({
  savedCards: "id, kind, savedAt, stackId",
  decks: "++id, name, *cardIds",
  settings: "key, value",
});
