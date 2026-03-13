"use client";

const RELAYS = [
  "wss://relay.damus.io",
  "wss://relay.primal.net",
  "wss://nos.lol",
  "wss://relay.snort.social",
  "wss://cyberspace.nostr1.com",
];

interface RelaySelectorProps {
  relay: string;
  onChange: (value: string) => void;
}

export function RelaySelector({ relay, onChange }: RelaySelectorProps) {
  return (
    <label className="flex items-center gap-2 text-sm">
      Relay
      <select
        className="rounded-md border border-indigo-300/40 bg-indigo-950/70 px-2 py-2 text-indigo-100"
        value={relay}
        onChange={(event) => onChange(event.target.value)}
      >
        {[...new Set([...RELAYS, relay])].map((entry) => (
          <option value={entry} key={entry}>
            {entry}
          </option>
        ))}
      </select>
    </label>
  );
}
