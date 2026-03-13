import type { CardStats, ResourceType } from "@/types";

export const RESOURCE_TYPES: ResourceType[] = [
  "void",
  "bit",
  "heat",
  "crypt",
  "life",
  "ice",
  "entropy",
  "spirit",
];

export const RESOURCE_COLORS: Record<ResourceType, string> = {
  void: "#9b5de5",
  bit: "#f8961e",
  heat: "#e5383b",
  crypt: "#f9c74f",
  life: "#43aa8b",
  ice: "#4ea8de",
  entropy: "#222222",
  spirit: "#f8f9fa",
};

export function getResourceFromEmoji(content: string): ResourceType {
  const emoji = [...content.trim()][0];
  if (!emoji) {
    return "void";
  }
  const codePoint = emoji.codePointAt(0) ?? 0;
  return RESOURCE_TYPES[codePoint % 8];
}

export function deriveCardStatsFromEventId(
  eventId: string,
  fallbackResource?: ResourceType,
): CardStats {
  const sanitized = eventId.toLowerCase().replace(/[^a-f0-9]/g, "");
  const padded = sanitized.padEnd(64, "0");
  const firstEightBytesHex = padded.slice(0, 16);
  const firstEightBytes = BigInt(`0x${firstEightBytesHex || "0"}`);
  const power = deriveLeadingZeroPower64(firstEightBytes);
  const costLengthIndex = 16;
  const costStartIndex = 17;
  const nibbleLength = Number.parseInt(padded[costLengthIndex] ?? "0", 16);
  const set = padded.slice(costStartIndex, costStartIndex + nibbleLength);
  const cost: Record<string, number> = {};

  for (const nibble of set) {
    const value = Number.parseInt(nibble, 16) % 8;
    const resource = RESOURCE_TYPES[value];
    cost[resource] = (cost[resource] ?? 0) + 1;
  }

  const dominantResource =
    fallbackResource ??
    (Object.entries(cost).sort((a, b) => b[1] - a[1])[0]?.[0] as
      | ResourceType
      | undefined) ??
    RESOURCE_TYPES[power % 8];

  return {
    power,
    cost,
    dominantResource,
  };
}

function deriveLeadingZeroPower64(value: bigint) {
  if (value === 0n) {
    return 64;
  }
  let count = 0;
  for (let bit = 63; bit >= 0; bit -= 1) {
    if ((value & (1n << BigInt(bit))) === 0n) {
      count += 1;
    } else {
      break;
    }
  }
  return count;
}

export function formatCost(cost: Record<string, number>) {
  const entries = Object.entries(cost);
  if (entries.length === 0) {
    return "0";
  }
  return entries.map(([k, v]) => `${v}x ${k}`).join(", ");
}
