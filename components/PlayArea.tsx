"use client";

import { OrbitControls } from "@react-three/drei";
import { Canvas, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Card3D } from "@/components/Card3D";
import { CardStack } from "@/components/CardStack";
import { useGameStore } from "@/lib/store";

type DragState =
  | { type: "card"; id: string }
  | { type: "stack"; id: string }
  | null;

export function PlayArea() {
  const { savedCards, stacks, moveCard, moveStack, addToStack, removeFromStack } =
    useGameStore();
  const dragRef = useRef<DragState>(null);
  const stackLookup = useMemo(
    () =>
      new Map(
        stacks.map((stack) => [
          stack.id,
          stack.cardIds.map((id) => savedCards.find((card) => card.id === id)).filter(Boolean),
        ]),
      ),
    [stacks, savedCards],
  );

  const handlePointerMove = async (event: ThreeEvent<PointerEvent>) => {
    if (!dragRef.current) {
      return;
    }
    event.stopPropagation();
    const worldX = event.point.x;
    const worldY = event.point.y;
    if (dragRef.current.type === "card") {
      await moveCard(dragRef.current.id, { x: worldX, y: worldY });
    } else {
      await moveStack(dragRef.current.id, { x: worldX, y: worldY });
    }
  };

  const handlePointerUp = async () => {
    const active = dragRef.current;
    dragRef.current = null;
    if (!active || active.type !== "card") {
      return;
    }
    const dragged = savedCards.find((card) => card.id === active.id);
    if (!dragged) {
      return;
    }
    const nearest = savedCards
      .filter((card) => card.id !== dragged.id)
      .map((card) => ({
        ...card,
        distance: Math.hypot(card.positionX - dragged.positionX, card.positionY - dragged.positionY),
      }))
      .sort((a, b) => a.distance - b.distance)[0];
    if (nearest && nearest.distance < 0.6) {
      await addToStack(dragged.id, nearest.id);
    }
  };

  return (
    <Canvas camera={{ position: [0, 0, 6], fov: 45 }}>
      <color attach="background" args={["#070b17"]} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[2, 3, 4]} intensity={1} />
      <mesh position={[0, 0, -0.2]}>
        <planeGeometry args={[20, 14]} />
        <meshStandardMaterial color="#081025" roughness={0.95} metalness={0.1} />
      </mesh>
      <mesh
        position={[0, 0, -0.25]}
        onPointerMove={(event) => {
          void handlePointerMove(event);
        }}
        onPointerUp={() => {
          void handlePointerUp();
        }}
      >
        <planeGeometry args={[30, 20]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>

      {savedCards.map((card) => {
        const stackId = card.stackId;
        const stack = stackId ? stacks.find((entry) => entry.id === stackId) : null;
        const cardsInStack = stackId ? stackLookup.get(stackId) ?? [] : [];
        const topCardId =
          cardsInStack.length > 0
            ? cardsInStack[cardsInStack.length - 1]?.id
            : card.id;
        const isTop = topCardId === card.id;

        return (
          <Card3D
            key={card.id}
            event={card.eventData}
            faceUp
            toploader
            position={[card.positionX, card.positionY, 0]}
            selected={isTop}
            draggable
            onPointerDown={(event) => {
              event.stopPropagation();
              if (stack && isTop) {
                dragRef.current = { type: "stack", id: stack.id };
                return;
              }
              if (stack && !isTop) {
                void removeFromStack(card.id);
              }
              dragRef.current = { type: "card", id: card.id };
            }}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
          />
        );
      })}

      {stacks.map((stack) => (
        <CardStack key={stack.id} position={[stack.positionX, stack.positionY, 0.09]} />
      ))}

      <OrbitControls enableRotate={false} minZoom={0.8} maxZoom={1.6} />
    </Canvas>
  );
}
