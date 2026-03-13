"use client";

import { Html, OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { useMemo, useState } from "react";
import { Card3D } from "@/components/Card3D";
import { useGameStore } from "@/lib/store";
import type { SavedCard } from "@/types";

export function Collection() {
  const { savedCards } = useGameStore();
  const [inspected, setInspected] = useState<SavedCard | null>(null);
  const byKind = useMemo(() => {
    const grouped = new Map<number, SavedCard[]>();
    for (const card of savedCards) {
      grouped.set(card.kind, [...(grouped.get(card.kind) ?? []), card]);
    }
    return [...grouped.entries()].sort((a, b) => a[0] - b[0]);
  }, [savedCards]);

  return (
    <div className="relative h-full">
      <Canvas camera={{ position: [0, 0, 10], fov: 40 }}>
        <color attach="background" args={["#060912"]} />
        <ambientLight intensity={0.7} />
        <pointLight position={[4, 4, 7]} intensity={1.2} />
        <mesh position={[0, 0, -0.25]}>
          <boxGeometry args={[36, 18, 0.3]} />
          <meshStandardMaterial color="#1f2937" metalness={0.35} roughness={0.7} />
        </mesh>

        {byKind.map(([kind, cards], kindIndex) => {
          const x = -10 + kindIndex * 3.4;
          return (
            <group key={kind} position={[x, 0, 0]}>
              <Html position={[0, 4.9, 0]}>
                <div className="rounded bg-black/60 px-2 py-1 text-xs text-indigo-100">
                  kind {kind}
                </div>
              </Html>
              {cards.map((card, cardIndex) => (
                <Card3D
                  key={card.id}
                  event={card.eventData}
                  faceUp
                  position={[0, 4 - cardIndex * 0.72, cardIndex * 0.015]}
                  onPointerDown={(event) => {
                    event.stopPropagation();
                    setInspected(card);
                  }}
                />
              ))}
            </group>
          );
        })}

        <OrbitControls enableRotate={false} enablePan enableZoom minZoom={0.45} maxZoom={1.8} />
      </Canvas>
      {inspected && (
        <div className="absolute right-4 bottom-4 max-w-md rounded-lg border border-indigo-300/30 bg-black/75 p-3 text-sm text-zinc-200">
          <div className="mb-2 text-indigo-200">Card inspection</div>
          <div className="font-mono text-xs break-all">{inspected.id}</div>
          <div className="mt-2 text-xs text-zinc-400">
            kind {inspected.kind} · {new Date(inspected.eventData.created_at * 1000).toLocaleString()}
          </div>
          <div className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap text-xs leading-relaxed">
            {inspected.eventData.content}
          </div>
        </div>
      )}
      {savedCards.length === 0 && (
        <div className="absolute inset-0 grid place-items-center text-sm text-zinc-400">
          No saved cards yet. Draw and save cards from the main table first.
        </div>
      )}
    </div>
  );
}
