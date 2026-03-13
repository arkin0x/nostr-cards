"use client";

import { useEffect } from "react";
import Link from "next/link";
import { DatePicker } from "@/components/DatePicker";
import { DrawArea } from "@/components/DrawArea";
import { RelaySelector } from "@/components/RelaySelector";
import { useGameStore } from "@/lib/store";

export default function Home() {
  const {
    relay,
    date,
    fetchEvents,
    reshuffleDay,
    setDate,
    setRelay,
    deckCount,
    dayComplete,
    discardedForDay,
    status,
    error,
    loadSavedCards,
  } = useGameStore();

  useEffect(() => {
    void loadSavedCards();
  }, [loadSavedCards]);

  return (
    <main className="h-screen w-full overflow-hidden bg-[#060912] text-zinc-100">
      <header className="absolute top-0 z-20 flex w-full flex-wrap items-center gap-3 border-b border-indigo-300/20 bg-black/35 px-4 py-3 backdrop-blur-md">
        <h1 className="mr-3 text-lg font-semibold tracking-wide text-indigo-200">
          Nostr Cards
        </h1>
        <RelaySelector relay={relay} onChange={setRelay} />
        <DatePicker date={date} onChange={setDate} />
        <button
          className="rounded-md bg-indigo-500 px-3 py-2 text-sm font-semibold text-white transition hover:bg-indigo-400"
          onClick={() => void fetchEvents()}
        >
          Load Deck
        </button>
        <button
          className="rounded-md border border-amber-300/60 bg-amber-950/45 px-3 py-2 text-sm text-amber-100 transition hover:bg-amber-900/75 disabled:opacity-40"
          onClick={() => reshuffleDay()}
          disabled={discardedForDay.length <= 0}
        >
          Reshuffle Day ({discardedForDay.length})
        </button>
        <Link
          href="/collection"
          className="rounded-md border border-indigo-300/60 bg-indigo-950/50 px-3 py-2 text-sm text-indigo-100 transition hover:bg-indigo-900/80"
        >
          Collection
        </Link>
        {dayComplete && (
          <div className="rounded-md border border-emerald-300/55 bg-emerald-950/55 px-3 py-2 text-xs font-semibold text-emerald-100">
            Day completed
          </div>
        )}
        <div className="ml-auto text-sm text-zinc-300">Deck: {deckCount}</div>
      </header>
      <section className="h-[calc(100vh-68px)] border-t border-indigo-300/20 bg-[#05070f]/90 pt-[68px]">
        <DrawArea />
      </section>
      {status === "loading" && (
        <div className="pointer-events-none absolute inset-0 z-30 grid place-items-center bg-black/45 text-lg font-medium text-indigo-100">
          Fetching events from relay...
        </div>
      )}
      {error && (
        <div className="absolute right-4 bottom-4 z-30 rounded border border-red-400/45 bg-red-950/70 px-3 py-2 text-sm text-red-100">
          {error}
        </div>
      )}
    </main>
  );
}
