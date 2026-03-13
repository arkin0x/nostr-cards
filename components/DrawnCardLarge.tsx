"use client";

import {
  deriveCardStatsFromEventId,
  getResourceFromEmoji,
  RESOURCE_COLORS,
} from "@/lib/cardStats";
import { ResourceIcon } from "@/components/ResourceIcon";
import { extractFirstImageUrl, parseKind0Metadata, truncate } from "@/lib/nostr";
import type { NostrEvent, ResourceType } from "@/types";

interface DrawnCardLargeProps {
  event: NostrEvent;
}

export function DrawnCardLarge({ event }: DrawnCardLargeProps) {
  const reactionResource =
    event.kind === 7 ? getResourceFromEmoji(event.content) : undefined;
  const stats = deriveCardStatsFromEventId(event.id, reactionResource);
  const accent = RESOURCE_COLORS[stats.dominantResource];
  const kind0 = event.kind === 0 ? parseKind0Metadata(event.content) : null;
  const noteImageUrl = event.kind === 1 ? extractFirstImageUrl(event.content) : null;

  if (event.kind === 0) {
    const title = kind0?.display_name || kind0?.name || "Unknown profile";
    return (
      <div
        className="relative flex h-[450px] w-[300px] flex-col overflow-hidden rounded-xl border-2 bg-gradient-to-b from-zinc-100 to-zinc-200 text-zinc-900"
        style={{ borderColor: accent }}
      >
        <div className="grid grid-cols-[1fr_66px] grid-rows-[auto_auto] gap-x-1.5">
          <div className="bg-black/62 px-4 py-2.5 text-sm text-zinc-100 backdrop-blur-[1px]">
            <span className="flex items-center gap-1.5 font-semibold">
              <ResourceIcon type={stats.dominantResource} size={14} />
              Profile
            </span>
          </div>
          <div className="row-span-2 flex items-center justify-center bg-black/62 px-1.5 py-2 text-zinc-100">
            <CostColumn cost={stats.cost} tone="dark" bare centered />
          </div>
          <div className="px-3 pt-2 pb-2">
            <div
              className="h-[132px] rounded-md border border-zinc-300/80 bg-cover bg-center"
              style={{ backgroundColor: "#ddd", backgroundImage: `url(${kind0?.picture ?? ""})` }}
            />
          </div>
        </div>

        <div className="px-3 pt-1 text-2xl font-bold leading-tight">{title}</div>
        <div className="px-3 text-xs text-zinc-500">{kind0?.nip05 ?? "no nip05"}</div>
        <p className="px-3 pt-1 pb-2 text-sm leading-relaxed text-zinc-700">
          {truncate(kind0?.about ?? "", 85)}
        </p>
        <div className="mt-auto flex items-center justify-between bg-black/30 px-3 py-2.5 text-zinc-100">
          <span className="rounded px-2 py-1 text-xs text-white" style={{ background: accent }}>
            power {stats.power}
          </span>
          <span className="font-mono text-xs text-zinc-300">{event.id.slice(0, 16)}…</span>
        </div>
      </div>
    );
  }

  if (event.kind === 7) {
    const emoji = [...event.content.trim()][0] ?? "✨";
    return (
      <div
        className="relative flex h-[450px] w-[300px] flex-col overflow-hidden rounded-xl border-2 text-zinc-50"
        style={{
          borderColor: accent,
          background: `linear-gradient(150deg, ${accent}, #0f172a)`,
        }}
      >
        <div className="bg-black/40 px-4 py-2.5 text-sm backdrop-blur-[1px]">
          <span className="flex items-center gap-1.5 font-semibold">
            <ResourceIcon type={stats.dominantResource} size={14} />
            Reaction
          </span>
        </div>
        <div className="absolute top-3 right-3">
          <CostColumn cost={stats.cost} tone="light" />
        </div>
        <div className="flex flex-1 items-center justify-center text-[108px]">{emoji}</div>
        <div className="flex items-center justify-between bg-black/35 px-3 py-2.5">
          <span className="rounded bg-black/35 px-2 py-1 text-xs">power {stats.power}</span>
          <span className="text-xs opacity-95">resource card</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative flex h-[450px] w-[300px] flex-col overflow-hidden rounded-xl border-2 bg-gradient-to-b from-zinc-100 to-zinc-200 text-zinc-900"
      style={{ borderColor: accent }}
    >
      <div className="grid grid-cols-[1fr_66px] grid-rows-[auto_auto] gap-x-1.5">
        <div className="bg-black/62 px-4 py-2.5 text-sm text-zinc-100 backdrop-blur-[1px]">
          <span className="flex items-center gap-1.5 font-semibold">
            <ResourceIcon type={stats.dominantResource} size={14} />
            Note
          </span>
        </div>
        <div className="row-span-2 flex items-center justify-center bg-black/62 px-1.5 py-2 text-zinc-100">
          <CostColumn cost={stats.cost} tone="dark" bare centered />
        </div>
        <div className="px-3 pt-2 pb-2">
          {noteImageUrl ? (
            <div
              className="h-[138px] rounded-md border border-zinc-300/80 bg-cover bg-center"
              style={{ backgroundImage: `url(${noteImageUrl})`, backgroundColor: "#e5e7eb" }}
            />
          ) : null}
        </div>
      </div>
      <div className="flex-1 px-3 pt-1 pb-2">
        <div className="text-sm leading-relaxed">
          {truncate(event.content, noteImageUrl ? 150 : 260)}
        </div>
      </div>
      <div className="grid grid-cols-2 items-center gap-2 px-3 pb-2 text-xs text-zinc-500">
        <span className="font-mono">{event.pubkey.slice(0, 10)}…</span>
        <span className="text-right">{new Date(event.created_at * 1000).toLocaleString()}</span>
      </div>
      <div className="mt-auto flex items-center justify-between bg-black/30 px-3 py-2.5 text-zinc-100">
        <span className="rounded px-2 py-1 text-xs text-white" style={{ background: accent }}>
          power {stats.power}
        </span>
        <span className="text-xs opacity-95">note card</span>
      </div>
    </div>
  );
}


function CostColumn({
  cost,
  tone,
  bare = false,
  centered = false,
}: {
  cost: Record<string, number>;
  tone: "light" | "dark";
  bare?: boolean;
  centered?: boolean;
}) {
  const entries = Object.entries(cost)
    .map(([resource, count]) => [resource as ResourceType, count] as const)
    .sort((a, b) => b[1] - a[1]);

  if (entries.length === 0) {
    return (
      <div
        className={`${bare ? "" : "rounded"} px-1.5 py-1 ${centered ? "text-center" : "text-right"} text-xs ${
          tone === "light" ? "bg-black/20 text-zinc-100" : "bg-black/10 text-zinc-700"
        }`}
      >
        0
      </div>
    );
  }

  return (
    <div
      className={`${bare ? "" : "rounded"} px-1.5 py-1 ${centered ? "text-center" : "text-right"} text-sm ${
        tone === "light"
          ? `${bare ? "bg-transparent" : "bg-black/55"} text-zinc-100`
          : `${bare ? "bg-transparent" : "bg-black/45"} text-zinc-100`
      }`}
    >
      {entries.map(([resource, count]) => (
        <div
          key={resource}
          className={`flex items-center ${centered ? "justify-center" : "justify-end"} gap-1.5 leading-6`}
        >
          <span className="inline-flex items-center gap-0.5">
            {count > 1 ? <span>{count}</span> : null}
            <ResourceIcon type={resource} size={15} />
          </span>
        </div>
      ))}
    </div>
  );
}
