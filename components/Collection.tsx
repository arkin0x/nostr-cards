"use client";

import { useMemo, useState } from "react";
import { DrawnCardLarge } from "@/components/DrawnCardLarge";
import { useGameStore } from "@/lib/store";
import type { SavedCard } from "@/types";

const MIN_ZOOM = 0.55;
const MAX_ZOOM = 2.2;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function Collection() {
  const { savedCards } = useGameStore();
  const [zoom, setZoom] = useState(0.95);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });

  const byKind = useMemo(() => {
    const grouped = new Map<number, SavedCard[]>();
    for (const card of savedCards) {
      grouped.set(card.kind, [...(grouped.get(card.kind) ?? []), card]);
    }
    return [...grouped.entries()].sort((a, b) => a[0] - b[0]);
  }, [savedCards]);

  const onPointerDown: React.PointerEventHandler<HTMLDivElement> = (event) => {
    if (event.button !== 0) {
      return;
    }
    setIsPanning(true);
    setPanStart({ x: event.clientX - offset.x, y: event.clientY - offset.y });
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove: React.PointerEventHandler<HTMLDivElement> = (event) => {
    if (!isPanning) {
      return;
    }
    setOffset({ x: event.clientX - panStart.x, y: event.clientY - panStart.y });
  };

  const stopPanning: React.PointerEventHandler<HTMLDivElement> = (event) => {
    setIsPanning(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const onWheel: React.WheelEventHandler<HTMLDivElement> = (event) => {
    event.preventDefault();
    setZoom((current) => clamp(current + (event.deltaY > 0 ? -0.08 : 0.08), MIN_ZOOM, MAX_ZOOM));
  };

  return (
    <div className="relative h-full overflow-hidden bg-[#060912]">
      <div
        className={`h-full w-full select-none touch-none ${isPanning ? "cursor-grabbing" : "cursor-grab"}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={stopPanning}
        onPointerCancel={stopPanning}
        onWheel={onWheel}
      >
        <div className="pointer-events-none absolute top-3 left-3 z-20 rounded-md border border-indigo-300/35 bg-black/55 px-3 py-2 text-xs text-indigo-100">
          Drag to pan · Scroll to zoom · {Math.round(zoom * 100)}%
        </div>
        <div
          className="absolute left-1/2 top-8 pb-8"
          style={{
            transform: `translate(-50%, 0) translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
            transformOrigin: "top center",
          }}
        >
          <div className="flex items-start gap-8 px-8 pb-16">
            {byKind.map(([kind, cards]) => (
              <div key={kind} className="flex min-w-[320px] flex-col items-center gap-3">
                <div className="rounded bg-black/60 px-3 py-1 text-xs text-indigo-100">
                  kind {kind} · {cards.length}
                </div>
                <div className="flex flex-col gap-4">
                  {cards.map((card) => (
                    <DrawnCardLarge key={card.id} event={card.eventData} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {savedCards.length === 0 && (
        <div className="absolute inset-0 grid place-items-center text-sm text-zinc-400">
          No saved cards yet. Draw and save cards from the main table first.
        </div>
      )}
    </div>
  );
}
