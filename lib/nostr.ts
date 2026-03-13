import { SimplePool } from "nostr-tools/pool";
import type { EventMetadata, NostrEvent } from "@/types";

export async function fetchEventsByRelayAndDate(
  relay: string,
  date: Date,
): Promise<NostrEvent[]> {
  const pool = new SimplePool();
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);

  try {
    const events = await pool.querySync([relay], {
      kinds: [0, 1, 7],
      since: Math.floor(start.getTime() / 1000),
      until: Math.floor(end.getTime() / 1000),
      limit: 1000,
    });

    return events
      .filter((event): event is NostrEvent => !!event?.id && !!event?.content)
      .sort((a, b) => a.created_at - b.created_at);
  } finally {
    pool.close([relay]);
  }
}

export function parseKind0Metadata(content: string): EventMetadata {
  try {
    const parsed = JSON.parse(content) as EventMetadata;
    return parsed;
  } catch {
    return {};
  }
}

export function truncate(text: string, max = 200) {
  if (text.length <= max) {
    return text;
  }
  return `${text.slice(0, max - 1)}…`;
}

const IMAGE_EXTENSIONS = [".png", ".jpg", ".jpeg", ".gif", ".webp", ".avif", ".svg"];

export function extractFirstImageUrl(content: string): string | null {
  const urls = content.match(/https?:\/\/\S+/g) ?? [];
  for (const rawUrl of urls) {
    const trimmed = rawUrl.replace(/[),.;!?]+$/, "");
    try {
      const parsed = new URL(trimmed);
      const path = parsed.pathname.toLowerCase();
      if (IMAGE_EXTENSIONS.some((ext) => path.endsWith(ext))) {
        return trimmed;
      }
    } catch {
      continue;
    }
  }
  return null;
}
