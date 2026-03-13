"use client";

import { BiChip } from "react-icons/bi";
import {
  LuCircleOff,
  LuFlame,
  LuGhost,
  LuHeart,
  LuLock,
  LuSparkles,
  LuSnowflake,
} from "react-icons/lu";
import type { IconType } from "react-icons";
import { RESOURCE_COLORS } from "@/lib/cardStats";
import type { ResourceType } from "@/types";

const RESOURCE_ICON_MAP: Record<ResourceType, IconType> = {
  void: LuCircleOff,
  bit: BiChip,
  heat: LuFlame,
  crypt: LuLock,
  life: LuHeart,
  ice: LuSnowflake,
  entropy: LuSparkles,
  spirit: LuGhost,
};

interface ResourceIconProps {
  type: ResourceType;
  size?: number;
  className?: string;
  color?: string;
}

export function ResourceIcon({ type, size = 14, className, color }: ResourceIconProps) {
  const Icon = RESOURCE_ICON_MAP[type];
  return <Icon size={size} color={color ?? RESOURCE_COLORS[type]} className={className} />;
}
