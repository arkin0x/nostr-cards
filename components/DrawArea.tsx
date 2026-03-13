"use client";

import { motion } from "framer-motion";
import { DrawnCardLarge } from "@/components/DrawnCardLarge";
import { useGameStore } from "@/lib/store";

export function DrawArea() {
  const { drawnCard, drawCard, saveCard, discardCard, deckCount, isDrawing } =
    useGameStore();

  return (
    <div className="flex h-full w-full items-center justify-center px-8 py-6">
      <div className="grid w-full max-w-[980px] grid-cols-[320px_1fr] items-center gap-8">
        <div className="flex flex-col items-start justify-center">
          <div className="min-h-[450px] w-[300px] rounded-xl border border-indigo-300/25 bg-black/30 p-2">
            {drawnCard ? (
              <DrawnCardLarge event={drawnCard} />
            ) : (
              <div className="grid h-full place-items-center rounded-lg border border-dashed border-indigo-300/35 text-sm text-zinc-400">
                Draw a card from the deck to inspect it here
              </div>
            )}
          </div>
          <div className="mt-4 flex w-[300px] gap-3">
            <button
              className="flex-1 rounded-md bg-rose-700 px-4 py-3 text-sm font-semibold text-rose-50 hover:bg-rose-600 disabled:opacity-40"
              onClick={() => discardCard()}
              disabled={!drawnCard}
            >
              Discard
            </button>
            <button
              className="flex-1 rounded-md bg-blue-600 px-4 py-3 text-sm font-semibold text-blue-50 hover:bg-blue-500 disabled:opacity-40"
              onClick={() => void saveCard({ x: 0, y: 0 })}
              disabled={!drawnCard}
            >
              Collect
            </button>
          </div>
        </div>

        <div className="flex items-center justify-center">
          <button
            className="group relative"
            onClick={() => drawCard()}
            disabled={isDrawing || deckCount <= 0}
            aria-label="Draw card from deck"
          >
            {[4, 3, 2, 1].map((i) => (
              <div
                key={i}
                className="absolute rounded-xl border border-indigo-300/35 bg-gradient-to-br from-indigo-950 via-slate-900 to-black shadow-lg"
                style={{
                  width: 260,
                  height: 390,
                  transform: `translate(${i * 4}px, ${-i * 4}px)`,
                  opacity: 0.6 + i * 0.08,
                }}
              />
            ))}
            <motion.div
              className="relative grid h-[390px] w-[260px] place-items-center rounded-xl border border-indigo-300/45 bg-gradient-to-br from-indigo-900 via-[#0c1226] to-black text-indigo-100 shadow-2xl"
              whileHover={{ y: -8, scale: 1.03 }}
            >
              <div className="text-3xl tracking-[0.24em]">NOSTR</div>
              <div className="absolute bottom-4 text-sm text-indigo-200/90">
                Click deck to draw · {deckCount} left
              </div>
            </motion.div>
          </button>
        </div>
      </div>
    </div>
  );
}
