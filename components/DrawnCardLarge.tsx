"use client";

import {
  deriveCardStatsFromEventId,
  deriveReactionResourceFromEventId,
  RESOURCE_COLORS,
} from "@/lib/cardStats";
import { ResourceIcon } from "@/components/ResourceIcon";
import { extractFirstImageUrl, parseKind0Metadata, truncate } from "@/lib/nostr";
import { LuZap } from "react-icons/lu";
import type { NostrEvent, ResourceType } from "@/types";

interface DrawnCardLargeProps {
  event: NostrEvent;
}

function formatContextTimestamp(createdAt: number) {
  const date = new Date(createdAt * 1000);
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  const weekday = date.toLocaleDateString("en-US", { weekday: "long" });
  const hours24 = date.getHours();
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const minutes = `${date.getMinutes()}`.padStart(2, "0");
  const seconds = `${date.getSeconds()}`.padStart(2, "0");
  const ampm = hours24 >= 12 ? "pm" : "am";
  return `${year}-${month}-${day}\n${weekday} ${hours12}:${minutes} ${seconds}s ${ampm}`;
}

export function DrawnCardLarge({ event }: DrawnCardLargeProps) {
  const reactionResource =
    event.kind === 7 ? deriveReactionResourceFromEventId(event.id) : undefined;
  const stats = deriveCardStatsFromEventId(event.id, reactionResource);
  const accent = RESOURCE_COLORS[stats.dominantResource];
  const powerBadgeBackground = stats.dominantResource === "spirit" ? "#000000" : accent;
  const kind0 = event.kind === 0 ? parseKind0Metadata(event.content) : null;
  const noteImageUrl = event.kind === 1 ? extractFirstImageUrl(event.content) : null;
  const createdAtLabel = formatContextTimestamp(event.created_at);
  const noteText = event.content ?? "";
  const topSlotChars = 230;
  const topSlotText = !noteImageUrl ? noteText.slice(0, topSlotChars) : "";
  const lowerFlowText = !noteImageUrl ? noteText.slice(topSlotChars) : noteText;

  if (event.kind === 0) {
    const title = kind0?.display_name || kind0?.name || "Unknown profile";
    return (
      <div
        className="relative flex h-[450px] w-[300px] flex-col overflow-hidden rounded-xl border-2 bg-gradient-to-b from-zinc-100 to-zinc-200 text-zinc-900"
        style={{ borderColor: accent }}
      >
        <div className="grid grid-cols-[minmax(0,1fr)_44px] grid-rows-[auto_auto] gap-x-1.5">
          <div className="min-w-0 bg-black/62 px-4 py-2.5 text-sm text-zinc-100 backdrop-blur-[1px]">
            <span className="flex items-center gap-1.5 font-semibold">
              <ResourceIcon type={stats.dominantResource} size={14} />
              Profile
            </span>
          </div>
          <div className="row-span-2 flex items-start justify-center bg-black/62 px-1.5 pt-2.5 pb-2 text-zinc-100">
            <CostColumn cost={stats.cost} tone="dark" bare centered startAligned />
          </div>
          <div className="min-w-0 px-3 pt-2 pb-2">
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
        <div className="px-3 pb-1 text-[10px] leading-tight whitespace-pre-line text-zinc-500">
          {createdAtLabel}
        </div>
        <div className="mt-auto flex items-center justify-between bg-black/30 px-3 py-2.5 text-zinc-100">
          <span
            className="rounded px-2 py-1 text-xs text-white"
            style={{ background: powerBadgeBackground }}
          >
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
        <div className="flex flex-1 items-center justify-center text-[108px]">{emoji}</div>
        <div className="px-3 pb-1 text-right text-[10px] leading-tight whitespace-pre-line text-zinc-100/85">
          {createdAtLabel}
        </div>
        <div className="flex items-center justify-between bg-black/35 px-3 py-2.5">
          <span className="inline-flex items-center gap-1 text-xs opacity-95">
            <ResourceIcon type={stats.dominantResource} size={12} />
            {stats.dominantResource} type
          </span>
          <span
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold text-white"
            style={{ background: powerBadgeBackground }}
          >
            {stats.power}
            <LuZap size={12} color="#ffffff" />
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative flex h-[450px] w-[300px] flex-col overflow-hidden rounded-xl border-2 bg-gradient-to-b from-zinc-100 to-zinc-200 text-zinc-900"
      style={{ borderColor: accent }}
    >
      <div className="grid grid-cols-[minmax(0,1fr)_44px] grid-rows-[auto_auto] gap-x-1.5">
        <div className="min-w-0 bg-black/62 px-4 py-2.5 text-sm text-zinc-100 backdrop-blur-[1px]">
          <span className="flex items-center gap-1.5 font-semibold">
            <ResourceIcon type={stats.dominantResource} size={14} />
            Note
          </span>
        </div>
        <div className="row-span-2 flex items-start justify-center bg-black/62 px-1.5 pt-2.5 pb-2 text-zinc-100">
          <CostColumn cost={stats.cost} tone="dark" bare centered startAligned />
        </div>
        <div className="min-w-0 px-3 pt-2 pb-2">
          {noteImageUrl ? (
            <div
              className="h-[138px] rounded-md border border-zinc-300/80 bg-cover bg-center"
              style={{ backgroundImage: `url(${noteImageUrl})`, backgroundColor: "#e5e7eb" }}
            />
          ) : (
            <div className="h-[138px] overflow-hidden text-sm leading-relaxed break-words">
              {topSlotText}
            </div>
          )}
        </div>
      </div>
      <div className="min-w-0 min-h-0 flex-1 overflow-hidden px-3 pt-1 pb-2">
        <div className="h-full overflow-y-auto pr-1 text-sm leading-relaxed break-words">
          {lowerFlowText}
        </div>
      </div>
      <div className="grid grid-cols-2 items-center gap-2 px-3 pb-2 text-xs text-zinc-500">
        <span className="font-mono">{event.pubkey.slice(0, 10)}…</span>
        <span className="text-right text-[10px] leading-tight whitespace-pre-line">
          {createdAtLabel}
        </span>
      </div>
      <div className="mt-auto flex items-center justify-between bg-black/30 px-3 py-2.5 text-zinc-100">
        <span className="inline-flex items-center gap-1 text-xs opacity-95">
          <ResourceIcon type={stats.dominantResource} size={12} />
          {stats.dominantResource} type
        </span>
        <span
          className="rounded px-2 py-1 text-xs text-white"
          style={{ background: powerBadgeBackground }}
        >
          power {stats.power}
        </span>
      </div>
    </div>
  );
}


function CostColumn({
  cost,
  tone,
  bare = false,
  centered = false,
  startAligned = false,
}: {
  cost: Record<string, number>;
  tone: "light" | "dark";
  bare?: boolean;
  centered?: boolean;
  startAligned?: boolean;
}) {
  const entries = Object.entries(cost)
    .map(([resource, count]) => [resource as ResourceType, count] as const)
    .sort((a, b) => b[1] - a[1]);

  if (entries.length === 0) {
    return (
      <div
        className={`${bare ? "" : "rounded"} px-1.5 ${startAligned ? "py-0" : "py-1"} ${centered ? "text-center" : "text-right"} text-xs ${
          tone === "light" ? "bg-black/20 text-zinc-100" : "bg-black/10 text-zinc-700"
        }`}
      >
        0
      </div>
    );
  }

  return (
    <div
      className={`${bare ? "" : "rounded"} px-1.5 ${startAligned ? "py-0" : "py-1"} ${centered ? "text-center" : "text-right"} text-sm ${
        tone === "light"
          ? `${bare ? "bg-transparent" : "bg-black/55"} text-zinc-100`
          : `${bare ? "bg-transparent" : "bg-black/45"} text-zinc-100`
      }`}
    >
      {entries.map(([resource, count], idx) => (
        <div
          key={resource}
          className={`flex items-center ${centered ? "justify-center" : "justify-end"} gap-1.5 leading-6 ${
            idx > 0 ? "mt-1" : ""
          }`}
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
