"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Collection } from "@/components/Collection";
import { useGameStore } from "@/lib/store";

export default function CollectionPage() {
  const { loadSavedCards } = useGameStore();

  useEffect(() => {
    void loadSavedCards();
  }, [loadSavedCards]);

  return (
    <main className="h-screen w-full bg-[#05070f] text-zinc-100">
      <header className="absolute top-0 z-20 flex w-full items-center gap-3 border-b border-indigo-300/20 bg-black/35 px-4 py-3 backdrop-blur-md">
        <Link
          href="/"
          className="rounded-md border border-indigo-300/60 px-3 py-2 text-sm text-indigo-100 hover:bg-indigo-900/70"
        >
          Back to table
        </Link>
        <h1 className="text-lg font-semibold tracking-wide text-indigo-200">
          Collection
        </h1>
      </header>
      <div className="h-full pt-[62px]">
        <Collection />
      </div>
    </main>
  );
}
