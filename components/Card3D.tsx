"use client";

import { Html, RoundedBox } from "@react-three/drei";
import { ThreeEvent, useFrame } from "@react-three/fiber";
import { motion } from "framer-motion";
import { useMemo, useRef, useState } from "react";
import { Group } from "three";
import {
  deriveCardStatsFromEventId,
  formatCost,
  getResourceFromEmoji,
  RESOURCE_COLORS,
} from "@/lib/cardStats";
import { extractFirstImageUrl, parseKind0Metadata, truncate } from "@/lib/nostr";
import type { NostrEvent } from "@/types";

interface Card3DProps {
  event: NostrEvent;
  faceUp: boolean;
  position?: [number, number, number];
  onPointerDown?: (event: ThreeEvent<PointerEvent>) => void;
  onPointerMove?: (event: ThreeEvent<PointerEvent>) => void;
  onPointerUp?: (event: ThreeEvent<PointerEvent>) => void;
  draggable?: boolean;
  selected?: boolean;
  toploader?: boolean;
  size?: "normal" | "large";
}

export function Card3D({
  event,
  faceUp,
  position = [0, 0, 0],
  onPointerDown,
  onPointerMove,
  onPointerUp,
  draggable = false,
  selected = false,
  toploader = false,
  size = "normal",
}: Card3DProps) {
  const ref = useRef<Group>(null);
  const [hovered, setHovered] = useState(false);
  const targetRotation = faceUp ? 0 : Math.PI;
  const reactionResource =
    event.kind === 7 ? getResourceFromEmoji(event.content) : undefined;
  const stats = useMemo(
    () => deriveCardStatsFromEventId(event.id, reactionResource),
    [event.id, reactionResource],
  );
  const accent = RESOURCE_COLORS[stats.dominantResource];
  const kind0 = event.kind === 0 ? parseKind0Metadata(event.content) : null;
  const noteImageUrl = event.kind === 1 ? extractFirstImageUrl(event.content) : null;
  const width = size === "large" ? 1.6 : 1.2;
  const height = size === "large" ? 2.4 : 1.8;
  const depth = 0.06;
  const htmlWidth = size === "large" ? 320 : 240;
  const htmlHeight = size === "large" ? 480 : 360;
  const htmlDistance = size === "large" ? 1.75 : 1.45;

  useFrame((_, delta) => {
    if (!ref.current) {
      return;
    }
    ref.current.rotation.y += (targetRotation - ref.current.rotation.y) * Math.min(1, delta * 10);
    const lift = hovered ? 0.22 : 0;
    ref.current.position.z += (lift - ref.current.position.z) * Math.min(1, delta * 8);
  });

  return (
    <group
      ref={ref}
      position={position}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      <RoundedBox args={[width, height, depth]} radius={0.05} smoothness={3}>
        <meshStandardMaterial
          color={selected ? "#a5b4fc" : "#dbeafe"}
          metalness={0.2}
          roughness={0.4}
        />
      </RoundedBox>

      <group position={[0, 0, depth / 2 + 0.005]}>
        <Html transform distanceFactor={htmlDistance}>
          <motion.div
            className={`overflow-hidden rounded-[18px] border-2 bg-zinc-100 ${
              toploader ? "toploader" : ""
            }`}
            style={{ borderColor: accent, width: htmlWidth, height: htmlHeight }}
            animate={{ scale: hovered ? 1.02 : 1 }}
          >
            {faceUp ? (
              <CardFace
                event={event}
                accent={accent}
                stats={{
                  power: stats.power,
                  costLabel: formatCost(stats.cost),
                }}
                kind0={kind0}
                noteImageUrl={noteImageUrl}
              />
            ) : (
              <CardBack />
            )}
          </motion.div>
        </Html>
      </group>
      {draggable && (
        <mesh position={[0, 0, 0.05]}>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial transparent opacity={0} />
        </mesh>
      )}
    </group>
  );
}

function CardBack() {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-indigo-950 via-slate-900 to-black text-zinc-100">
      <div className="text-2xl font-semibold tracking-[0.35em]">NOSTR</div>
      <div className="mt-4 h-24 w-24 rounded-full border border-indigo-300/30 bg-indigo-500/20" />
      <div className="absolute right-3 bottom-3 text-xs text-indigo-200/80">
        collectible node
      </div>
    </div>
  );
}

function CardFace({
  event,
  accent,
  stats,
  kind0,
  noteImageUrl,
}: {
  event: NostrEvent;
  accent: string;
  stats: { power: number; costLabel: string };
  kind0: ReturnType<typeof parseKind0Metadata> | null;
  noteImageUrl: string | null;
}) {
  if (event.kind === 0) {
    const title = kind0?.display_name || kind0?.name || "Unknown profile";
    return (
      <div className="flex h-full flex-col bg-gradient-to-b from-white to-zinc-200 text-zinc-900">
        <div className="flex items-center justify-between px-3 py-2 text-xs">
          <span className="font-semibold">Profile</span>
          <span>{stats.costLabel}</span>
        </div>
        <div
          className="mx-3 my-2 h-[140px] rounded-md bg-cover bg-center"
          style={{ backgroundColor: "#ddd", backgroundImage: `url(${kind0?.picture ?? ""})` }}
        />
        <div className="px-3 text-lg font-bold">{title}</div>
        <div className="px-3 text-xs text-zinc-500">{kind0?.nip05 ?? "no nip05"}</div>
        <p className="px-3 py-2 text-sm text-zinc-700">{truncate(kind0?.about ?? "", 200)}</p>
        <div className="mt-auto flex items-center justify-between px-3 py-3 text-sm">
          <span className="rounded px-2 py-1 text-white" style={{ background: accent }}>
            power {stats.power}
          </span>
          <span className="text-xs text-zinc-500">{event.id.slice(0, 8)}…</span>
        </div>
      </div>
    );
  }

  if (event.kind === 7) {
    const emoji = [...event.content.trim()][0] ?? "✨";
    return (
      <div
        className="flex h-full flex-col text-zinc-50"
        style={{
          background: `linear-gradient(145deg, ${accent}, #0f172a)`,
        }}
      >
        <div className="flex items-center justify-between px-3 py-2 text-xs">
          <span>Reaction</span>
          <span>{stats.costLabel}</span>
        </div>
        <div className="flex flex-1 items-center justify-center text-[64px]">{emoji}</div>
        <div className="px-3 pb-3 text-xs opacity-90">resource reaction card</div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-gradient-to-b from-zinc-100 to-zinc-200 text-zinc-900">
      <div className="flex items-center justify-between px-3 py-2 text-xs">
        <span>Note</span>
        <span>{stats.costLabel}</span>
      </div>
      {noteImageUrl ? (
        <div
          className="mx-3 mb-2 h-[110px] rounded-md border border-zinc-300/80 bg-cover bg-center"
          style={{ backgroundImage: `url(${noteImageUrl})`, backgroundColor: "#e5e7eb" }}
        />
      ) : null}
      <div className="px-3 pb-2 text-sm leading-relaxed">
        {truncate(event.content, noteImageUrl ? 220 : 420)}
      </div>
      <div className="mt-auto grid grid-cols-2 items-center gap-2 px-3 pb-3 text-xs text-zinc-500">
        <span>{event.pubkey.slice(0, 10)}…</span>
        <span className="text-right">
          {new Date(event.created_at * 1000).toLocaleString()}
        </span>
      </div>
      <div className="px-3 pb-3">
        <span className="rounded px-2 py-1 text-xs text-white" style={{ background: accent }}>
          power {stats.power}
        </span>
      </div>
    </div>
  );
}
