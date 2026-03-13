"use client";

import { Line } from "@react-three/drei";

interface CardStackProps {
  position: [number, number, number];
}

export function CardStack({ position }: CardStackProps) {
  const [x, y, z] = position;
  const w = 1.26;
  const h = 1.86;
  const points: [number, number, number][] = [
    [x - w / 2, y + h / 2, z],
    [x + w / 2, y + h / 2, z],
    [x + w / 2, y - h / 2, z],
    [x - w / 2, y - h / 2, z],
    [x - w / 2, y + h / 2, z],
  ];
  return <Line points={points} color="#a5b4fc" lineWidth={1.5} transparent opacity={0.9} />;
}
